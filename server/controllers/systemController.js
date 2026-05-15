const { db, getMenuForRole } = require('../database');

exports.getLoginConfig = (req, res) => {
  const configKeys = ['login_title', 'login_subtitle', 'system_name', 'copyright'];
  db.all('SELECT config_key, config_value FROM system_config WHERE config_key IN (?, ?, ?, ?)', configKeys, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    const config = {};
    rows.forEach(row => {
      config[row.config_key] = row.config_value;
    });
    res.json({
      title: config.login_title || '门诊疫苗库存管理系统',
      subtitle: config.login_subtitle || '请登录您的账号',
      systemName: config.system_name || '疫苗管理系统',
      copyright: config.copyright || '© 2024 门诊疫苗管理系统'
    });
  });
};

exports.getUserMenu = (req, res) => {
  const role = req.user.role;
  const menu = getMenuForRole(role);
  res.json({ menu, role });
};

exports.getSystemConfig = (req, res) => {
  db.all('SELECT config_key, config_value, config_type, description FROM system_config', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    const config = {};
    rows.forEach(row => {
      let value = row.config_value;
      if (row.config_type === 'number') {
        value = parseFloat(value);
      }
      config[row.config_key] = { value, description: row.description };
    });
    res.json(config);
  });
};
