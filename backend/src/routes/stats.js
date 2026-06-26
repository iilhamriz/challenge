const express = require('express');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const { mean } = require('../utils/stats');
const router = express.Router();

const DATA_PATH = path.join(__dirname, '../../../data/items.json');

let cache = null;

// Invalidate cache whenever items.json changes
fsPromises.access(DATA_PATH)
  .then(() => {
    fs.watch(DATA_PATH, () => {
      cache = null;
    });
  })
  .catch(() => {
    console.warn('items.json not found, fs.watch skipped');
  });

// GET /api/stats
router.get('/', async (req, res, next) => {
  try {
    if (cache) {
      return res.json(cache);
    }

    const raw = await fsPromises.readFile(DATA_PATH, 'utf-8');
    const items = JSON.parse(raw);

    cache = {
      total: items.length,
      averagePrice: mean(items.map(i => i.price)),
    };

    res.json(cache);
  } catch (err) {
    next(err);
  }
});

module.exports = router;