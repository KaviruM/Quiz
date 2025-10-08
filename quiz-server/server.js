const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 8080 });

// In-memory data
let polls = [
  {
    id: '1',
    title: 'Favorite Language',
    options: ['HTML', 'Java', 'Python', 'jQuery'],
    votes: [0, 0, 0, 0]
  }
];

let clientVotes = new Map();

// Handle WebSocket connections
wss.on('connection', (ws) => {
  console.log('Client connected');
  clientVotes.set(ws, new Map());
  
// Send initial polls
  ws.send(JSON.stringify({
    type: 'init',
    polls: polls
  }));
  

  // Handle incoming messages
  ws.on('message', (message) => {
    const data = JSON.parse(message);
    
    // Handle vote
    if (data.type === 'vote') {
      const poll = polls.find(p => p.id === data.pollId);
      const userVotes = clientVotes.get(ws);
      
      // Prevent multiple votes
      if (!userVotes.has(data.pollId)) {
        poll.votes[data.optionIndex]++;
        userVotes.set(data.pollId, data.optionIndex);

        // Send updated votes to all clients
        wss.clients.forEach(client => {
          client.send(JSON.stringify({
            type: 'voteUpdate',
            pollId: data.pollId,
            votes: poll.votes
          }));
        });
      }
    }
    
    // Handle new poll creation
    if (data.type === 'createPoll') {
      const newPoll = {
        id: Date.now().toString(),
        title: data.title,
        options: data.options,
        votes: new Array(data.options.length).fill(0)
      };
      
      polls.push(newPoll);
      

      // Send new poll data to all clients
      wss.clients.forEach(client => {
        client.send(JSON.stringify({
          type: 'newPoll',
          poll: newPoll
        }));
      });
    }
  });
  
  ws.on('close', () => {
    console.log('Client disconnected');
    clientVotes.delete(ws);
  });
});

console.log('Server running on ws://localhost:8080');