const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'vaccine.db');
const db = new sqlite3.Database(dbPath);

const JWT_SECRET = 'vaccine-inventory-secret-key-2024';

const ROLE_PERMISSIONS = {
  nurse: ['dashboard', 'vaccines', 'batches', 'appointments', 'inoculations'],
  keeper: ['dashboard', 'vaccines', 'batches', 'damages', 'cold-chain'],
  director: ['dashboard', 'vaccines', 'batches', 'appointments', 'inoculations', 'damages', 'transfers', 'cold-chain'],
  service: ['dashboard', 'vaccines', 'batches', 'appointments']
};

const MENU_CONFIG = [
  { key: 'dashboard', name: '仪表盘', icon: 'DataBoard', path: '/dashboard' },
  { key: 'vaccines', name: '疫苗信息', icon: 'Medicine', path: '/vaccines' },
  { key: 'batches', name: '批次管理', icon: 'Box', path: '/batches' },
  { key: 'appointments', name: '预约管理', icon: 'Calendar', path: '/appointments' },
  { key: 'inoculations', name: '接种记录', icon: 'User', path: '/inoculations' },
  { key: 'damages', name: '报损管理', icon: 'Delete', path: '/damages' },
  { key: 'transfers', name: '调拨管理', icon: 'Transfer', path: '/transfers' },
  { key: 'cold-chain', name: '冷链监控', icon: 'Snowflake', path: '/cold-chain' }
];

function initDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        phone TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS system_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        config_key TEXT UNIQUE NOT NULL,
        config_value TEXT,
        config_type TEXT DEFAULT 'string',
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS vaccines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        code TEXT UNIQUE NOT NULL,
        manufacturer TEXT,
        specification TEXT,
        dosage REAL,
        unit TEXT DEFAULT '支',
        storage_condition TEXT,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS vaccine_batches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vaccine_id INTEGER NOT NULL,
        batch_no TEXT UNIQUE NOT NULL,
        manufacture_date DATE NOT NULL,
        expiry_date DATE NOT NULL,
        quantity INTEGER NOT NULL,
        storage_temp REAL,
        status TEXT DEFAULT 'normal',
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER,
        FOREIGN KEY (vaccine_id) REFERENCES vaccines(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        batch_id INTEGER NOT NULL UNIQUE,
        total_quantity INTEGER NOT NULL DEFAULT 0,
        used_quantity INTEGER DEFAULT 0,
        reserved_quantity INTEGER DEFAULT 0,
        damaged_quantity INTEGER DEFAULT 0,
        transferred_quantity INTEGER DEFAULT 0,
        available_quantity INTEGER NOT NULL DEFAULT 0,
        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (batch_id) REFERENCES vaccine_batches(id)
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        appointment_no TEXT UNIQUE NOT NULL,
        patient_name TEXT NOT NULL,
        patient_phone TEXT NOT NULL,
        patient_idcard TEXT,
        vaccine_id INTEGER NOT NULL,
        batch_id INTEGER,
        appointment_date DATE NOT NULL,
        appointment_time TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER,
        FOREIGN KEY (vaccine_id) REFERENCES vaccines(id),
        FOREIGN KEY (batch_id) REFERENCES vaccine_batches(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS inoculations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        appointment_id INTEGER,
        patient_name TEXT NOT NULL,
        patient_phone TEXT NOT NULL,
        vaccine_id INTEGER NOT NULL,
        batch_id INTEGER NOT NULL,
        inoculation_site TEXT,
        inoculation_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        nurse_id INTEGER,
        remark TEXT,
        status TEXT DEFAULT 'completed',
        FOREIGN KEY (appointment_id) REFERENCES appointments(id),
        FOREIGN KEY (vaccine_id) REFERENCES vaccines(id),
        FOREIGN KEY (batch_id) REFERENCES vaccine_batches(id),
        FOREIGN KEY (nurse_id) REFERENCES users(id)
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS transfers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transfer_no TEXT UNIQUE NOT NULL,
        from_clinic TEXT NOT NULL,
        to_clinic TEXT NOT NULL,
        vaccine_id INTEGER NOT NULL,
        batch_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        applicant_id INTEGER,
        approver_id INTEGER,
        apply_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        approve_date DATETIME,
        remark TEXT,
        FOREIGN KEY (vaccine_id) REFERENCES vaccines(id),
        FOREIGN KEY (batch_id) REFERENCES vaccine_batches(id),
        FOREIGN KEY (applicant_id) REFERENCES users(id),
        FOREIGN KEY (approver_id) REFERENCES users(id)
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS damages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        batch_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        reason TEXT NOT NULL,
        damage_date DATE NOT NULL,
        reporter_id INTEGER,
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (batch_id) REFERENCES vaccine_batches(id),
        FOREIGN KEY (reporter_id) REFERENCES users(id)
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS cold_chain (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        batch_id INTEGER NOT NULL,
        temperature REAL NOT NULL,
        record_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        recorder_id INTEGER,
        status TEXT DEFAULT 'normal',
        remark TEXT,
        FOREIGN KEY (batch_id) REFERENCES vaccine_batches(id),
        FOREIGN KEY (recorder_id) REFERENCES users(id)
      )`);

      const salt = bcrypt.genSaltSync(10);
      const password = bcrypt.hashSync('123456', salt);

      const users = [
        { username: 'nurse1', name: '张护士', role: 'nurse', phone: '13800138001' },
        { username: 'keeper1', name: '李库管', role: 'keeper', phone: '13800138002' },
        { username: 'director1', name: '王主任', role: 'director', phone: '13800138003' },
        { username: 'service1', name: '赵客服', role: 'service', phone: '13800138004' }
      ];

      const userStmt = db.prepare('INSERT OR IGNORE INTO users (username, password, name, role, phone) VALUES (?, ?, ?, ?, ?)');
      users.forEach(user => {
        userStmt.run(user.username, password, user.name, user.role, user.phone);
      });
      userStmt.finalize();

      const vaccines = [
        { name: '新型冠状病毒灭活疫苗', code: 'COVID-19-001', manufacturer: '国药集团', specification: '0.5ml/支', dosage: 0.5, storage_condition: '2-8℃冷藏' },
        { name: '乙型肝炎疫苗', code: 'HBV-001', manufacturer: '深圳康泰', specification: '10μg/0.5ml', dosage: 0.5, storage_condition: '2-8℃冷藏' },
        { name: '麻疹风疹联合疫苗', code: 'MR-001', manufacturer: '北京生物', specification: '0.5ml/支', dosage: 0.5, storage_condition: '2-8℃冷藏' },
        { name: '水痘减毒活疫苗', code: 'VZV-001', manufacturer: '上海生物', specification: '0.5ml/支', dosage: 0.5, storage_condition: '2-8℃冷藏' },
        { name: '流感病毒裂解疫苗', code: 'FLU-001', manufacturer: '华兰生物', specification: '0.5ml/支', dosage: 0.5, storage_condition: '2-8℃冷藏' }
      ];

      const vaccineStmt = db.prepare('INSERT OR IGNORE INTO vaccines (name, code, manufacturer, specification, dosage, storage_condition) VALUES (?, ?, ?, ?, ?, ?)');
      vaccines.forEach(v => {
        vaccineStmt.run(v.name, v.code, v.manufacturer, v.specification, v.dosage, v.storage_condition);
      });
      vaccineStmt.finalize();

      const systemConfigs = [
        { key: 'login_title', value: '门诊疫苗库存管理系统', desc: '登录页标题' },
        { key: 'login_subtitle', value: '请登录您的账号', desc: '登录页副标题' },
        { key: 'system_name', value: '疫苗管理系统', desc: '系统名称' },
        { key: 'copyright', value: '© 2024 门诊疫苗管理系统', desc: '版权信息' },
        { key: 'cold_chain_min_temp', value: '2', desc: '冷链最低温度(℃)' },
        { key: 'cold_chain_max_temp', value: '8', desc: '冷链最高温度(℃)' },
        { key: 'expiry_warning_days', value: '30', desc: '效期预警天数' },
        { key: 'expiry_critical_days', value: '7', desc: '临期预警天数' }
      ];
      const configStmt = db.prepare('INSERT OR IGNORE INTO system_config (config_key, config_value, description) VALUES (?, ?, ?)');
      systemConfigs.forEach(c => {
        configStmt.run(c.key, c.value, c.desc);
      });
      configStmt.finalize();

      const batchData = [
        { vaccineId: 1, batchNo: 'COVID-20260501-A', mfgDate: '2026-01-15', expDate: '2027-01-14', qty: 500, temp: 5, status: 'normal' },
        { vaccineId: 2, batchNo: 'HBV-20260320-B', mfgDate: '2026-03-20', expDate: '2027-03-19', qty: 300, temp: 4, status: 'normal' },
        { vaccineId: 3, batchNo: 'MR-20260210-C', mfgDate: '2026-02-10', expDate: '2026-06-20', qty: 200, temp: 6, status: 'warning' },
        { vaccineId: 4, batchNo: 'VZV-20260105-D', mfgDate: '2026-01-05', expDate: '2026-06-18', qty: 150, temp: 3, status: 'warning' },
        { vaccineId: 5, batchNo: 'FLU-20251201-E', mfgDate: '2025-12-01', expDate: '2026-05-20', qty: 100, temp: 7, status: 'critical' }
      ];

      const insertBatch = db.prepare('INSERT OR IGNORE INTO vaccine_batches (vaccine_id, batch_no, manufacture_date, expiry_date, quantity, storage_temp, status, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
      const insertInventory = db.prepare('INSERT OR IGNORE INTO inventory (batch_id, total_quantity, available_quantity, last_updated) VALUES (?, ?, ?, ?)');
      const batchIds = [];
      
      batchData.forEach(b => {
        const result = insertBatch.run(b.vaccineId, b.batchNo, b.mfgDate, b.expDate, b.qty, b.temp, b.status, 2, '2026-05-10 09:00:00');
        const batchId = insertBatch.lastID;
        batchIds.push(batchId);
        insertInventory.run(batchId, b.qty, b.qty, '2026-05-10 09:00:00');
      });

      const updateInv = db.prepare('UPDATE inventory SET available_quantity = ?, used_quantity = ?, reserved_quantity = ?, damaged_quantity = ?, transferred_quantity = ?, last_updated = ? WHERE batch_id = ?');
      const inventoryUpdates = [
        { batchIdx: 0, available: 445, used: 15, reserved: 40, damaged: 0, transferred: 50 },
        { batchIdx: 1, available: 248, used: 50, reserved: 0, damaged: 2, transferred: 0 },
        { batchIdx: 2, available: 95, used: 100, reserved: 0, damaged: 5, transferred: 0 },
        { batchIdx: 3, available: 150, used: 0, reserved: 0, damaged: 0, transferred: 0 },
        { batchIdx: 4, available: 0, used: 90, reserved: 0, damaged: 10, transferred: 0 }
      ];
      inventoryUpdates.forEach(u => {
        updateInv.run(u.available, u.used, u.reserved, u.damaged, u.transferred, '2026-05-15 08:00:00', batchIds[u.batchIdx]);
      });

      const appointments = [
        { no: 'APPT20260515001', name: '张三', phone: '13900139001', idcard: '110101199001011234', vaccineId: 1, batchId: batchIds[0], date: '2026-05-15', time: '09:00', status: 'pending', createdBy: 4 },
        { no: 'APPT20260515002', name: '李四', phone: '13900139002', idcard: '110101199102022345', vaccineId: 2, batchId: batchIds[1], date: '2026-05-15', time: '09:30', status: 'completed', createdBy: 4 },
        { no: 'APPT20260515003', name: '王五', phone: '13900139003', idcard: '110101199203033456', vaccineId: 3, batchId: batchIds[2], date: '2026-05-14', time: '14:00', status: 'cancelled', createdBy: 4 },
        { no: 'APPT20260516001', name: '赵六', phone: '13900139004', idcard: '110101199304044567', vaccineId: 1, batchId: batchIds[0], date: '2026-05-16', time: '10:00', status: 'pending', createdBy: 4 },
        { no: 'APPT20260516002', name: '钱七', phone: '13900139005', idcard: '110101199405055678', vaccineId: 1, batchId: batchIds[0], date: '2026-05-16', time: '10:30', status: 'pending', createdBy: 4 }
      ];
      const insertAppt = db.prepare('INSERT OR IGNORE INTO appointments (appointment_no, patient_name, patient_phone, patient_idcard, vaccine_id, batch_id, appointment_date, appointment_time, status, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      appointments.forEach(a => {
        insertAppt.run(a.no, a.name, a.phone, a.idcard, a.vaccineId, a.batchId, a.date, a.time, a.status, a.createdBy, a.date + ' ' + a.time + ':00');
      });

      const inoculations = [
        { apptId: 2, name: '李四', phone: '13900139002', vaccineId: 2, batchId: batchIds[1], site: '左臂三角肌', date: '2026-05-15 09:35:00', nurseId: 1, remark: '接种顺利，无不良反应' },
        { apptId: null, name: '孙八', phone: '13900139006', vaccineId: 1, batchId: batchIds[0], site: '右臂三角肌', date: '2026-05-15 10:15:00', nurseId: 1, remark: '现场挂号接种' },
        { apptId: null, name: '周九', phone: '13900139007', vaccineId: 3, batchId: batchIds[2], site: '左臂三角肌', date: '2026-05-14 14:20:00', nurseId: 1, remark: '' }
      ];
      const insertInoc = db.prepare('INSERT OR IGNORE INTO inoculations (appointment_id, patient_name, patient_phone, vaccine_id, batch_id, inoculation_site, inoculation_date, nurse_id, remark, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      inoculations.forEach(i => {
        insertInoc.run(i.apptId, i.name, i.phone, i.vaccineId, i.batchId, i.site, i.date, i.nurseId, i.remark, 'completed');
      });

      const damages = [
        { batchId: batchIds[2], qty: 5, reason: '破损', date: '2026-05-12', reporterId: 2, remark: '运输过程中包装盒挤压破损' },
        { batchId: batchIds[4], qty: 10, reason: '过期', date: '2026-05-10', reporterId: 2, remark: '库存清库发现过期疫苗' },
        { batchId: batchIds[1], qty: 2, reason: '污染', date: '2026-05-08', reporterId: 2, remark: '瓶塞松动疑似污染' }
      ];
      const insertDamage = db.prepare('INSERT OR IGNORE INTO damages (batch_id, quantity, reason, damage_date, reporter_id, remark, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
      damages.forEach(d => {
        insertDamage.run(d.batchId, d.qty, d.reason, d.date, d.reporterId, d.remark, d.date + ' 10:00:00');
      });

      const transfers = [
        { no: 'TRANS20260510001', from: '中心门诊', to: '社区卫生站A', vaccineId: 1, batchId: batchIds[0], qty: 50, status: 'approved', applicantId: 2, approverId: 3, applyDate: '2026-05-10', approveDate: '2026-05-10', remark: '社区卫生站疫苗缺口补充' },
        { no: 'TRANS20260512001', from: '中心门诊', to: '社区卫生站B', vaccineId: 2, batchId: batchIds[1], qty: 30, status: 'pending', applicantId: 2, approverId: null, applyDate: '2026-05-12', approveDate: null, remark: '紧急调拨申请' },
        { no: 'TRANS20260508001', from: '中心门诊', to: '社区卫生站C', vaccineId: 3, batchId: batchIds[2], qty: 20, status: 'rejected', applicantId: 2, approverId: 3, applyDate: '2026-05-08', approveDate: '2026-05-08', remark: '库存不足，驳回申请' }
      ];
      const insertTransfer = db.prepare('INSERT OR IGNORE INTO transfers (transfer_no, from_clinic, to_clinic, vaccine_id, batch_id, quantity, status, applicant_id, approver_id, apply_date, approve_date, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      transfers.forEach(t => {
        insertTransfer.run(t.no, t.from, t.to, t.vaccineId, t.batchId, t.qty, t.status, t.applicantId, t.approverId, t.applyDate, t.approveDate, t.remark);
      });

      const coldChainRecords = [
        { batchId: batchIds[0], temp: 5.0, time: '2026-05-15 08:00:00', recorderId: 2, status: 'normal', remark: '' },
        { batchId: batchIds[0], temp: 5.2, time: '2026-05-15 12:00:00', recorderId: 2, status: 'normal', remark: '' },
        { batchId: batchIds[0], temp: 4.8, time: '2026-05-15 16:00:00', recorderId: 2, status: 'normal', remark: '' },
        { batchId: batchIds[1], temp: 9.5, time: '2026-05-14 14:30:00', recorderId: 2, status: 'abnormal', remark: '制冷设备短暂故障，温度偏高，已恢复' },
        { batchId: batchIds[1], temp: 4.0, time: '2026-05-14 15:30:00', recorderId: 2, status: 'normal', remark: '设备修复后温度回落' },
        { batchId: batchIds[2], temp: 5.5, time: '2026-05-15 08:00:00', recorderId: 2, status: 'normal', remark: '' },
        { batchId: batchIds[3], temp: 1.5, time: '2026-05-13 20:00:00', recorderId: 2, status: 'abnormal', remark: '夜间温度过低，已调整温控设置' },
        { batchId: batchIds[3], temp: 3.0, time: '2026-05-14 08:00:00', recorderId: 2, status: 'normal', remark: '' },
        { batchId: batchIds[4], temp: 6.5, time: '2026-05-15 08:00:00', recorderId: 2, status: 'normal', remark: '' }
      ];
      const insertCC = db.prepare('INSERT OR IGNORE INTO cold_chain (batch_id, temperature, record_time, recorder_id, status, remark) VALUES (?, ?, ?, ?, ?, ?)');
      coldChainRecords.forEach(c => {
        insertCC.run(c.batchId, c.temp, c.time, c.recorderId, c.status, c.remark);
      });

      insertBatch.finalize();
      insertInventory.finalize();
      updateInv.finalize();
      insertAppt.finalize();
      insertInoc.finalize();
      insertDamage.finalize();
      insertTransfer.finalize();
      insertCC.finalize();

      console.log('数据库初始化完成！');
      resolve();
    });
  });
}

function closeDatabase() {
  return new Promise((resolve) => {
    db.close((err) => {
      if (err) {
        console.error('关闭数据库失败:', err.message);
      } else {
        console.log('数据库已关闭');
      }
      resolve();
    });
  });
}

function getRolePermissions(role) {
  return ROLE_PERMISSIONS[role] || [];
}

function getMenuForRole(role) {
  const permissions = getRolePermissions(role);
  return MENU_CONFIG.filter(menu => permissions.includes(menu.key));
}

function hasPermission(role, module) {
  return getRolePermissions(role).includes(module);
}

if (require.main === module) {
  initDatabase().then(() => closeDatabase());
}

module.exports = { db, initDatabase, JWT_SECRET, ROLE_PERMISSIONS, MENU_CONFIG, getRolePermissions, getMenuForRole, hasPermission };
