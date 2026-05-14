const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'bookstore.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

const initDb = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('staff', 'planner', 'member', 'manager')),
      phone TEXT,
      email TEXT,
      avatar TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      member_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      join_date TEXT NOT NULL,
      points INTEGER DEFAULT 0,
      level TEXT DEFAULT '普通会员' CHECK(level IN ('普通会员', '银卡会员', '金卡会员', '钻石会员')),
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'suspended')),
      birth_date TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS member_tags (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      color TEXT DEFAULT '#3B82F6',
      description TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS member_tag_relations (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL,
      tag_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (member_id) REFERENCES members(id),
      FOREIGN KEY (tag_id) REFERENCES member_tags(id),
      UNIQUE(member_id, tag_id)
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'ongoing', 'ended', 'cancelled')),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      location TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      waitlist_capacity INTEGER DEFAULT 10,
      description_full TEXT,
      cover_image TEXT,
      organizer_id TEXT,
      organizer_name TEXT,
      tags TEXT,
      is_book_related INTEGER DEFAULT 0,
      created_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      status TEXT DEFAULT 'registered' CHECK(status IN ('registered', 'waitlisted', 'confirmed', 'checked_in', 'cancelled', 'no_show')),
      source TEXT DEFAULT 'online',
      notes TEXT,
      registered_at TEXT NOT NULL,
      checked_in_at TEXT,
      cancelled_at TEXT,
      cancelled_reason TEXT,
      FOREIGN KEY (event_id) REFERENCES events(id),
      FOREIGN KEY (member_id) REFERENCES members(id),
      UNIQUE(event_id, member_id)
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      content TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id),
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT,
      isbn TEXT,
      publisher TEXT,
      publish_date TEXT,
      category TEXT,
      price REAL,
      stock INTEGER DEFAULT 0,
      description TEXT,
      cover_image TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS purchases (
      id TEXT PRIMARY KEY,
      member_id TEXT,
      total_amount REAL NOT NULL,
      purchase_date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_items (
      id TEXT PRIMARY KEY,
      purchase_id TEXT NOT NULL,
      book_id TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (purchase_id) REFERENCES purchases(id),
      FOREIGN KEY (book_id) REFERENCES books(id)
    );

    CREATE TABLE IF NOT EXISTS event_book_relations (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      book_id TEXT NOT NULL,
      relation_type TEXT DEFAULT 'recommended' CHECK(relation_type IN ('recommended', 'sponsored', 'theme')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id),
      FOREIGN KEY (book_id) REFERENCES books(id),
      UNIQUE(event_id, book_id)
    );

    CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);
    CREATE INDEX IF NOT EXISTS idx_members_name ON members(name);
    CREATE INDEX IF NOT EXISTS idx_registrations_event ON registrations(event_id);
    CREATE INDEX IF NOT EXISTS idx_registrations_member ON registrations(member_id);
    CREATE INDEX IF NOT EXISTS idx_events_time ON events(start_time);
    CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
    CREATE INDEX IF NOT EXISTS idx_feedback_event ON feedback(event_id);
    CREATE INDEX IF NOT EXISTS idx_purchases_member ON purchases(member_id);
  `);
};

initDb();

module.exports = db;
