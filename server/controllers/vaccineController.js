const { db } = require('../database');

exports.getAllVaccines = (req, res) => {
  const { page = 1, pageSize = 10, keyword = '' } = req.query;
  const offset = (page - 1) * pageSize;
  
  let whereClause = '';
  let params = [];
  
  if (keyword) {
    whereClause = 'WHERE name LIKE ? OR code LIKE ? OR manufacturer LIKE ?';
    params = [`%${keyword}%`, `%${keyword}%`, `%${keyword}%`];
  }

  const countSql = `SELECT COUNT(*) as total FROM vaccines ${whereClause}`;
  const dataSql = `SELECT * FROM vaccines ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`;

  db.get(countSql, params, (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.all(dataSql, [...params, parseInt(pageSize), offset], (err, vaccines) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        list: vaccines,
        total: countResult.total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
    });
  });
};

exports.getVaccineById = (req, res) => {
  db.get('SELECT * FROM vaccines WHERE id = ?', [req.params.id], (err, vaccine) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }
    if (!vaccine) {
      return res.status(404).json({ error: '疫苗不存在' });
    }
    res.json(vaccine);
  });
};

exports.createVaccine = (req, res) => {
  const { name, code, manufacturer, specification, dosage, unit, storage_condition, description } = req.body;

  if (!name || !code) {
    return res.status(400).json({ error: '疫苗名称和编码不能为空' });
  }

  const sql = `INSERT INTO vaccines (name, code, manufacturer, specification, dosage, unit, storage_condition, description) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
  
  db.run(sql, [name, code, manufacturer, specification, dosage, unit || '支', storage_condition, description], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint')) {
        return res.status(400).json({ error: '疫苗编码已存在' });
      }
      return res.status(500).json({ error: '创建失败' });
    }
    res.status(201).json({ id: this.lastID, message: '创建成功' });
  });
};

exports.updateVaccine = (req, res) => {
  const { name, code, manufacturer, specification, dosage, unit, storage_condition, description } = req.body;

  const sql = `UPDATE vaccines SET name = ?, code = ?, manufacturer = ?, specification = ?, dosage = ?, unit = ?, storage_condition = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  
  db.run(sql, [name, code, manufacturer, specification, dosage, unit, storage_condition, description, req.params.id], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint')) {
        return res.status(400).json({ error: '疫苗编码已存在' });
      }
      return res.status(500).json({ error: '更新失败' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '疫苗不存在' });
    }
    res.json({ message: '更新成功' });
  });
};
