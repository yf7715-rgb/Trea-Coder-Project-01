const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const { eventId, memberId, status, eventStatus, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (eventId) {
    where.push('r.event_id = ?');
    params.push(eventId);
  }
  if (memberId) {
    where.push('r.member_id = ?');
    params.push(memberId);
  }
  if (status) {
    where.push('r.status = ?');
    params.push(status);
  }
  if (eventStatus) {
    if (eventStatus === 'upcoming') {
      where.push("e.status IN ('published', 'ongoing') AND e.start_time > datetime('now')");
    } else if (eventStatus === 'ongoing') {
      where.push("e.status = 'ongoing'");
    } else if (eventStatus === 'ended') {
      where.push("e.status = 'ended'");
    } else if (eventStatus === 'cancelled') {
      where.push("e.status = 'cancelled'");
    }
  }

  const whereClause = where.length ? ' WHERE ' + where.join(' AND ') : '';
  let query = `
    SELECT r.*, 
           m.name as member_name, m.member_code, m.phone as member_phone,
           e.title as event_title, e.type as event_type, e.start_time as event_start_time, 
           e.end_time as event_end_time, e.location as event_location, 
           e.capacity as event_capacity, e.status as event_status,
           f.rating as feedback_rating, f.content as feedback_comment
    FROM registrations r
    JOIN members m ON r.member_id = m.id
    JOIN events e ON r.event_id = e.id
    LEFT JOIN feedback f ON r.event_id = f.event_id AND r.member_id = f.member_id
    ${whereClause}
    ORDER BY r.registered_at DESC
    LIMIT ? OFFSET ?
  `;
  let countQuery = `
    SELECT COUNT(*) as total FROM registrations r
    JOIN events e ON r.event_id = e.id
    ${whereClause}
  `;

  const countParams = [...params];
  params.push(parseInt(limit), offset);

  const registrations = db.prepare(query).all(...params);
  const { total } = db.prepare(countQuery).get(...countParams);

  res.json({
    success: true,
    data: {
      items: registrations,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

router.post('/', (req, res) => {
  const { eventId, memberId, source = 'online', notes } = req.body;

  if (!eventId || !memberId) {
    return res.status(400).json({ success: false, message: '活动和会员信息必填' });
  }

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: '活动不存在' });
  }

  if (event.status !== 'published' && event.status !== 'ongoing') {
    return res.status(400).json({ success: false, message: '当前活动状态不允许报名' });
  }

  const existing = db.prepare('SELECT * FROM registrations WHERE event_id = ? AND member_id = ?').get(eventId, memberId);
  if (existing) {
    return res.status(400).json({ success: false, message: '您已报名此活动' });
  }

  const counts = db.prepare(`
    SELECT 
      COUNT(CASE WHEN status IN ('registered', 'confirmed', 'checked_in') THEN 1 END) as registered_count,
      COUNT(CASE WHEN status = 'waitlisted' THEN 1 END) as waitlist_count
    FROM registrations WHERE event_id = ?
  `).get(eventId);

  let status = 'registered';
  if (counts.registered_count >= event.capacity) {
    if (event.waitlist_capacity > 0 && counts.waitlist_count >= event.waitlist_capacity) {
      return res.status(400).json({ success: false, message: '活动已报满，候补名额也已满' });
    }
    status = 'waitlisted';
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const id = uuidv4();

  try {
    db.prepare(`
      INSERT INTO registrations (id, event_id, member_id, status, source, notes, registered_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, eventId, memberId, status, source, notes, now);

    const message = status === 'waitlisted' ? '报名成功，您已加入候补名单' : '报名成功';
    res.json({ success: true, data: { id, status, message } });
  } catch (err) {
    res.status(500).json({ success: false, message: '报名失败' });
  }
});

router.post('/:id/checkin', (req, res) => {
  const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(req.params.id);
  if (!reg) {
    return res.status(404).json({ success: false, message: '报名记录不存在' });
  }

  if (reg.status === 'cancelled') {
    return res.status(400).json({ success: false, message: '该报名已取消' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE registrations SET status = 'checked_in', checked_in_at = ?
    WHERE id = ?
  `).run(now, req.params.id);

  db.prepare('UPDATE members SET points = points + 10 WHERE id = ?').run(reg.member_id);

  res.json({ success: true, message: '签到成功，积分+10' });
});

router.post('/:id/cancel', (req, res) => {
  const { reason } = req.body;
  const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(req.params.id);
  if (!reg) {
    return res.status(404).json({ success: false, message: '报名记录不存在' });
  }

  if (reg.status === 'cancelled' || reg.status === 'checked_in') {
    return res.status(400).json({ success: false, message: '无法取消当前状态的报名' });
  }

  const now = new Date().toISOString();

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare(`
      UPDATE registrations SET status = 'cancelled', cancelled_at = ?, cancelled_reason = ?
      WHERE id = ?
    `).run(now, reason, req.params.id);

    if (reg.status === 'waitlisted') {
      db.exec('COMMIT');
      return res.json({ success: true, message: '取消成功' });
    }

    const waitlisted = db.prepare(`
      SELECT id FROM registrations 
      WHERE event_id = ? AND status = 'waitlisted'
      ORDER BY registered_at ASC LIMIT 1
    `).get(reg.event_id);

    if (waitlisted) {
      db.prepare(`
        UPDATE registrations SET status = 'registered'
        WHERE id = ?
      `).run(waitlisted.id);
    }

    db.exec('COMMIT');
    res.json({ success: true, message: waitlisted ? '取消成功，候补会员已自动转正' : '取消成功' });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '取消失败' });
  }
});

router.post('/:id/transfer', (req, res) => {
  const { newMemberId, toMemberId, to_member_id } = req.body;
  const targetMemberId = toMemberId || to_member_id || newMemberId;
  const regId = req.params.id;

  if (!targetMemberId) {
    return res.status(400).json({ success: false, message: '请选择转让目标会员' });
  }

  const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(regId);
  if (!reg) {
    return res.status(404).json({ success: false, message: '原报名记录不存在' });
  }

  if (reg.status !== 'registered' && reg.status !== 'confirmed') {
    return res.status(400).json({ success: false, message: '当前状态不允许改签' });
  }

  const existing = db.prepare('SELECT * FROM registrations WHERE event_id = ? AND member_id = ?').get(reg.event_id, targetMemberId);
  if (existing) {
    return res.status(400).json({ success: false, message: '目标会员已报名此活动' });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE registrations SET member_id = ? WHERE id = ?').run(targetMemberId, regId);

  res.json({ success: true, message: '改签成功' });
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM registrations WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ success: false, message: '记录不存在' });
  }
  res.json({ success: true, message: '删除成功' });
});

module.exports = router;
