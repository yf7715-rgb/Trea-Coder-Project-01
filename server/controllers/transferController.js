const { db } = require('../database');

function generateTransferNo() {
  const date = new Date();
  const timestamp = date.getTime().toString().slice(-6);
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `TRF${timestamp}${random}`;
}

exports.getAllTransfers = (req, res) => {
  const { page = 1, pageSize = 10, status } = req.query;
  const offset = (page - 1) * pageSize;
  
  let whereClause = 'WHERE 1=1';
  let params = [];
  
  if (status) {
    whereClause += ' AND t.status = ?';
    params.push(status);
  }

  const countSql = `SELECT COUNT(*) as total FROM transfers t ${whereClause}`;
  const dataSql = `
    SELECT t.*, vb.batch_no, v.name as vaccine_name, 
           u1.name as applicant_name, u2.name as approver_name
    FROM transfers t
    LEFT JOIN vaccine_batches vb ON t.batch_id = vb.id
    LEFT JOIN vaccines v ON t.vaccine_id = v.id
    LEFT JOIN users u1 ON t.applicant_id = u1.id
    LEFT JOIN users u2 ON t.approver_id = u2.id
    ${whereClause}
    ORDER BY t.apply_date DESC LIMIT ? OFFSET ?
  `;

  db.get(countSql, params, (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.all(dataSql, [...params, parseInt(pageSize), offset], (err, transfers) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        list: transfers,
        total: countResult.total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
    });
  });
};

exports.createTransfer = (req, res) => {
  const { from_clinic, to_clinic, vaccine_id, batch_id, quantity, remark } = req.body;

  if (!from_clinic || !to_clinic || !vaccine_id || !batch_id || !quantity) {
    return res.status(400).json({ error: '请填写必填字段' });
  }

  if (quantity <= 0) {
    return res.status(400).json({ error: '调拨数量必须大于0' });
  }

  const transfer_no = generateTransferNo();

  const sql = `
    INSERT INTO transfers (transfer_no, from_clinic, to_clinic, vaccine_id, batch_id, quantity, remark, applicant_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(sql, [transfer_no, from_clinic, to_clinic, vaccine_id, batch_id, quantity, remark, req.user.id], function(err) {
    if (err) {
      return res.status(500).json({ error: '创建调拨申请失败' });
    }
    res.status(201).json({ id: this.lastID, transfer_no, message: '调拨申请已提交' });
  });
};

exports.approveTransfer = (req, res) => {
  const { status, remark } = req.body;

  if (!status || !['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: '无效的审批状态' });
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    db.get('SELECT batch_id, quantity, status FROM transfers WHERE id = ?', [req.params.id], (err, transfer) => {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: '查询调拨失败' });
      }
      if (!transfer) {
        db.run('ROLLBACK');
        return res.status(404).json({ error: '调拨申请不存在' });
      }
      if (transfer.status !== 'pending') {
        db.run('ROLLBACK');
        return res.status(400).json({ error: '只能审批待审核的申请' });
      }

      if (status === 'approved') {
        db.get('SELECT available_quantity FROM inventory WHERE batch_id = ?', [transfer.batch_id], (err, inventory) => {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: '查询库存失败' });
          }
          if (!inventory || inventory.available_quantity < transfer.quantity) {
            db.run('ROLLBACK');
            return res.status(400).json({ error: '可用库存不足' });
          }

          const inventorySql = `
            UPDATE inventory 
            SET transferred_quantity = transferred_quantity + ?, 
                available_quantity = available_quantity - ?,
                last_updated = CURRENT_TIMESTAMP
            WHERE batch_id = ?
          `;

          db.run(inventorySql, [transfer.quantity, transfer.quantity, transfer.batch_id], function(err) {
            if (err) {
              db.run('ROLLBACK');
              return res.status(500).json({ error: '更新库存失败' });
            }
            finalizeApproval(res, req.params.id, status, req.user.id, remark);
          });
        });
      } else {
        finalizeApproval(res, req.params.id, status, req.user.id, remark);
      }
    });
  });
};

function finalizeApproval(res, id, status, approver_id, remark) {
  const updateSql = `
    UPDATE transfers 
    SET status = ?, approver_id = ?, approve_date = CURRENT_TIMESTAMP, remark = ?
    WHERE id = ?
  `;

  db.run(updateSql, [status, approver_id, remark, id], function(err) {
    if (err) {
      db.run('ROLLBACK');
      return res.status(500).json({ error: '更新审批状态失败' });
    }

    db.run('COMMIT', (err) => {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: '事务提交失败' });
      }
      res.json({ message: status === 'approved' ? '审批通过' : '审批已驳回' });
    });
  });
}
