const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/dashboard', (req, res) => {
  const stats = {
    members: {},
    events: {},
    registrations: {},
    books: {}
  };

  stats.members.total = db.prepare('SELECT COUNT(*) as count FROM members').get().count;
  stats.members.active = db.prepare("SELECT COUNT(*) as count FROM members WHERE status = 'active'").get().count;
  stats.members.byLevel = db.prepare(`
    SELECT level, COUNT(*) as count FROM members 
    GROUP BY level ORDER BY count DESC
  `).all();

  stats.events.total = db.prepare('SELECT COUNT(*) as count FROM events').get().count;
  stats.events.byStatus = db.prepare(`
    SELECT status, COUNT(*) as count FROM events 
    GROUP BY status
  `).all();
  stats.events.upcoming = db.prepare(`
    SELECT COUNT(*) as count FROM events 
    WHERE status IN ('published', 'ongoing') AND start_time >= datetime('now')
  `).get().count;

  stats.registrations.total = db.prepare('SELECT COUNT(*) as count FROM registrations').get().count;
  stats.registrations.checkedIn = db.prepare("SELECT COUNT(*) as count FROM registrations WHERE status = 'checked_in'").get().count;
  stats.registrations.byStatus = db.prepare(`
    SELECT status, COUNT(*) as count FROM registrations 
    GROUP BY status
  `).all();

  stats.books.total = db.prepare('SELECT COUNT(*) as count FROM books').get().count;
  stats.books.totalStock = db.prepare('SELECT COALESCE(SUM(stock), 0) as sum FROM books').get().sum;
  stats.books.byCategory = db.prepare(`
    SELECT category, COUNT(*) as count FROM books 
    WHERE category IS NOT NULL
    GROUP BY category ORDER BY count DESC
  `).all();

  const avgRating = db.prepare(`
    SELECT AVG(rating) as avg FROM feedback
  `).get().avg;
  stats.feedback = {
    total: db.prepare('SELECT COUNT(*) as count FROM feedback').get().count,
    avgRating: avgRating ? Number(avgRating).toFixed(1) : null
  };

  res.json({ success: true, data: stats });
});

module.exports = router;
