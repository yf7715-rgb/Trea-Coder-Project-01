const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { db, JWT_SECRET } = require('../database');

const roleMap = {
  'nurse': '接种护士',
  'keeper': '库管',
  'director': '门诊主任',
  'service': '预约客服'
};

exports.login = (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '数据库错误' });
    }

    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    bcrypt.compare(password, user.password, (err, result) => {
      if (err) {
        return res.status(500).json({ error: '密码验证失败' });
      }

      if (!result) {
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          roleName: roleMap[user.role],
          phone: user.phone
        }
      });
    });
  });
};

exports.getCurrentUser = (req, res) => {
  res.json({
    user: {
      ...req.user,
      roleName: roleMap[req.user.role]
    }
  });
};

exports.logout = (req, res) => {
  res.json({ message: '退出成功' });
};
