const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const { memberId, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (memberId) {
    where.push('p.member_id = ?');
    params.push(memberId);
  }

  const whereClause = where.length ? ' WHERE ' + where.join(' AND ') : '';
  let query = `
    SELECT p.*, m.name as member_name, m.member_code
    FROM purchases p
    LEFT JOIN members m ON p.member_id = m.id
    ${whereClause}
    ORDER BY p.purchase_date DESC
    LIMIT ? OFFSET ?
  `;
  let countQuery = 'SELECT COUNT(*) as total FROM purchases p' + whereClause;

  const countParams = [...params];
  params.push(parseInt(limit), offset);

  const purchases = db.prepare(query).all(...params);
  const { total } = db.prepare(countQuery).get(...countParams);

  res.json({
    success: true,
    data: {
      items: purchases,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

router.post('/', (req, res) => {
  const { memberId, items, notes } = req.body;

  if (!items || !items.length) {
    return res.status(400).json({ success: false, message: '请添加购书项目' });
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const purchaseId = uuidv4();

  let totalAmount = 0;
  const validItems = [];

  for (const item of items) {
    const book = db.prepare('SELECT id, price, stock FROM books WHERE id = ?').get(item.bookId);
    if (!book) {
      return res.status(400).json({ success: false, message: `书籍ID ${item.bookId} 不存在` });
    }
    if (book.stock < item.quantity) {
      return res.status(400).json({ success: false, message: `库存不足: ${book.title}` });
    }

    const unitPrice = book.price;
    const subtotal = unitPrice * item.quantity;
    totalAmount += subtotal;

    validItems.push({
      ...item,
      unitPrice,
      subtotal
    });
  }

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare(`
      INSERT INTO purchases (id, member_id, total_amount, purchase_date, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(purchaseId, memberId, totalAmount, now, notes, now);

    const itemStmt = db.prepare(`
      INSERT INTO purchase_items (id, purchase_id, book_id, quantity, unit_price, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const stockStmt = db.prepare('UPDATE books SET stock = stock - ? WHERE id = ?');

    for (const item of validItems) {
      itemStmt.run(uuidv4(), purchaseId, item.bookId, item.quantity, item.unitPrice, item.subtotal);
      stockStmt.run(item.quantity, item.bookId);
    }

    if (memberId && totalAmount > 0) {
      const points = Math.floor(totalAmount);
      db.prepare('UPDATE members SET points = points + ? WHERE id = ?').run(points, memberId);
    }

    db.exec('COMMIT');
    res.json({ success: true, data: { id: purchaseId, totalAmount, message: '购书记录创建成功' } });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, message: '创建失败' });
  }
});

router.get('/:id', (req, res) => {
  const purchase = db.prepare(`
    SELECT p.*, m.name as member_name, m.member_code
    FROM purchases p
    LEFT JOIN members m ON p.member_id = m.id
    WHERE p.id = ?
  `).get(req.params.id);

  if (!purchase) {
    return res.status(404).json({ success: false, message: '购书记录不存在' });
  }

  const items = db.prepare(`
    SELECT pi.*, b.title as book_title, b.author, b.isbn
    FROM purchase_items pi
    JOIN books b ON pi.book_id = b.id
    WHERE pi.purchase_id = ?
  `).all(req.params.id);

  res.json({
    success: true,
    data: {
      ...purchase,
      items
    }
  });
});

module.exports = router;
