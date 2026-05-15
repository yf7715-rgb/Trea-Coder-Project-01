const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'vaccine.db');
const db = new sqlite3.Database(dbPath);

const JWT_SECRET = 'vaccine-inventory-secret-key-2024';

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
        batch_id INTEGER NOT NULL,
        total_quantity INTEGER NOT NULL,
        used_quantity INTEGER DEFAULT 0,
        reserved_quantity INTEGER DEFAULT 0,
        available_quantity INTEGER NOT NULL,
        damaged_quantity INTEGER DEFAULT 0,
        transferred_quantity INTEGER DEFAULT 0,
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

      const stmt = db.prepare('INSERT OR IGNORE INTO users (username, password, name, role, phone) VALUES (?, ?, ?, ?, ?)');
      users.forEach(user => {
        stmt.run(user.username, password, user.name, user.role, user.phone);
      });
      stmt.finalize();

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

if (require.main === module) {
  initDatabase().then(() => closeDatabase());
}

module.exports = { db, initDatabase, JWT_SECRET };
