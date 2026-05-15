const { db } = require('../database');

exports.getAllDamages = (req, res) => {
  const { page = 1, pageSize = 10 } = req.query;
  const offset = (page - 1) * pageSize;

  const countSql = `SELECT COUNT(*) as total FROM damages`;
  const dataSql = `
    SELECT d.*, vb.batch_no, v.name as vaccine_name, u.name as reporter_name
    FROM damages d
    LEFT JOIN vaccine_batches vb ON d.batch_id = vb.id
    LEFT JOIN vaccines v ON vb.vaccine_id = v.id
    LEFT JOIN users u ON d.reporter_id = u.id
    ORDER BY d.created_at DESC LIMIT ? OFFSET ?
  `;

  db.get(countSql, [], (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.all(dataSql, [parseInt(pageSize), offset], (err, damages) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        list: damages,
        total: countResult.total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
    });
  });
};

exports.createDamage = (req, res) => {
  const { batch_id, quantity, reason, damage_date, remark } = req.body;

  if (!batch_id || !quantity || !reason || !damage_date) {
    return res.status(400).json({ error: '请填写必填字段' });
  }

  if (quantity <= 0) {
    return res.status(400).json({ error: '报损数量必须大于0' });
  }

  db.get('SELECT available_quantity FROM inventory WHERE batch_id = ?', [batch_id], (err, inventory) => {
    if (err) {
      return res.status(500).json({ error: '查询库存失败' });
    }
    if (!inventory || inventory.available_quantity < quantity) {
      return res.status(400).json({ error: '可用库存不足' });
    }

    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      const damageSql = `
        INSERT INTO damages (batch_id, quantity, reason, damage_date, reporter_id, remark)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      db.run(damageSql, [batch_id, quantity, reason, damage_date, req.user.id, remark], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: '记录报损失败' });
        }

        const inventorySql = `
          UPDATE inventory 
          SET damaged_quantity = damaged_quantity + ?, 
              available_quantity = available_quantity - ?,
              last_updated = CURRENT_TIMESTAMP
          WHERE batch_id = ?
        `;

        db.run(inventorySql, [quantity, quantity, batch_id], function(err) {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: '更新库存失败' });
          }

          db.run('COMMIT', (err) => {
            if (err) {
              db.run('ROLLBACK');
              return res.status(500).json({ error: '事务提交失败' });
            }
            res.status(201).json({ id: this.lastID, message: '报损成功' });
          });
        });
      });
    });
  });
};
