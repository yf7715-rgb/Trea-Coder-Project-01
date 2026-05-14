const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const { memberId, search, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (memberId) {
    where.push('p.member_id = ?');
    params.push(memberId);
  }

  if (search) {
    where.push('(m.name LIKE ? OR b.title LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = where.length ? ' WHERE ' + where.join(' AND ') : '';

  let pagedQuery = `
    SELECT DISTINCT p.id
    FROM purchases p
    LEFT JOIN members m ON p.member_id = m.id
    LEFT JOIN purchase_items pi ON p.id = pi.purchase_id
    LEFT JOIN books b ON pi.book_id = b.id
    ${whereClause}
    ORDER BY p.purchase_date DESC
    LIMIT ? OFFSET ?
  `;

  let countQuery = `
    SELECT COUNT(DISTINCT p.id) as total
    FROM purchases p
    LEFT JOIN members m ON p.member_id = m.id
    LEFT JOIN purchase_items pi ON p.id = pi.purchase_id
    LEFT JOIN books b ON pi.book_id = b.id
    ${whereClause}
  `;

  const countParams = [...params];
  const pagedParams = [...params, parseInt(limit), offset];

  const pagedIds = db.prepare(pagedQuery).all(...pagedParams).map(r => r.id);
  const { total } = db.prepare(countQuery).get(...countParams);

  if (pagedIds.length === 0) {
    return res.json({
      success: true,
      data: {
        items: [],
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  }

  const placeholders = pagedIds.map(() => '?').join(',');
  const detailQuery = `
    SELECT 
      p.id, p.member_id, p.total_amount, p.purchase_date, p.notes, p.created_at,
      m.name as member_name, m.member_code,
      b.id as book_id, b.title as book_title, b.author, b.isbn, b.category,
      pi.quantity, pi.unit_price, pi.subtotal,
      CASE WHEN m.id IS NOT NULL THEN CAST(FLOOR(pi.subtotal) AS INTEGER) ELSE 0 END as item_points
    FROM purchases p
    LEFT JOIN members m ON p.member_id = m.id
    JOIN purchase_items pi ON p.id = pi.purchase_id
    JOIN books b ON pi.book_id = b.id
    WHERE p.id IN (${placeholders})
    ORDER BY p.purchase_date DESC
  `;

  const rows = db.prepare(detailQuery).all(...pagedIds);

  const groupedPurchases = [];
  const purchaseMap = new Map();

  for (const row of rows) {
    if (!purchaseMap.has(row.id)) {
      purchaseMap.set(row.id, {
        id: row.id,
        member_id: row.member_id,
        member_name: row.member_name,
        member_code: row.member_code,
        purchase_date: row.purchase_date,
        total_amount: row.total_amount || 0,
        notes: row.notes,
        created_at: row.created_at,
        total_quantity: 0,
        points_awarded: 0,
        books: [],
        first_book_title: null
      });
    }
    const purchase = purchaseMap.get(row.id);
    purchase.total_quantity += row.quantity;
    purchase.points_awarded += row.item_points || 0;
    if (!purchase.first_book_title) {
      purchase.first_book_title = row.book_title;
    }
    purchase.books.push({
      book_id: row.book_id,
      book_title: row.book_title,
      author: row.author,
      isbn: row.isbn,
      category: row.category,
      quantity: row.quantity,
      unit_price: row.unit_price,
      subtotal: row.subtotal
    });
  }

  for (const [, p] of purchaseMap) {
    groupedPurchases.push(p);
  }

  res.json({
    success: true,
    data: {
      items: groupedPurchases,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

router.post('/', (req, res) => {
  const { memberId, items, notes, member_id, book_id, bookId, quantity, price } = req.body;

  let purchaseItems = items;
  const finalMemberId = memberId || member_id;

  if (!purchaseItems || !Array.isArray(purchaseItems) || purchaseItems.length === 0) {
    if (bookId || book_id) {
      purchaseItems = [{
        bookId: bookId || book_id,
        quantity: quantity || 1,
        price: price
      }];
    } else {
      return res.status(400).json({ success: false, message: '请添加购书项目' });
    }
  }

  const { v4: uuidv4 } = require('uuid');
  const now = new Date().toISOString();
  const purchaseId = uuidv4();

  let totalAmount = 0;
  const validItems = [];

  for (const item of purchaseItems) {
    const itemBookId = item.bookId || item.book_id;
    const itemQuantity = item.quantity || 1;
    const book = db.prepare('SELECT id, title, price, stock FROM books WHERE id = ?').get(itemBookId);
    if (!book) {
      return res.status(400).json({ success: false, message: `书籍ID ${itemBookId} 不存在` });
    }
    if (book.stock < itemQuantity) {
      return res.status(400).json({ success: false, message: `库存不足: ${book.title}` });
    }

    const unitPrice = item.price || book.price;
    const subtotal = unitPrice * itemQuantity;
    totalAmount += subtotal;

    validItems.push({
      bookId: itemBookId,
      quantity: itemQuantity,
      unitPrice,
      subtotal
    });
  }

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare(`
      INSERT INTO purchases (id, member_id, total_amount, purchase_date, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(purchaseId, finalMemberId, totalAmount, now, notes, now);

    const itemStmt = db.prepare(`
      INSERT INTO purchase_items (id, purchase_id, book_id, quantity, unit_price, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const stockStmt = db.prepare('UPDATE books SET stock = stock - ? WHERE id = ?');

    for (const item of validItems) {
      itemStmt.run(uuidv4(), purchaseId, item.bookId, item.quantity, item.unitPrice, item.subtotal);
      stockStmt.run(item.quantity, item.bookId);
    }

    let pointsAwarded = 0;
    let oldPoints = 0;
    let newPoints = 0;

    if (finalMemberId && totalAmount > 0) {
      pointsAwarded = Math.floor(totalAmount);
      const member = db.prepare('SELECT * FROM members WHERE id = ?').get(finalMemberId);
      oldPoints = member?.points || 0;
      newPoints = oldPoints + pointsAwarded;
      db.prepare('UPDATE members SET points = ? WHERE id = ?').run(newPoints, finalMemberId);
    }

    db.exec('COMMIT');
    res.json({ 
      success: true, 
      data: { 
        id: purchaseId, 
        totalAmount,
        pointsAwarded,
        oldPoints,
        newPoints,
        message: '购书记录创建成功' 
      } 
    });
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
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
