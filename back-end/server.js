const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const app = express();
const PORT = process.env.PORT || 3000;

const dataDir = path.join(__dirname, 'data');
const eventsFile = path.join(dataDir, 'events.json');
const reportsFile = path.join(dataDir, 'reports.json');

function readJSON(file, fallback){
  try { return JSON.parse(fs.readFileSync(file, 'utf8') || 'null'); }
  catch(e){ return fallback; }
}
function writeJSON(file, data){
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Events API
app.get('/api/events', (req, res) => {
  const list = readJSON(eventsFile, []);
  res.json(list);
});
app.post('/api/events', (req, res) => {
  const { date, title, desc } = req.body;
  if (!date || !title) return res.status(400).json({ error: "date and title required" });
  const list = readJSON(eventsFile, []);
  list.push({ date, title, desc: desc || '' });
  writeJSON(eventsFile, list);
  res.json({ success: true });
});

// Reports API
app.get('/api/reports', (req, res) => {
  const list = readJSON(reportsFile, []);
  res.json(list);
});
app.post('/api/reports', (req, res) => {
  const { sala, nome, role, tipo, desc } = req.body;
  if (!sala || !nome || !tipo || !desc) return res.status(400).json({ error: "missing fields" });
  const list = readJSON(reportsFile, []);
  const id = 'R' + Date.now();
  const rep = { id, sala, nome, role, tipo, desc, status: 'pendente', createdAt: new Date().toISOString() };
  list.unshift(rep);
  writeJSON(reportsFile, list);
  res.json({ success: true, id });
});

// Fallback to index.html for SPA-like behaviour
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});