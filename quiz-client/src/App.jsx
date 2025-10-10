import { useState, useEffect } from 'react';
import './App.css';

function PollingApp() {
  const [polls, setPolls] = useState([]);
  const [myVotes, setMyVotes] = useState({});
  const [ws, setWs] = useState(null);
  const [newPollTitle, setNewPollTitle] = useState('');
  const [newPollOptions, setNewPollOptions] = useState(['', '']);
  const [selectedPollId, setSelectedPollId] = useState('');

  
  // Connect to server
  useEffect(() => {
    const socket = new WebSocket('ws://localhost:8080');
    
    socket.onopen = () => {
      console.log('Connected to server');
    };
    
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'init') {
        setPolls(data.polls);
        if (data.polls.length > 0) {
          setSelectedPollId(data.polls[0].id);
        }
      }
      
      if (data.type === 'voteUpdate') {
        setPolls(currentPolls => 
          currentPolls.map(poll => 
            poll.id === data.pollId 
              ? { ...poll, votes: data.votes }
              : poll
          )
        );
      
      // New poll creation
      }
      if (data.type === 'newPoll') {
        setPolls(currentPolls => {
          const updated = [...currentPolls, data.poll];
          if (currentPolls.length === 0) {
            setSelectedPollId(data.poll.id);
          }
          return updated;
        });
      }
    };
    
    setWs(socket);
    
    return () => socket.close();
  }, []);


  // Vote for an option
  function vote(pollId, optionIndex) {
    if (myVotes[pollId] !== undefined) return;
    
    ws.send(JSON.stringify({
      type: 'vote',
      pollId: pollId,
      optionIndex: optionIndex
    }));
    
    setMyVotes({ ...myVotes, [pollId]: optionIndex });
  }


  // Create poll
  function createPoll() {
    if (!ws) return;
    
    const validOptions = newPollOptions.filter(opt => opt.trim() !== '');
    
    if (!newPollTitle.trim() || validOptions.length < 2) return;
    
    ws.send(JSON.stringify({
      type: 'createPoll',
      title: newPollTitle,
      options: validOptions
    }));
    
    setNewPollTitle('');
    setNewPollOptions(['', '']);
  }


  // Calculate percentage
  function getPercentage(poll, optionIndex) {
    const total = poll.votes.reduce((sum, count) => sum + count, 0);
    if (total === 0) return 0;
    return Math.round((poll.votes[optionIndex] / total) * 100);
  }


  // Check if user voted for this poll
  function didUserVote(pollId) {
    return myVotes[pollId] !== undefined;
  }

  
  // Check if this is user's choice
  function isUserChoice(pollId, optionIndex) {
    return myVotes[pollId] === optionIndex;
  }


  // Get the selected poll to display
  const selectedPoll = polls.find(poll => poll.id === selectedPollId);



  return (

  // Main container
    <div className="container">

      <div className="top-section">

        {/* Poll selector section */}
        {polls.length > 0 && (

          <div className="poll-selector-container">

            <div className="poll-selector">

              <label>Select Poll </label>

              <select value={selectedPollId} onChange={(e) => setSelectedPollId(e.target.value)}>
                {polls.map(poll => (
                  <option key={poll.id} value={poll.id}>
                    {poll.title}
                  </option>
                ))}

              </select>
            </div>
          </div>
        )}
      </div>


      {/* Poll Creation Section */}
      <div className="app">

        <div className="create-poll-section">

          <h2>Create New Poll</h2>

          <input
            type="text"
            placeholder="Poll Title"
            value={newPollTitle}
            onChange={(e) => setNewPollTitle(e.target.value)}
          />

          {newPollOptions.map((option, index) => (
            <input
              key={index}
              type="text"
              placeholder={`Option ${index + 1}`}
              value={option}
              onChange={(e) => {
                const updatedOptions = [...newPollOptions];
                updatedOptions[index] = e.target.value;
                setNewPollOptions(updatedOptions);
              }}
            />
          ))}

          <button onClick={() => setNewPollOptions([...newPollOptions, ''])}> Add Option </button>
          
          <button onClick={createPoll}>Create Poll</button>

        </div>


        
        {/* Poll Display Section */}
        {selectedPoll && (
          <div key={selectedPoll.id} className="poll-card">
            <h1 className="poll-title">{selectedPoll.title}</h1>

            <div className="options">
              {selectedPoll.options.map((option, index) => (
                <div
                  key={index}
                  className={`option ${isUserChoice(selectedPoll.id, index) ? 'selected' : ''}`}
                  onClick={() => vote(selectedPoll.id, index)}
                >
                  <div className="option-top">
                    <div className="option-left">
                      <div className={`radio ${isUserChoice(selectedPoll.id, index) ? 'radio-selected' : ''}`} />
                      <span className="option-text">{option}</span>
                    </div>
                    {didUserVote(selectedPoll.id) && (
                      <span className="percentage">{getPercentage(selectedPoll, index)}%</span>
                    )}
                  </div>

                  {didUserVote(selectedPoll.id) && (
                    <div className="progress-bar-bg">
                      <div 
                        className={`progress-bar ${isUserChoice(selectedPoll.id, index) ? 'progress-selected' : ''}`}
                        style={{ width: `${getPercentage(selectedPoll, index)}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PollingApp;