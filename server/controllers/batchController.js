const { db } = require('../database');

exports.getAllBatches = (req, res) => {
  const { page = 1, pageSize = 10, vaccine_id, status, expiry_warning } = req.query;
  const offset = (page - 1) * pageSize;
  
  let whereClause = 'WHERE 1=1';
  let params = [];
  
  if (vaccine_id) {
    whereClause += ' AND vb.vaccine_id = ?';
    params.push(vaccine_id);
  }
  
  if (status) {
    whereClause += ' AND vb.status = ?';
    params.push(status);
  }

  if (expiry_warning === 'true') {
    whereClause += ' AND julianday(vb.expiry_date) - julianday("now") <= 30';
  }

  const countSql = `SELECT COUNT(*) as total FROM vaccine_batches vb ${whereClause}`;
  const dataSql = `
    SELECT vb.*, v.name as vaccine_name, v.code as vaccine_code, v.manufacturer,
           i.total_quantity, i.used_quantity, i.reserved_quantity, i.available_quantity,
           julianday(vb.expiry_date) - julianday("now") as days_to_expiry
    FROM vaccine_batches vb
    LEFT JOIN vaccines v ON vb.vaccine_id = v.id
    LEFT JOIN inventory i ON vb.id = i.batch_id
    ${whereClause}
    ORDER BY vb.created_at DESC LIMIT ? OFFSET ?
  `;

  db.get(countSql, params, (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.all(dataSql, [...params, parseInt(pageSize), offset], (err, batches) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      const batchesWithStatus = batches.map(batch => ({
        ...batch,
        expiry_status: batch.days_to_expiry <= 0 ? 'expired' : 
                        batch.days_to_expiry <= 7 ? 'critical' :
                        batch.days_to_expiry <= 30 ? 'warning' : 'normal'
      }));

      res.json({
        list: batchesWithStatus,
        total: countResult.total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
    });
  });
};

exports.getBatchById = (req, res) => {
  const sql = `
    SELECT vb.*, v.name as vaccine_name, v.code as vaccine_code, v.manufacturer, v.specification,
           i.total_quantity, i.used_quantity, i.reserved_quantity, i.available_quantity,
           i.damaged_quantity, i.transferred_quantity
    FROM vaccine_batches vb
    LEFT JOIN vaccines v ON vb.vaccine_id = v.id
    LEFT JOIN inventory i ON vb.id = i.batch_id
    WHERE vb.id = ?
  `;
  
  db.get(sql, [req.params.id], (err, batch) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }
    if (!batch) {
      return res.status(404).json({ error: '批次不存在' });
    }
    res.json(batch);
  });
};

exports.createBatch = (req, res) => {
  const { vaccine_id, batch_no, manufacture_date, expiry_date, quantity, storage_temp, remark } = req.body;

  if (!vaccine_id || !batch_no || !manufacture_date || !expiry_date || !quantity) {
    return res.status(400).json({ error: '请填写必填字段' });
  }

  if (quantity <= 0) {
    return res.status(400).json({ error: '入库数量必须大于0' });
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    const batchSql = `INSERT INTO vaccine_batches (vaccine_id, batch_no, manufacture_date, expiry_date, quantity, storage_temp, remark, created_by) 
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.run(batchSql, [vaccine_id, batch_no, manufacture_date, expiry_date, quantity, storage_temp, remark, req.user.id], function(err) {
      if (err) {
        db.run('ROLLBACK');
        if (err.message.includes('UNIQUE constraint')) {
          return res.status(400).json({ error: '批次号已存在' });
        }
        return res.status(500).json({ error: '创建批次失败' });
      }

      const batchId = this.lastID;
      
      const inventorySql = `INSERT INTO inventory (batch_id, total_quantity, available_quantity) VALUES (?, ?, ?)`;
      
      db.run(inventorySql, [batchId, quantity, quantity], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: '创建库存记录失败' });
        }

        db.run('COMMIT', (err) => {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: '事务提交失败' });
          }
          res.status(201).json({ id: batchId, message: '入库成功' });
        });
      });
    });
  });
};

exports.getExpiryWarning = (req, res) => {
  const sql = `
    SELECT vb.*, v.name as vaccine_name,
           i.available_quantity,
           julianday(vb.expiry_date) - julianday("now") as days_to_expiry
    FROM vaccine_batches vb
    LEFT JOIN vaccines v ON vb.vaccine_id = v.id
    LEFT JOIN inventory i ON vb.id = i.batch_id
    WHERE i.available_quantity > 0 AND julianday(vb.expiry_date) - julianday("now") <= 30
    ORDER BY days_to_expiry ASC
  `;

  db.all(sql, [], (err, batches) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    const result = batches.map(batch => ({
      ...batch,
      warning_level: batch.days_to_expiry <= 0 ? '已过期' :
                     batch.days_to_expiry <= 7 ? '临期（7天内）' :
                     batch.days_to_expiry <= 30 ? '近效期（30天内）' : '正常'
    }));

    res.json(result);
  });
};
