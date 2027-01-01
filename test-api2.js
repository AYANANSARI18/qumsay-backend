const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImlhdCI6MTc5ODY0NTM0NiwiZXhwIjoxNzk5MjUwMTQ2fQ.5kExQ8kahGriHgg-HDojQ2usxDu4PWz1n51mQ1UcTo4';
fetch('http://localhost:3000/api/week', {
  headers: { 'Authorization': 'Bearer ' + token }
}).then(r => r.json()).then(console.log);