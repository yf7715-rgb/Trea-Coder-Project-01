const express = require('express');
const db = require('../database');
const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: '请输入用户名和密码' });
  }

  const user = db.prepare('SELECT id, username, name, role, phone, email FROM users WHERE username = ? AND password = ?').get(username, password);

  if (!user) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }

  let member = null;
  if (user.role === 'member') {
    member = db.prepare('SELECT id, member_code, name, level, points, status FROM members WHERE user_id = ?').get(user.id);
  }

  res.json({
    success: true,
    data: {
      user,
      member,
      token: 'mock_token_' + user.id
    }
  });
});

router.post('/register', (req, res) => {
  const { username, password, name, phone, email } = req.body;

  if (!username || !password || !name) {
    return res.status(400).json({ success: false, message: '请填写必要信息' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return res.status(400).json({ success: false, message: '用户名已存在' });
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const userId = uuidv4();
  const memberId = uuidv4();
  const memberCode = 'MBR' + String(Date.now()).slice(-6);

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare(`
      INSERT INTO users (id, username, password, name, role, phone, email, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'member', ?, ?, ?, ?)
    `).run(userId, username, password, name, phone, email, now, now);

    db.prepare(`
      INSERT INTO members (id, user_id, member_code, name, phone, email, join_date, level, points, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, '普通会员', 0, 'active', ?, ?)
    `).run(memberId, userId, memberCode, name, phone, email, now.slice(0, 10), now, now);

    db.exec('COMMIT');

    res.json({
      success: true,
      data: {
        memberCode,
        message: '注册成功'
      }
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '注册失败，请重试' });
  }
});

module.exports = router;
