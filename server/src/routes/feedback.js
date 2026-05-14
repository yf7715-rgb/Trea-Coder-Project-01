const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const { eventId, memberId, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (eventId) {
    where.push('f.event_id = ?');
    params.push(eventId);
  }
  if (memberId) {
    where.push('f.member_id = ?');
    params.push(memberId);
  }

  const whereClause = where.length ? ' WHERE ' + where.join(' AND ') : '';
  let query = `
    SELECT f.*, m.name as member_name, m.member_code, e.title as event_title
    FROM feedback f
    JOIN members m ON f.member_id = m.id
    JOIN events e ON f.event_id = e.id
    ${whereClause}
    ORDER BY f.created_at DESC
    LIMIT ? OFFSET ?
  `;
  let countQuery = 'SELECT COUNT(*) as total FROM feedback f' + whereClause;

  const countParams = [...params];
  params.push(parseInt(limit), offset);

  const feedbacks = db.prepare(query).all(...params);
  const { total } = db.prepare(countQuery).get(...countParams);

  res.json({
    success: true,
    data: {
      items: feedbacks,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

router.post('/', (req, res) => {
  const { eventId, memberId, event_id, member_id, rating, content, comment } = req.body;

  const finalEventId = eventId || event_id;
  const finalMemberId = memberId || member_id;
  const finalContent = content || comment;

  if (!finalEventId || !finalMemberId || !rating) {
    return res.status(400).json({ success: false, message: '请填写必要信息' });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: '评分必须在1-5之间' });
  }

  const reg = db.prepare(`
    SELECT * FROM registrations 
    WHERE event_id = ? AND member_id = ? AND status = 'checked_in'
  `).get(finalEventId, finalMemberId);

  if (!reg) {
    return res.status(400).json({ success: false, message: '只有已签到的会员才能提交反馈' });
  }

  const existing = db.prepare('SELECT * FROM feedback WHERE event_id = ? AND member_id = ?').get(finalEventId, finalMemberId);
  if (existing) {
    return res.status(400).json({ success: false, message: '您已提交过反馈' });
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const id = uuidv4();

  db.prepare(`
    INSERT INTO feedback (id, event_id, member_id, rating, content, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, finalEventId, finalMemberId, rating, finalContent, now);

  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(finalMemberId);
  const oldPoints = member?.points || 0;
  db.prepare('UPDATE members SET points = points + 5 WHERE id = ?').run(finalMemberId);

  res.json({ 
    success: true, 
    data: { 
      id, 
      pointsAwarded: 5,
      oldPoints,
      newPoints: oldPoints + 5,
      message: '反馈提交成功，积分+5' 
    } 
  });
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM feedback WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ success: false, message: '反馈不存在' });
  }
  res.json({ success: true, message: '删除成功' });
});

module.exports = router;
