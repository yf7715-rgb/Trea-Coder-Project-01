import { getDb } from '../lib/db';
import dayjs from 'dayjs';

const db = getDb();

export function seedDatabase() {
  db.transaction(() => {
    const stmt = db.prepare(`INSERT OR IGNORE INTO books (isbn, title, author, publisher, publish_date, category, location, total_copies, available_copies, description, cover_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    
    const books = [
      ['9787020002207', '红楼梦', '曹雪芹', '人民文学出版社', '2008-01-01', '古典文学', 'A区-01-01', 5, 3, '中国古典四大名著之首，清代作家曹雪芹创作的章回体长篇小说。', 'https://picsum.photos/seed/book1/200/300'],
      ['9787020002214', '三国演义', '罗贯中', '人民文学出版社', '2008-01-01', '古典文学', 'A区-01-02', 4, 2, '中国古典四大名著之一，是中国第一部长篇章回体历史演义小说。', 'https://picsum.photos/seed/book2/200/300'],
      ['9787020002221', '西游记', '吴承恩', '人民文学出版社', '2008-01-01', '古典文学', 'A区-01-03', 6, 4, '中国古典四大名著之一，是中国古代第一部浪漫主义章回体长篇神魔小说。', 'https://picsum.photos/seed/book3/200/300'],
      ['9787020002238', '水浒传', '施耐庵', '人民文学出版社', '2008-01-01', '古典文学', 'A区-01-04', 4, 1, '中国古典四大名著之一，是中国历史上第一部用白话文写成的章回体小说。', 'https://picsum.photos/seed/book4/200/300'],
      ['9787544245586', '百年孤独', '加西亚·马尔克斯', '南海出版公司', '2011-06-01', '外国文学', 'B区-02-01', 3, 2, '魔幻现实主义文学的代表作，描写了布恩迪亚家族七代人的传奇故事。', 'https://picsum.photos/seed/book5/200/300'],
      ['9787544270878', '解忧杂货店', '东野圭吾', '南海出版公司', '2014-05-01', '外国文学', 'B区-02-02', 5, 0, '日本作家东野圭吾写作的长篇小说，讲述了一家名为“解忧杂货店”的神奇店铺的故事。', 'https://picsum.photos/seed/book6/200/300'],
      ['9787111217047', '代码整洁之道', 'Robert C. Martin', '机械工业出版社', '2010-01-01', '计算机', 'C区-03-01', 3, 3, '软件工程领域的经典著作，教导程序员如何编写整洁、高效、可维护的代码。', 'https://picsum.photos/seed/book7/200/300'],
      ['9787115428028', 'JavaScript高级程序设计', 'Nicholas C. Zakas', '人民邮电出版社', '2017-10-01', '计算机', 'C区-03-02', 4, 2, 'JavaScript经典教程，全面介绍JavaScript语言的核心概念和高级特性。', 'https://picsum.photos/seed/book8/200/300'],
      ['9787506356224', '活着', '余华', '作家出版社', '2012-08-01', '当代文学', 'D区-04-01', 5, 3, '余华的代表作之一，讲述了农村人福贵悲惨的人生遭遇。', 'https://picsum.photos/seed/book9/200/300'],
      ['9787540449728', '三体', '刘慈欣', '重庆出版社', '2008-01-01', '科幻小说', 'E区-05-01', 6, 2, '中国科幻文学的里程碑之作，讲述了地球人类文明和三体文明的信息交流、生死搏杀及两个文明在宇宙中的兴衰历程。', 'https://picsum.photos/seed/book10/200/300'],
    ];
    
    for (const book of books) {
      stmt.run(book);
    }

    const readerStmt = db.prepare(`INSERT OR IGNORE INTO readers (card_number, name, phone, email, address, max_books, borrowed_count) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    
    const readers = [
      ['R001', '张三', '13800138001', 'zhangsan@email.com', '北京市朝阳区XX街道XX号', 5, 2],
      ['R002', '李四', '13800138002', 'lisi@email.com', '北京市海淀区XX街道XX号', 5, 1],
      ['R003', '王五', '13800138003', 'wangwu@email.com', '北京市西城区XX街道XX号', 5, 0],
      ['R004', '赵六', '13800138004', 'zhaoliu@email.com', '北京市东城区XX街道XX号', 5, 3],
      ['R005', '孙七', '13800138005', 'sunqi@email.com', '北京市丰台区XX街道XX号', 5, 1],
      ['R006', '周八', null, 'zhouba@email.com', '北京市石景山区XX街道XX号', 5, 1],
    ];
    
    for (const reader of readers) {
      readerStmt.run(reader);
    }

    const tagStmt = db.prepare(`INSERT OR IGNORE INTO reader_tags (reader_id, tag) VALUES (?, ?)`);
    const tags = [
      [1, '学生'], [1, '常客'], [1, '文学爱好者'],
      [2, '上班族'], [2, '科幻迷'],
      [3, '学生'], [3, '技术控'],
      [4, '退休'], [4, '常客'], [4, '历史爱好者'],
      [5, '学生'], [5, '志愿者'],
    ];
    for (const tag of tags) {
      tagStmt.run(tag);
    }

    const borrowStmt = db.prepare(`INSERT OR IGNORE INTO borrow_records (book_id, reader_id, borrow_date, due_date, return_date, status, renew_count) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    
    const borrows = [
      [1, 1, dayjs().subtract(5, 'day').format('YYYY-MM-DD'), dayjs().add(25, 'day').format('YYYY-MM-DD'), null, 'borrowed', 0],
      [6, 1, dayjs().subtract(10, 'day').format('YYYY-MM-DD'), dayjs().add(20, 'day').format('YYYY-MM-DD'), null, 'borrowed', 1],
      [2, 2, dayjs().subtract(3, 'day').format('YYYY-MM-DD'), dayjs().add(27, 'day').format('YYYY-MM-DD'), null, 'borrowed', 0],
      [3, 4, dayjs().subtract(15, 'day').format('YYYY-MM-DD'), dayjs().add(15, 'day').format('YYYY-MM-DD'), null, 'borrowed', 0],
      [5, 4, dayjs().subtract(45, 'day').format('YYYY-MM-DD'), dayjs().subtract(15, 'day').format('YYYY-MM-DD'), null, 'borrowed', 0],
      [7, 6, dayjs().subtract(40, 'day').format('YYYY-MM-DD'), dayjs().subtract(10, 'day').format('YYYY-MM-DD'), null, 'borrowed', 0],
      [10, 4, dayjs().subtract(8, 'day').format('YYYY-MM-DD'), dayjs().add(22, 'day').format('YYYY-MM-DD'), null, 'borrowed', 0],
      [8, 5, dayjs().subtract(12, 'day').format('YYYY-MM-DD'), dayjs().add(18, 'day').format('YYYY-MM-DD'), null, 'borrowed', 0],
      [4, 3, dayjs().subtract(40, 'day').format('YYYY-MM-DD'), dayjs().subtract(10, 'day').format('YYYY-MM-DD'), dayjs().subtract(5, 'day').format('YYYY-MM-DD'), 'returned', 0],
    ];
    
    for (const borrow of borrows) {
      borrowStmt.run(borrow);
    }

    const reserveStmt = db.prepare(`INSERT OR IGNORE INTO reservations (book_id, reader_id, reserve_date, expire_date, status, queue_position) VALUES (?, ?, ?, ?, ?, ?)`);
    
    const reservations = [
      [6, 3, dayjs().subtract(1, 'day').format('YYYY-MM-DD'), dayjs().add(6, 'day').format('YYYY-MM-DD'), 'pending', 1],
      [6, 5, dayjs().format('YYYY-MM-DD'), dayjs().add(7, 'day').format('YYYY-MM-DD'), 'pending', 2],
    ];
    
    for (const reserve of reservations) {
      reserveStmt.run(reserve);
    }

    const activityStmt = db.prepare(`INSERT OR IGNORE INTO activities (title, description, activity_date, location, max_participants, current_participants, status, cover_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    
    const activities = [
      ['儿童读书会', '每周六下午举办的儿童读书会活动，适合6-12岁儿童参加，培养阅读兴趣。', dayjs().add(2, 'day').format('YYYY-MM-DD HH:mm:ss'), '图书馆一楼活动室', 30, 15, 'upcoming', 'https://picsum.photos/seed/act1/400/200'],
      ['作家分享会', '邀请著名作家分享创作经验，与读者面对面交流。', dayjs().add(7, 'day').format('YYYY-MM-DD HH:mm:ss'), '图书馆二楼报告厅', 100, 45, 'upcoming', 'https://picsum.photos/seed/act2/400/200'],
      ['读书月活动', '年度读书月系列活动，包括图书漂流、阅读挑战赛等精彩内容。', dayjs().add(14, 'day').format('YYYY-MM-DD HH:mm:ss'), '图书馆全馆', 500, 120, 'upcoming', 'https://picsum.photos/seed/act3/400/200'],
    ];
    
    for (const activity of activities) {
      activityStmt.run(activity);
    }

    const userStmt = db.prepare(`INSERT OR IGNORE INTO users (username, password, name, role) VALUES (?, ?, ?, ?)`);
    
    const users = [
      ['librarian', '123456', '李馆员', 'librarian'],
      ['volunteer', '123456', '王志愿者', 'volunteer'],
      ['director', '123456', '张馆长', 'director'],
    ];
    
    for (const user of users) {
      userStmt.run(user);
    }

  })();

  console.log('示例数据导入成功！');
}

if (require.main === module) {
  seedDatabase();
}
