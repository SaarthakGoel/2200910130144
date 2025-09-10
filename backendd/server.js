const { Log } = require('../middleware/logger');
const express = require('express');
const cors = require('cors');

const PORT = 5000;

const app = express();
app.use(cors());
app.use(express.json());

const urls = {};

app.post('/shorturls', async (req, res) => {
  try {
    if (!req.body) return res.status(400).json({ error: "Please provide a valid request body" });

    const { longUrl, validity, shortCode } = req.body;

    if (!longUrl || !validity) {
      Log("backend", "error", "service", "incomplete req body");
      return res.status(400).json({ error: "Please provide a valid req body" });
    }
    if (shortCode && urls[shortCode]) {
      Log("backend", "error", "service", "short code already exists");
      return res.status(400).json({ error: "This short code is already taken" });
    }

    const code = shortCode || Math.random().toString(36).substring(2, 8);
    const expiry = Date.now() + validity * 1000;
    urls[code] = { longUrl, expiry, ClicksData: [], createdAt: Date.now() };
    res.json({ shortLink: `http://localhost:5000/${code}`, expiry: expiry });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


app.get('/stats/all', async (req, res) => {
  try {
    const allStats = Object.keys(urls).map(code => {
        return {
            shortCode: code,
            shortLink: `http://localhost:5000/${code}`,
            ...urls[code]
        };
    });
    
    allStats.sort((a, b) => b.createdAt - a.createdAt);
    res.json(allStats);
  } catch(err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


app.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const urlData = urls[code];
    if (!urlData) {
      Log("backend", "error", "redirect", `short code not found: ${code}`);
      return res.status(404).send('Short URL not found.');
    }
    const { longUrl, expiry, ClicksData } = urlData;
    if (Date.now() > expiry) {
      Log("backend", "warn", "redirect", `short code expired: ${code}`);
      delete urls[code];
      return res.status(410).send('This Short URL has expired.');
    }
    ClicksData.push({
      timestamp: Date.now(),
      source: req.get('User-Agent') || 'unknown',
      location: req.ip || 'unknown'
    });
    return res.redirect(longUrl);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});


app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});