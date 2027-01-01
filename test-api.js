const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImlhdCI6MTc5ODY0NTM0NiwiZXhwIjoxNzk5MjUwMTQ2fQ.5kExQ8kahGriHgg-HDojQ2usxDu4PWz1n51mQ1UcTo4';
const week = [
  [{start:'09:00',end:'10:30',task:'Test task',cat:'study',doneOn:''}],
  [], [], [], [], [], []
];
fetch('http://localhost:3000/api/week', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
  body: JSON.stringify({week: week})
}).then(r => r.json()).then(console.log);