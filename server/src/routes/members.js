const express = require('express');
const db = require('../database');
const router = express.Router();

const getMemberWithTags = (id) => {
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(id);
  if (!member) return null;

  const tags = db.prepare(`
    SELECT t.id, t.name, t.color 
    FROM member_tags t
    JOIN member_tag_relations r ON t.id = r.tag_id
    WHERE r.member_id = ?
  `).all(id);

  return { ...member, tags };
};

router.get('/', (req, res) => {
  const { search, level, tagId, status, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (search) {
    where.push('(m.name LIKE ? OR m.member_code LIKE ? OR m.phone LIKE ?)');
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (level) {
    where.push('m.level = ?');
    params.push(level);
  }
  if (status) {
    where.push('m.status = ?');
    params.push(status);
  }

  let query = 'SELECT m.* FROM members m';
  let countQuery = 'SELECT COUNT(*) as total FROM members m';

  if (tagId) {
    query += ' JOIN member_tag_relations r ON m.id = r.member_id';
    countQuery += ' JOIN member_tag_relations r ON m.id = r.member_id';
    where.push('r.tag_id = ?');
    params.push(tagId);
  }

  const whereClause = where.length ? ' WHERE ' + where.join(' AND ') : '';
  query += whereClause + ' ORDER BY m.created_at DESC LIMIT ? OFFSET ?';
  countQuery += whereClause;

  const countParams = [...params];
  params.push(parseInt(limit), offset);

  const members = db.prepare(query).all(...params);
  const { total } = db.prepare(countQuery).get(...countParams);

  const membersWithTags = members.map(m => getMemberWithTags(m.id));

  res.json({
    success: true,
    data: {
      items: membersWithTags,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

router.get('/:id', (req, res) => {
  const member = getMemberWithTags(req.params.id);
  if (!member) {
    return res.status(404).json({ success: false, message: '会员不存在' });
  }

  const registrations = db.prepare(`
    SELECT r.*, e.title, e.start_time, e.type, e.status as event_status
    FROM registrations r
    JOIN events e ON r.event_id = e.id
    WHERE r.member_id = ?
    ORDER BY r.registered_at DESC
  `).all(req.params.id);

  const feedbacks = db.prepare(`
    SELECT f.*, e.title
    FROM feedback f
    JOIN events e ON f.event_id = e.id
    WHERE f.member_id = ?
    ORDER BY f.created_at DESC
  `).all(req.params.id);

  res.json({
    success: true,
    data: {
      ...member,
      registrations,
      feedbacks
    }
  });
});

router.post('/', (req, res) => {
  const { name, phone, email, level, notes } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, message: '会员姓名不能为空' });
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const id = uuidv4();
  const memberCode = 'MBR' + String(Date.now()).slice(-6);

  try {
    db.prepare(`
      INSERT INTO members (id, member_code, name, phone, email, join_date, level, points, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)
    `).run(id, memberCode, name, phone, email, now.slice(0, 10), level || '普通会员', 0, notes, now, now);

    res.json({ success: true, data: { id, memberCode, message: '会员创建成功' } });
  } catch (err) {
    res.status(400).json({ success: false, message: '创建失败，请检查输入' });
  }
});

router.put('/:id', (req, res) => {
  const { name, phone, email, level, status, notes } = req.body;
  const now = new Date().toISOString();

  try {
    const result = db.prepare(`
      UPDATE members SET name = ?, phone = ?, email = ?, level = ?, status = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(name, phone, email, level, status, notes, now, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: '会员不存在' });
    }

    res.json({ success: true, message: '更新成功' });
  } catch (err) {
    res.status(400).json({ success: false, message: '更新失败' });
  }
});

router.post('/:id/tags', (req, res) => {
  const { tagIds } = req.body;
  const memberId = req.params.id;
  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('DELETE FROM member_tag_relations WHERE member_id = ?').run(memberId);

    if (tagIds && tagIds.length) {
      const stmt = db.prepare(`
        INSERT INTO member_tag_relations (id, member_id, tag_id, created_at)
        VALUES (?, ?, ?, ?)
      `);
      tagIds.forEach(tagId => {
        stmt.run(uuidv4(), memberId, tagId, now);
      });
    }

    db.exec('COMMIT');
    res.json({ success: true, message: '标签更新成功' });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ success: false, message: '会员不存在' });
  }
  res.json({ success: true, message: '删除成功' });
});

module.exports = router;
