const express = require('express');
const db = require('../database');
const router = express.Router();

const getRegistrationCount = (eventId) => {
  const counts = db.prepare(`
    SELECT 
      SUM(CASE WHEN status IN ('registered', 'confirmed', 'checked_in') THEN 1 ELSE 0 END) as registered_count,
      SUM(CASE WHEN status = 'waitlisted' THEN 1 ELSE 0 END) as waitlist_count,
      SUM(CASE WHEN status = 'checked_in' THEN 1 ELSE 0 END) as checked_in_count
    FROM registrations 
    WHERE event_id = ?
  `).get(eventId);
  return counts;
};

router.get('/', (req, res) => {
  const { search, type, status, startDate, endDate, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (search) {
    where.push('(title LIKE ? OR description LIKE ?)');
    const s = `%${search}%`;
    params.push(s, s);
  }
  if (type) {
    where.push('type = ?');
    params.push(type);
  }
  if (status) {
    where.push('status = ?');
    params.push(status);
  }
  if (startDate) {
    where.push('start_time >= ?');
    params.push(startDate + 'T00:00:00');
  }
  if (endDate) {
    where.push('end_time <= ?');
    params.push(endDate + 'T23:59:59');
  }

  const whereClause = where.length ? ' WHERE ' + where.join(' AND ') : '';
  let query = 'SELECT * FROM events' + whereClause + ' ORDER BY start_time DESC LIMIT ? OFFSET ?';
  let countQuery = 'SELECT COUNT(*) as total FROM events' + whereClause;

  const countParams = [...params];
  params.push(parseInt(limit), offset);

  const events = db.prepare(query).all(...params);
  const { total } = db.prepare(countQuery).get(...countParams);

  const eventsWithStats = events.map(e => ({
    ...e,
    ...getRegistrationCount(e.id)
  }));

  res.json({
    success: true,
    data: {
      items: eventsWithStats,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

router.get('/:id', (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) {
    return res.status(404).json({ success: false, message: '活动不存在' });
  }

  const counts = getRegistrationCount(event.id);
  const relatedBooks = db.prepare(`
    SELECT b.*, r.relation_type
    FROM books b
    JOIN event_book_relations r ON b.id = r.book_id
    WHERE r.event_id = ?
  `).all(event.id);

  const feedbacks = db.prepare(`
    SELECT f.*, m.name as member_name, m.member_code
    FROM feedback f
    JOIN members m ON f.member_id = m.id
    WHERE f.event_id = ?
    ORDER BY f.created_at DESC
  `).all(event.id);

  const avgRating = feedbacks.length ? (feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length).toFixed(1) : null;

  res.json({
    success: true,
    data: {
      ...event,
      ...counts,
      relatedBooks,
      feedbacks,
      avgRating
    }
  });
});

router.post('/', (req, res) => {
  const { title, description, type, start_time, end_time, location, capacity, waitlist_capacity, description_full, organizer_name, tags, is_book_related } = req.body;

  if (!title || !type || !start_time || !end_time || !location || !capacity) {
    return res.status(400).json({ success: false, message: '请填写必要信息' });
  }

  if (new Date(start_time) >= new Date(end_time)) {
    return res.status(400).json({ success: false, message: '结束时间必须晚于开始时间' });
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const id = uuidv4();

  try {
    db.prepare(`
      INSERT INTO events (id, title, description, type, status, start_time, end_time, location, capacity, waitlist_capacity, description_full, organizer_name, tags, is_book_related, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, description, type, start_time, end_time, location, capacity, waitlist_capacity || 0, description_full, organizer_name, JSON.stringify(tags || []), is_book_related ? 1 : 0, null, now, now);

    res.json({ success: true, data: { id, message: '活动创建成功' } });
  } catch (err) {
    res.status(500).json({ success: false, message: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  const { title, description, type, start_time, end_time, location, capacity, waitlist_capacity, description_full, organizer_name, tags, is_book_related, status } = req.body;
  const now = new Date().toISOString();

  if (start_time && end_time && new Date(start_time) >= new Date(end_time)) {
    return res.status(400).json({ success: false, message: '结束时间必须晚于开始时间' });
  }

  try {
    const result = db.prepare(`
      UPDATE events SET 
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        type = COALESCE(?, type),
        start_time = COALESCE(?, start_time),
        end_time = COALESCE(?, end_time),
        location = COALESCE(?, location),
        capacity = COALESCE(?, capacity),
        waitlist_capacity = COALESCE(?, waitlist_capacity),
        description_full = COALESCE(?, description_full),
        organizer_name = COALESCE(?, organizer_name),
        tags = COALESCE(?, tags),
        is_book_related = COALESCE(?, is_book_related),
        status = COALESCE(?, status),
        updated_at = ?
      WHERE id = ?
    `).run(title, description, type, start_time, end_time, location, capacity, waitlist_capacity, description_full, organizer_name, tags ? JSON.stringify(tags) : null, is_book_related, status, now, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: '活动不存在' });
    }

    res.json({ success: true, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ success: false, message: '更新失败' });
  }
});

router.post('/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['draft', 'published', 'ongoing', 'ended', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: '无效的状态' });
  }

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) {
    return res.status(404).json({ success: false, message: '活动不存在' });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE events SET status = ?, updated_at = ? WHERE id = ?').run(status, now, req.params.id);

  res.json({ success: true, message: '状态更新成功' });
});

router.post('/:id/books', (req, res) => {
  const { bookIds, relation_type = 'recommended' } = req.body;
  const eventId = req.params.id;
  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('DELETE FROM event_book_relations WHERE event_id = ?').run(eventId);

    if (bookIds && bookIds.length) {
      const stmt = db.prepare(`
        INSERT INTO event_book_relations (id, event_id, book_id, relation_type, created_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      bookIds.forEach(bookId => {
        stmt.run(uuidv4(), eventId, bookId, relation_type, now);
      });
    }

    db.exec('COMMIT');
    res.json({ success: true, message: '关联书籍更新成功' });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

router.delete('/:id', (req, res) => {
  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('DELETE FROM event_book_relations WHERE event_id = ?').run(req.params.id);
    db.prepare('DELETE FROM feedback WHERE event_id = ?').run(req.params.id);
    db.prepare('DELETE FROM registrations WHERE event_id = ?').run(req.params.id);
    const result = db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);

    if (result.changes === 0) {
      db.exec('ROLLBACK');
      return res.status(404).json({ success: false, message: '活动不存在' });
    }

    db.exec('COMMIT');
    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '删除失败' });
  }
});

module.exports = router;
