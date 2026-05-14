const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const { search, category, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (search) {
    where.push('(title LIKE ? OR author LIKE ? OR isbn LIKE ?)');
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (category) {
    where.push('category = ?');
    params.push(category);
  }

  const whereClause = where.length ? ' WHERE ' + where.join(' AND ') : '';
  let query = 'SELECT * FROM books' + whereClause + ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  let countQuery = 'SELECT COUNT(*) as total FROM books' + whereClause;

  const countParams = [...params];
  params.push(parseInt(limit), offset);

  const books = db.prepare(query).all(...params);
  const { total } = db.prepare(countQuery).get(...countParams);

  res.json({
    success: true,
    data: {
      items: books,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

router.get('/:id', (req, res) => {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
  if (!book) {
    return res.status(404).json({ success: false, message: '书籍不存在' });
  }

  const relatedEvents = db.prepare(`
    SELECT e.*, r.relation_type
    FROM events e
    JOIN event_book_relations r ON e.id = r.event_id
    WHERE r.book_id = ?
  `).all(req.params.id);

  res.json({
    success: true,
    data: {
      ...book,
      relatedEvents
    }
  });
});

router.post('/', (req, res) => {
  const { title, author, isbn, publisher, category, price, stock, description } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, message: '书名不能为空' });
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const id = uuidv4();

  try {
    db.prepare(`
      INSERT INTO books (id, title, author, isbn, publisher, category, price, stock, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, author, isbn, publisher, category, price, stock || 0, description, now, now);

    res.json({ success: true, data: { id, message: '书籍添加成功' } });
  } catch (err) {
    res.status(500).json({ success: false, message: '添加失败' });
  }
});

router.put('/:id', (req, res) => {
  const { title, author, isbn, publisher, category, price, stock, description } = req.body;
  const now = new Date().toISOString();

  try {
    const result = db.prepare(`
      UPDATE books SET 
        title = COALESCE(?, title),
        author = COALESCE(?, author),
        isbn = COALESCE(?, isbn),
        publisher = COALESCE(?, publisher),
        category = COALESCE(?, category),
        price = COALESCE(?, price),
        stock = COALESCE(?, stock),
        description = COALESCE(?, description),
        updated_at = ?
      WHERE id = ?
    `).run(title, author, isbn, publisher, category, price, stock, description, now, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: '书籍不存在' });
    }

    res.json({ success: true, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ success: false, message: '更新失败' });
  }
});

router.delete('/:id', (req, res) => {
  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('DELETE FROM event_book_relations WHERE book_id = ?').run(req.params.id);
    db.prepare('DELETE FROM purchase_items WHERE book_id = ?').run(req.params.id);
    const result = db.prepare('DELETE FROM books WHERE id = ?').run(req.params.id);

    if (result.changes === 0) {
      db.exec('ROLLBACK');
      return res.status(404).json({ success: false, message: '书籍不存在' });
    }

    db.exec('COMMIT');
    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '删除失败' });
  }
});

module.exports = router;
