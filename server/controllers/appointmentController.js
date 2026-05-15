const { db } = require('../database');

function generateAppointmentNo() {
  const date = new Date();
  const timestamp = date.getTime().toString().slice(-6);
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `APT${timestamp}${random}`;
}

exports.getAllAppointments = (req, res) => {
  const { page = 1, pageSize = 10, status, date } = req.query;
  const offset = (page - 1) * pageSize;
  
  let whereClause = 'WHERE 1=1';
  let params = [];
  
  if (status) {
    whereClause += ' AND a.status = ?';
    params.push(status);
  }
  
  if (date) {
    whereClause += ' AND a.appointment_date = ?';
    params.push(date);
  }

  const countSql = `SELECT COUNT(*) as total FROM appointments a ${whereClause}`;
  const dataSql = `
    SELECT a.*, v.name as vaccine_name, vb.batch_no, u.name as creator_name
    FROM appointments a
    LEFT JOIN vaccines v ON a.vaccine_id = v.id
    LEFT JOIN vaccine_batches vb ON a.batch_id = vb.id
    LEFT JOIN users u ON a.created_by = u.id
    ${whereClause}
    ORDER BY a.created_at DESC LIMIT ? OFFSET ?
  `;

  db.get(countSql, params, (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.all(dataSql, [...params, parseInt(pageSize), offset], (err, appointments) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        list: appointments,
        total: countResult.total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
    });
  });
};

exports.getAppointmentById = (req, res) => {
  const sql = `
    SELECT a.*, v.name as vaccine_name, v.specification, vb.batch_no, vb.expiry_date,
           u.name as creator_name
    FROM appointments a
    LEFT JOIN vaccines v ON a.vaccine_id = v.id
    LEFT JOIN vaccine_batches vb ON a.batch_id = vb.id
    LEFT JOIN users u ON a.created_by = u.id
    WHERE a.id = ?
  `;
  
  db.get(sql, [req.params.id], (err, appointment) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }
    if (!appointment) {
      return res.status(404).json({ error: '预约不存在' });
    }
    res.json(appointment);
  });
};

exports.createAppointment = (req, res) => {
  const { patient_name, patient_phone, patient_idcard, vaccine_id, appointment_date, appointment_time, remark } = req.body;

  if (!patient_name || !patient_phone || !vaccine_id || !appointment_date || !appointment_time) {
    return res.status(400).json({ error: '请填写必填字段' });
  }

  db.get(`
    SELECT vb.id as batch_id, i.available_quantity
    FROM vaccine_batches vb
    JOIN inventory i ON vb.id = i.batch_id
    WHERE vb.vaccine_id = ? AND i.available_quantity > 0 AND vb.status = 'normal'
          AND julianday(vb.expiry_date) - julianday("now") > 0
    ORDER BY vb.expiry_date ASC LIMIT 1
  `, [vaccine_id], (err, batch) => {
    if (err) {
      return res.status(500).json({ error: '查询库存失败' });
    }

    if (!batch) {
      return res.status(400).json({ error: '该疫苗暂无可用库存' });
    }

    const appointment_no = generateAppointmentNo();

    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      const appointmentSql = `
        INSERT INTO appointments (appointment_no, patient_name, patient_phone, patient_idcard, 
                                  vaccine_id, batch_id, appointment_date, appointment_time, remark, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.run(appointmentSql, [appointment_no, patient_name, patient_phone, patient_idcard,
                               vaccine_id, batch.batch_id, appointment_date, appointment_time, remark, req.user.id], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: '创建预约失败' });
        }

        const inventorySql = `
          UPDATE inventory 
          SET reserved_quantity = reserved_quantity + 1, 
              available_quantity = available_quantity - 1,
              last_updated = CURRENT_TIMESTAMP
          WHERE batch_id = ?
        `;

        db.run(inventorySql, [batch.batch_id], function(err) {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: '更新库存失败' });
          }

          db.run('COMMIT', (err) => {
            if (err) {
              db.run('ROLLBACK');
              return res.status(500).json({ error: '事务提交失败' });
            }
            res.status(201).json({ id: this.lastID, appointment_no, message: '预约成功' });
          });
        });
      });
    });
  });
};

exports.cancelAppointment = (req, res) => {
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    db.get('SELECT batch_id, status FROM appointments WHERE id = ?', [req.params.id], (err, appointment) => {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: '查询预约失败' });
      }
      if (!appointment) {
        db.run('ROLLBACK');
        return res.status(404).json({ error: '预约不存在' });
      }
      if (appointment.status !== 'pending') {
        db.run('ROLLBACK');
        return res.status(400).json({ error: '只能取消待接种的预约' });
      }

      db.run('UPDATE appointments SET status = "cancelled" WHERE id = ?', [req.params.id], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: '取消预约失败' });
        }

        const inventorySql = `
          UPDATE inventory 
          SET reserved_quantity = reserved_quantity - 1, 
              available_quantity = available_quantity + 1,
              last_updated = CURRENT_TIMESTAMP
          WHERE batch_id = ?
        `;

        db.run(inventorySql, [appointment.batch_id], function(err) {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: '释放库存失败' });
          }

          db.run('COMMIT', (err) => {
            if (err) {
              db.run('ROLLBACK');
              return res.status(500).json({ error: '事务提交失败' });
            }
            res.json({ message: '取消预约成功' });
          });
        });
      });
    });
  });
};
