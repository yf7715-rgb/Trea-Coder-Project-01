const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const tags = db.prepare(`
    SELECT t.*, 
      (SELECT COUNT(*) FROM member_tag_relations r WHERE r.tag_id = t.id) as member_count
    FROM member_tags t
    ORDER BY t.created_at DESC
  `).all();

  res.json({ success: true, data: tags });
});

router.post('/', (req, res) => {
  const { name, color, description } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, message: '标签名称不能为空' });
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();

  try {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO member_tags (id, name, color, description, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, name, color || '#3B82F6', description, now);

    res.json({ success: true, data: { id, name } });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ success: false, message: '标签名称已存在' });
    }
    res.status(500).json({ success: false, message: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  const { name, color, description } = req.body;
  const result = db.prepare(`
    UPDATE member_tags SET name = ?, color = ?, description = ?
    WHERE id = ?
  `).run(name, color, description, req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({ success: false, message: '标签不存在' });
  }
  res.json({ success: true, message: '更新成功' });
});

router.delete('/:id', (req, res) => {
  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('DELETE FROM member_tag_relations WHERE tag_id = ?').run(req.params.id);
    const result = db.prepare('DELETE FROM member_tags WHERE id = ?').run(req.params.id);

    if (result.changes === 0) {
      db.exec('ROLLBACK');
      return res.status(404).json({ success: false, message: '标签不存在' });
    }

    db.exec('COMMIT');
    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '删除失败' });
  }
});

module.exports = router;
