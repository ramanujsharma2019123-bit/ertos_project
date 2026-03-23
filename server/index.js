const express = require('express');

const app = express();
const port = process.env.PORT || 4000;

app.use(express.json());

const activityLog = [];
let latestSnapshot = {
  activity: 'standing',
  stepCount: 0,
  cadence: 0,
  currentTime: new Date().toISOString(),
  activitySince: new Date().toISOString(),
  altitudeTrend: 0,
  receivedAt: new Date().toISOString(),
};

app.get('/health', (_req, res) => {
  res.json({ ok: true, at: new Date().toISOString() });
});

app.get('/api/activity', (_req, res) => {
  res.json({ latest: latestSnapshot, history: activityLog.slice(0, 50) });
});

app.post('/api/activity', (req, res) => {
  const payload = req.body || {};

  latestSnapshot = {
    activity: payload.activity || 'standing',
    stepCount: Number(payload.stepCount || 0),
    cadence: Number(payload.cadence || 0),
    currentTime: payload.currentTime || new Date().toISOString(),
    activitySince: payload.activitySince || new Date().toISOString(),
    altitudeTrend: Number(payload.altitudeTrend || 0),
    receivedAt: new Date().toISOString(),
  };

  activityLog.unshift(latestSnapshot);
  if (activityLog.length > 200) {
    activityLog.length = 200;
  }

  res.status(201).json({ saved: true, latest: latestSnapshot });
});

app.listen(port, () => {
  console.log(`Fitness tracker API listening on http://localhost:${port}`);
});
