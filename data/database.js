const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname);
const DB_FILE = path.join(DATA_DIR, 'db.json');

function loadData() {
  if (!fs.existsSync(DB_FILE)) {
    return getDefaultData();
  }
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    console.error('读取数据库文件失败:', e);
    return getDefaultData();
  }
}

function saveData(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function getDefaultData() {
  return {
    users: [],
    rooms: [],
    tickets: [],
    maintenance: [],
    spareParts: [],
    evaluations: [],
    inspections: [],
    roomStatusHistory: []
  };
}

module.exports = {
  loadData,
  saveData,
  getDefaultData
};
