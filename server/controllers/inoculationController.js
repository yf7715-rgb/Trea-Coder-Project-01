const { db } = require('../database');

exports.getAllInoculations = (req, res) => {
  const { page = 1, pageSize = 10, start_date, end_date } = req.query;
  const offset = (page - 1) * pageSize;
  
  let whereClause = 'WHERE 1=1';
  let params = [];
  
  if (start_date) {
    whereClause += ' AND DATE(i.inoculation_date) >= ?';
    params.push(start_date);
  }
  
  if (end_date) {
    whereClause += ' AND DATE(i.inoculation_date) <= ?';
    params.push(end_date);
  }

  const countSql = `SELECT COUNT(*) as total FROM inoculations i ${whereClause}`;
  const dataSql = `
    SELECT i.*, v.name as vaccine_name, vb.batch_no, u.name as nurse_name,
           a.appointment_no, a.patient_idcard
    FROM inoculations i
    LEFT JOIN vaccines v ON i.vaccine_id = v.id
    LEFT JOIN vaccine_batches vb ON i.batch_id = vb.id
    LEFT JOIN users u ON i.nurse_id = u.id
    LEFT JOIN appointments a ON i.appointment_id = a.id
    ${whereClause}
    ORDER BY i.inoculation_date DESC LIMIT ? OFFSET ?
  `;

  db.get(countSql, params, (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.all(dataSql, [...params, parseInt(pageSize), offset], (err, inoculations) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        list: inoculations,
        total: countResult.total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
    });
  });
};

exports.createInoculation = (req, res) => {
  const { appointment_id, patient_name, patient_phone, vaccine_id, batch_id, inoculation_site, remark } = req.body;

  if (!patient_name || !patient_phone || !vaccine_id || !batch_id) {
    return res.status(400).json({ error: '请填写必填字段' });
  }

  db.get('SELECT available_quantity, reserved_quantity FROM inventory WHERE batch_id = ?', [batch_id], (err, inventory) => {
    if (err) {
      return res.status(500).json({ error: '查询库存失败' });
    }
    if (!inventory || inventory.available_quantity <= 0) {
      return res.status(400).json({ error: '该批次库存不足' });
    }

    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      const inoculationSql = `
        INSERT INTO inoculations (appointment_id, patient_name, patient_phone, vaccine_id, 
                                  batch_id, inoculation_site, nurse_id, remark)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.run(inoculationSql, [appointment_id, patient_name, patient_phone, vaccine_id,
                               batch_id, inoculation_site, req.user.id, remark], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: '记录接种失败' });
        }

        let inventorySql;
        let params;
        
        if (appointment_id && inventory.reserved_quantity > 0) {
          inventorySql = `
            UPDATE inventory 
            SET used_quantity = used_quantity + 1, 
                reserved_quantity = reserved_quantity - 1,
                last_updated = CURRENT_TIMESTAMP
            WHERE batch_id = ?
          `;
          params = [batch_id];
        } else {
          inventorySql = `
            UPDATE inventory 
            SET used_quantity = used_quantity + 1, 
                available_quantity = available_quantity - 1,
                last_updated = CURRENT_TIMESTAMP
            WHERE batch_id = ?
          `;
          params = [batch_id];
        }

        db.run(inventorySql, params, function(err) {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: '扣减库存失败' });
          }

          if (appointment_id) {
            db.run('UPDATE appointments SET status = "completed" WHERE id = ?', [appointment_id], function(err) {
              if (err) {
                db.run('ROLLBACK');
                return res.status(500).json({ error: '更新预约状态失败' });
              }
              commitTransaction(res, this.lastID);
            });
          } else {
            commitTransaction(res, this.lastID);
          }
        });
      });
    });
  });
};

function commitTransaction(res, lastID) {
  db.run('COMMIT', (err) => {
    if (err) {
      db.run('ROLLBACK');
      return res.status(500).json({ error: '事务提交失败' });
    }
    res.status(201).json({ id: lastID, message: '接种记录成功' });
  });
}

exports.getStatistics = (req, res) => {
  const todaySql = `SELECT COUNT(*) as today_count FROM inoculations WHERE DATE(inoculation_date) = DATE("now")`;
  const totalSql = `SELECT COUNT(*) as total_count FROM inoculations`;
  const vaccineSql = `
    SELECT v.name, COUNT(*) as count
    FROM inoculations i
    JOIN vaccines v ON i.vaccine_id = v.id
    GROUP BY i.vaccine_id
    ORDER BY count DESC LIMIT 5
  `;

  db.get(todaySql, [], (err, todayResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.get(totalSql, [], (err, totalResult) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      db.all(vaccineSql, [], (err, vaccineStats) => {
        if (err) {
          return res.status(500).json({ error: '查询失败' });
        }

        res.json({
          today_count: todayResult.today_count,
          total_count: totalResult.total_count,
          vaccine_stats: vaccineStats
        });
      });
    });
  });
};
