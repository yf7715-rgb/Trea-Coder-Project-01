import { getDb } from './db';
import dayjs from 'dayjs';
import type { Book, Reader, BorrowRecord, Reservation, DamageRecord, Activity } from './types';

export class LibraryService {
  private db = getDb();

  getBooks(page: number = 1, pageSize: number = 20, category?: string, search?: string) {
    let where = 'WHERE 1=1';
    const params: any[] = [];
    
    if (category) {
      where += ' AND category = ?';
      params.push(category);
    }
    
    if (search) {
      where += ' AND (title LIKE ? OR author LIKE ? OR isbn LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    const offset = (page - 1) * pageSize;
    params.push(pageSize, offset);

    const books = this.db.prepare(`SELECT * FROM books ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params) as Book[];
    const total = (this.db.prepare(`SELECT COUNT(*) as count FROM books ${where}`).get(...params.slice(0, params.length - 2)) as { count: number }).count;

    return { books, total, page, pageSize };
  }

  getBookById(id: number) {
    return this.db.prepare('SELECT * FROM books WHERE id = ?').get(id) as Book | undefined;
  }

  createBook(book: Omit<Book, 'id' | 'created_at' | 'updated_at'>) {
    const stmt = this.db.prepare(`
      INSERT INTO books (isbn, title, author, publisher, publish_date, category, location, total_copies, available_copies, description, cover_url, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      book.isbn || null,
      book.title,
      book.author,
      book.publisher || null,
      book.publish_date || null,
      book.category || null,
      book.location || null,
      book.total_copies,
      book.available_copies,
      book.description || null,
      book.cover_url || null,
      book.status
    );
    return result.lastInsertRowid;
  }

  updateBook(id: number, book: Partial<Book>) {
    const setClauses: string[] = [];
    const params: any[] = [];

    const fields = ['isbn', 'title', 'author', 'publisher', 'publish_date', 'category', 'location', 'total_copies', 'available_copies', 'description', 'cover_url', 'status'];
    for (const field of fields) {
      if (field in book) {
        setClauses.push(`${field} = ?`);
        params.push((book as any)[field]);
      }
    }

    if (setClauses.length === 0) return false;

    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    const stmt = this.db.prepare(`UPDATE books SET ${setClauses.join(', ')} WHERE id = ?`);
    const result = stmt.run(...params);
    return result.changes > 0;
  }

  getReaders(page: number = 1, pageSize: number = 20, search?: string) {
    let where = 'WHERE 1=1';
    const params: any[] = [];
    
    if (search) {
      where += ' AND (name LIKE ? OR card_number LIKE ? OR phone LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    const offset = (page - 1) * pageSize;
    params.push(pageSize, offset);

    const readers = this.db.prepare(`SELECT * FROM readers ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params) as Reader[];
    
    for (const reader of readers) {
      const tags = this.db.prepare('SELECT tag FROM reader_tags WHERE reader_id = ?').all(reader.id) as { tag: string }[];
      reader.tags = tags.map(t => t.tag);
    }

    const total = (this.db.prepare(`SELECT COUNT(*) as count FROM readers ${where}`).get(...params.slice(0, params.length - 2)) as { count: number }).count;

    return { readers, total, page, pageSize };
  }

  getReaderById(id: number) {
    const reader = this.db.prepare('SELECT * FROM readers WHERE id = ?').get(id) as Reader | undefined;
    if (reader) {
      const tags = this.db.prepare('SELECT tag FROM reader_tags WHERE reader_id = ?').all(id) as { tag: string }[];
      reader.tags = tags.map(t => t.tag);
    }
    return reader;
  }

  createReader(reader: Omit<Reader, 'id' | 'created_at' | 'updated_at' | 'borrowed_count' | 'tags'>) {
    return this.db.transaction(() => {
      const stmt = this.db.prepare(`
        INSERT INTO readers (card_number, name, phone, email, address, avatar_url, status, max_books)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const result = stmt.run(
        reader.card_number,
        reader.name,
        reader.phone || null,
        reader.email || null,
        reader.address || null,
        reader.avatar_url || null,
        reader.status,
        reader.max_books
      );
      return result.lastInsertRowid;
    })();
  }

  updateReader(id: number, reader: Partial<Reader>) {
    const setClauses: string[] = [];
    const params: any[] = [];

    const fields = ['card_number', 'name', 'phone', 'email', 'address', 'avatar_url', 'status', 'max_books'];
    for (const field of fields) {
      if (field in reader) {
        setClauses.push(`${field} = ?`);
        params.push((reader as any)[field] || null);
      }
    }

    if (setClauses.length === 0) return false;

    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    const stmt = this.db.prepare(`UPDATE readers SET ${setClauses.join(', ')} WHERE id = ?`);
    const result = stmt.run(...params);
    return result.changes > 0;
  }

  addReaderTag(readerId: number, tag: string) {
    const stmt = this.db.prepare('INSERT OR IGNORE INTO reader_tags (reader_id, tag) VALUES (?, ?)');
    stmt.run(readerId, tag);
  }

  removeReaderTag(readerId: number, tag: string) {
    const stmt = this.db.prepare('DELETE FROM reader_tags WHERE reader_id = ? AND tag = ?');
    stmt.run(readerId, tag);
  }

  borrowBook(bookId: number, readerId: number, days: number = 30) {
    return this.db.transaction(() => {
      const book = this.getBookById(bookId);
      if (!book) throw new Error('图书不存在');
      if (book.available_copies <= 0) throw new Error('图书已被借完');

      const reader = this.getReaderById(readerId);
      if (!reader) throw new Error('读者不存在');
      if (reader.status !== 'active') throw new Error('读者状态异常');
      if (reader.borrowed_count >= reader.max_books) throw new Error('已达最大借阅数量');

      const borrowDate = dayjs().format('YYYY-MM-DD');
      const dueDate = dayjs().add(days, 'day').format('YYYY-MM-DD');

      const stmt = this.db.prepare(`
        INSERT INTO borrow_records (book_id, reader_id, borrow_date, due_date, status)
        VALUES (?, ?, ?, ?, 'borrowed')
      `);
      const result = stmt.run(bookId, readerId, borrowDate, dueDate);

      this.db.prepare('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?').run(bookId);
      this.db.prepare('UPDATE readers SET borrowed_count = borrowed_count + 1 WHERE id = ?').run(readerId);

      return result.lastInsertRowid;
    })();
  }

  returnBook(borrowId: number, damageType?: string, damageDescription?: string) {
    return this.db.transaction(() => {
      const borrow = this.db.prepare('SELECT * FROM borrow_records WHERE id = ?').get(borrowId) as BorrowRecord | undefined;
      if (!borrow) throw new Error('借阅记录不存在');
      if (borrow.status === 'returned') throw new Error('图书已归还');

      const returnDate = dayjs().format('YYYY-MM-DD');
      this.db.prepare('UPDATE borrow_records SET return_date = ?, status = ? WHERE id = ?').run(returnDate, 'returned', borrowId);
      this.db.prepare('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?').run(borrow.book_id);
      this.db.prepare('UPDATE readers SET borrowed_count = borrowed_count - 1 WHERE id = ?').run(borrow.reader_id);

      if (damageType) {
        this.db.prepare(`
          INSERT INTO damage_records (borrow_id, book_id, reader_id, damage_type, description, compensation_status)
          VALUES (?, ?, ?, ?, ?, 'pending')
        `).run(borrowId, borrow.book_id, borrow.reader_id, damageType, damageDescription || null);
      }

      const pendingReservations = this.db.prepare(`
        SELECT * FROM reservations WHERE book_id = ? AND status = 'pending' ORDER BY queue_position ASC LIMIT 1
      `).all(borrow.book_id) as Reservation[];

      if (pendingReservations.length > 0) {
        this.db.prepare("UPDATE reservations SET status = 'fulfilled', notified = 1 WHERE id = ?").run(pendingReservations[0].id);
      }

      return true;
    })();
  }

  renewBook(borrowId: number, days: number = 30) {
    return this.db.transaction(() => {
      const borrow = this.db.prepare('SELECT * FROM borrow_records WHERE id = ?').get(borrowId) as BorrowRecord | undefined;
      if (!borrow) throw new Error('借阅记录不存在');
      if (borrow.status !== 'borrowed') throw new Error('借阅状态异常');
      if (borrow.renew_count >= 2) throw new Error('已达最大续借次数');

      const newDueDate = dayjs(borrow.due_date).add(days, 'day').format('YYYY-MM-DD');
      this.db.prepare('UPDATE borrow_records SET due_date = ?, renew_count = renew_count + 1 WHERE id = ?').run(newDueDate, borrowId);

      return true;
    })();
  }

  getBorrowRecords(page: number = 1, pageSize: number = 20, status?: string, readerId?: number) {
    let where = 'WHERE 1=1';
    const params: any[] = [];

    if (status) {
      where += ' AND borrow_records.status = ?';
      params.push(status);
    }

    if (readerId) {
      where += ' AND borrow_records.reader_id = ?';
      params.push(readerId);
    }

    const offset = (page - 1) * pageSize;
    params.push(pageSize, offset);

    const records = this.db.prepare(`
      SELECT borrow_records.*, books.title as book_title, books.author, readers.name as reader_name
      FROM borrow_records
      LEFT JOIN books ON borrow_records.book_id = books.id
      LEFT JOIN readers ON borrow_records.reader_id = readers.id
      ${where}
      ORDER BY borrow_records.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params);

    const total = (this.db.prepare(`SELECT COUNT(*) as count FROM borrow_records ${where}`).get(...params.slice(0, params.length - 2)) as { count: number }).count;

    return { records, total, page, pageSize };
  }

  reserveBook(bookId: number, readerId: number, days: number = 7) {
    return this.db.transaction(() => {
      const book = this.getBookById(bookId);
      if (!book) throw new Error('图书不存在');
      if (book.available_copies > 0) throw new Error('图书当前可借，无需预约');

      const reader = this.getReaderById(readerId);
      if (!reader) throw new Error('读者不存在');

      const existingReservation = this.db.prepare(`
        SELECT * FROM reservations WHERE book_id = ? AND reader_id = ? AND status = 'pending'
      `).get(bookId, readerId);
      if (existingReservation) throw new Error('已预约过此书');

      const queuePosition = (this.db.prepare(`
        SELECT COUNT(*) as count FROM reservations WHERE book_id = ? AND status = 'pending'
      `).get(bookId) as { count: number }).count + 1;

      const reserveDate = dayjs().format('YYYY-MM-DD');
      const expireDate = dayjs().add(days, 'day').format('YYYY-MM-DD');

      const stmt = this.db.prepare(`
        INSERT INTO reservations (book_id, reader_id, reserve_date, expire_date, status, queue_position)
        VALUES (?, ?, ?, ?, 'pending', ?)
      `);
      const result = stmt.run(bookId, readerId, reserveDate, expireDate, queuePosition);

      return result.lastInsertRowid;
    })();
  }

  getReservations(page: number = 1, pageSize: number = 20, status?: string) {
    let where = 'WHERE 1=1';
    const params: any[] = [];

    if (status) {
      where += ' AND status = ?';
      params.push(status);
    }

    const offset = (page - 1) * pageSize;
    params.push(pageSize, offset);

    const reservations = this.db.prepare(`
      SELECT reservations.*, books.title as book_title, readers.name as reader_name
      FROM reservations
      LEFT JOIN books ON reservations.book_id = books.id
      LEFT JOIN readers ON reservations.reader_id = readers.id
      ${where}
      ORDER BY reservations.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params);

    const total = (this.db.prepare(`SELECT COUNT(*) as count FROM reservations ${where}`).get(...params.slice(0, params.length - 2)) as { count: number }).count;

    return { reservations, total, page, pageSize };
  }

  cancelReservation(reservationId: number) {
    this.db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").run(reservationId);
    return true;
  }

  getOverdueRecords() {
    const today = dayjs().format('YYYY-MM-DD');
    return this.db.prepare(`
      SELECT borrow_records.*, books.title as book_title, readers.name as reader_name, readers.phone, readers.email
      FROM borrow_records
      LEFT JOIN books ON borrow_records.book_id = books.id
      LEFT JOIN readers ON borrow_records.reader_id = readers.id
      WHERE borrow_records.status = 'borrowed' AND borrow_records.due_date < ?
      ORDER BY borrow_records.due_date ASC
    `).all(today);
  }

  getOverdueReminders(borrowId: number) {
    return this.db.prepare(`
      SELECT * FROM overdue_reminders WHERE borrow_id = ? ORDER BY reminder_date DESC
    `).all(borrowId);
  }

  addOverdueReminder(borrowId: number, reminderType: string, note?: string) {
    const stmt = this.db.prepare(`
      INSERT INTO overdue_reminders (borrow_id, reminder_type, note)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(borrowId, reminderType, note || null);
    return result.lastInsertRowid;
  }

  getDamageRecords(page: number = 1, pageSize: number = 20, status?: string) {
    let where = 'WHERE 1=1';
    const params: any[] = [];

    if (status) {
      where += ' AND compensation_status = ?';
      params.push(status);
    }

    const offset = (page - 1) * pageSize;
    params.push(pageSize, offset);

    const records = this.db.prepare(`
      SELECT damage_records.*, books.title as book_title, readers.name as reader_name
      FROM damage_records
      LEFT JOIN books ON damage_records.book_id = books.id
      LEFT JOIN readers ON damage_records.reader_id = readers.id
      ${where}
      ORDER BY damage_records.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params);

    const total = (this.db.prepare(`SELECT COUNT(*) as count FROM damage_records ${where}`).get(...params.slice(0, params.length - 2)) as { count: number }).count;

    return { records, total, page, pageSize };
  }

  processDamageCompensation(damageId: number, amount: number, status: 'paid' | 'waived') {
    this.db.prepare(`
      UPDATE damage_records 
      SET compensation_amount = ?, compensation_status = ?, compensation_date = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(amount, status, damageId);
    return true;
  }

  getActivities(page: number = 1, pageSize: number = 20, status?: string) {
    let where = 'WHERE 1=1';
    const params: any[] = [];

    if (status) {
      where += ' AND status = ?';
      params.push(status);
    }

    const offset = (page - 1) * pageSize;
    params.push(pageSize, offset);

    const activities = this.db.prepare(`SELECT * FROM activities ${where} ORDER BY activity_date ASC LIMIT ? OFFSET ?`).all(...params) as Activity[];
    const total = (this.db.prepare(`SELECT COUNT(*) as count FROM activities ${where}`).get(...params.slice(0, params.length - 2)) as { count: number }).count;

    return { activities, total, page, pageSize };
  }

  getActivityById(id: number) {
    return this.db.prepare('SELECT * FROM activities WHERE id = ?').get(id) as Activity | undefined;
  }

  createActivity(activity: Omit<Activity, 'id' | 'created_at' | 'updated_at' | 'current_participants'>) {
    const stmt = this.db.prepare(`
      INSERT INTO activities (title, description, activity_date, location, max_participants, status, cover_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      activity.title,
      activity.description || null,
      activity.activity_date || null,
      activity.location || null,
      activity.max_participants || null,
      activity.status,
      activity.cover_url || null
    );
    return result.lastInsertRowid;
  }

  updateActivity(id: number, updates: Partial<Activity>) {
    const setClauses: string[] = [];
    const params: any[] = [];

    const fields = ['title', 'description', 'activity_date', 'location', 'max_participants', 'status', 'cover_url'];
    for (const field of fields) {
      if (field in updates) {
        setClauses.push(`${field} = ?`);
        params.push((updates as any)[field] || null);
      }
    }

    if (setClauses.length === 0) return false;

    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    const stmt = this.db.prepare(`UPDATE activities SET ${setClauses.join(', ')} WHERE id = ?`);
    const result = stmt.run(...params);
    return result.changes > 0;
  }

  getActivityParticipants(activityId: number) {
    return this.db.prepare(`
      SELECT ap.*, readers.name as reader_name
      FROM activity_participants ap
      LEFT JOIN readers ON ap.reader_id = readers.id
      WHERE ap.activity_id = ?
      ORDER BY ap.registered_at DESC
    `).all(activityId);
  }

  cancelActivityRegistration(activityId: number, participantId: number) {
    return this.db.transaction(() => {
      const activity = this.getActivityById(activityId);
      if (!activity) throw new Error('活动不存在');
      if (activity.status !== 'upcoming') throw new Error('活动已开始，无法取消报名');

      const result = this.db.prepare(`
        DELETE FROM activity_participants WHERE id = ? AND activity_id = ?
      `).run(participantId, activityId);

      if (result.changes === 0) throw new Error('报名记录不存在');

      this.db.prepare('UPDATE activities SET current_participants = current_participants - 1 WHERE id = ?').run(activityId);

      return true;
    })();
  }

  registerActivity(activityId: number, readerId: number) {
    return this.db.transaction(() => {
      const activity = this.getActivityById(activityId);
      if (!activity) throw new Error('活动不存在');
      if (activity.status !== 'upcoming') throw new Error('活动不可报名');
      if (activity.max_participants && activity.current_participants >= activity.max_participants) throw new Error('活动名额已满');

      try {
        this.db.prepare(`
          INSERT INTO activity_participants (activity_id, reader_id, status)
          VALUES (?, ?, 'registered')
        `).run(activityId, readerId);
      } catch (e) {
        throw new Error('已报名过此活动');
      }

      this.db.prepare('UPDATE activities SET current_participants = current_participants + 1 WHERE id = ?').run(activityId);

      return true;
    })();
  }

  getStats() {
    const bookCount = (this.db.prepare('SELECT COUNT(*) as count FROM books').get() as { count: number }).count;
    const readerCount = (this.db.prepare('SELECT COUNT(*) as count FROM readers').get() as { count: number }).count;
    const borrowedCount = (this.db.prepare("SELECT COUNT(*) as count FROM borrow_records WHERE status = 'borrowed'").get() as { count: number }).count;
    const overdueCount = (this.db.prepare("SELECT COUNT(*) as count FROM borrow_records WHERE status = 'borrowed' AND due_date < DATE('now')").get() as { count: number }).count;
    const reservationCount = (this.db.prepare("SELECT COUNT(*) as count FROM reservations WHERE status = 'pending'").get() as { count: number }).count;

    return {
      bookCount,
      readerCount,
      borrowedCount,
      overdueCount,
      reservationCount,
    };
  }
}

export const libraryService = new LibraryService();
