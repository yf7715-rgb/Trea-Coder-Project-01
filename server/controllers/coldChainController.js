const { db } = require('../database');

exports.getAllRecords = (req, res) => {
  const { page = 1, pageSize = 10, batch_id } = req.query;
  const offset = (page - 1) * pageSize;
  
  let whereClause = 'WHERE 1=1';
  let params = [];
  
  if (batch_id) {
    whereClause += ' AND cc.batch_id = ?';
    params.push(batch_id);
  }

  const countSql = `SELECT COUNT(*) as total FROM cold_chain cc ${whereClause}`;
  const dataSql = `
    SELECT cc.*, vb.batch_no, v.name as vaccine_name, u.name as recorder_name
    FROM cold_chain cc
    LEFT JOIN vaccine_batches vb ON cc.batch_id = vb.id
    LEFT JOIN vaccines v ON vb.vaccine_id = v.id
    LEFT JOIN users u ON cc.recorder_id = u.id
    ${whereClause}
    ORDER BY cc.record_time DESC LIMIT ? OFFSET ?
  `;

  db.get(countSql, params, (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.all(dataSql, [...params, parseInt(pageSize), offset], (err, records) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        list: records,
        total: countResult.total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
    });
  });
};

exports.createRecord = (req, res) => {
  const { batch_id, temperature, status, remark } = req.body;

  if (!batch_id || temperature === undefined) {
    return res.status(400).json({ error: '请填写必填字段' });
  }

  const sql = `
    INSERT INTO cold_chain (batch_id, temperature, recorder_id, status, remark)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(sql, [batch_id, temperature, req.user.id, status || 'normal', remark], function(err) {
    if (err) {
      return res.status(500).json({ error: '记录冷链温度失败' });
    }
    res.status(201).json({ id: this.lastID, message: '冷链温度记录成功' });
  });
};

exports.getLatestByBatch = (req, res) => {
  const sql = `
    SELECT cc.*, vb.batch_no, v.name as vaccine_name
    FROM cold_chain cc
    LEFT JOIN vaccine_batches vb ON cc.batch_id = vb.id
    LEFT JOIN vaccines v ON vb.vaccine_id = v.id
    WHERE cc.batch_id = ?
    ORDER BY cc.record_time DESC LIMIT 10
  `;

  db.all(sql, [req.params.batch_id], (err, records) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }
    res.json(records);
  });
};
