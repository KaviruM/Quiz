import { useState, useEffect } from 'react';
import './App.css';

function PollingApp() {
  const [polls, setPolls] = useState([]);
  const [myVotes, setMyVotes] = useState({});
  const [ws, setWs] = useState(null);

  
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
      }
      
      if (data.type === 'voteUpdate') {
        setPolls(currentPolls => 
          currentPolls.map(poll => 
            poll.id === data.pollId 
              ? { ...poll, votes: data.votes }
              : poll
          )
        );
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

  return (
    <div className="app">
      {polls.map(poll => (
        <div key={poll.id} className="poll-card">
          <h1 className="poll-title">{poll.title}</h1>

          <div className="options">
            {poll.options.map((option, index) => (
              <div
                key={index}
                className={`option ${isUserChoice(poll.id, index) ? 'selected' : ''}`}
                onClick={() => vote(poll.id, index)}
              >
                <div className="option-top">
                  <div className="option-left">
                    <div className={`radio ${isUserChoice(poll.id, index) ? 'radio-selected' : ''}`} />
                    <span className="option-text">{option}</span>
                  </div>
                  {didUserVote(poll.id) && (
                    <span className="percentage">{getPercentage(poll, index)}%</span>
                  )}
                </div>

                {didUserVote(poll.id) && (
                  <div className="progress-bar-bg">
                    <div 
                      className={`progress-bar ${isUserChoice(poll.id, index) ? 'progress-selected' : ''}`}
                      style={{ width: `${getPercentage(poll, index)}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default PollingApp;