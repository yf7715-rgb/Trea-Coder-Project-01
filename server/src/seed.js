const db = require('./database');
const { v4: uuidv4 } = require('uuid');

const now = () => new Date().toISOString();

const seed = () => {
  console.log('开始填充模拟数据...');

  db.exec('BEGIN TRANSACTION');

  try {
    db.prepare('DELETE FROM event_book_relations').run();
    db.prepare('DELETE FROM purchase_items').run();
    db.prepare('DELETE FROM purchases').run();
    db.prepare('DELETE FROM books').run();
    db.prepare('DELETE FROM feedback').run();
    db.prepare('DELETE FROM registrations').run();
    db.prepare('DELETE FROM events').run();
    db.prepare('DELETE FROM member_tag_relations').run();
    db.prepare('DELETE FROM member_tags').run();
    db.prepare('DELETE FROM members').run();
    db.prepare('DELETE FROM users').run();

    const managerId = uuidv4();
    const plannerId = uuidv4();
    const staffId = uuidv4();
    const member1UserId = uuidv4();

    const users = [
      { id: managerId, username: 'admin', password: 'admin123', name: '张店长', role: 'manager', phone: '13800000001', email: 'manager@bookstore.com' },
      { id: plannerId, username: 'planner', password: 'planner123', name: '李策划', role: 'planner', phone: '13800000002', email: 'planner@bookstore.com' },
      { id: staffId, username: 'staff', password: 'staff123', name: '王店员', role: 'staff', phone: '13800000003', email: 'staff@bookstore.com' },
      { id: member1UserId, username: 'member1', password: 'member123', name: '陈会员', role: 'member', phone: '13900000001', email: 'member1@test.com' },
    ];

    const userStmt = db.prepare(`
      INSERT INTO users (id, username, password, name, role, phone, email, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    users.forEach(u => userStmt.run(u.id, u.username, u.password, u.name, u.role, u.phone, u.email, now(), now()));

    const tagLiteratureId = uuidv4();
    const tagHistoryId = uuidv4();
    const tagParentId = uuidv4();
    const tagFrequentId = uuidv4();
    const tagVIPId = uuidv4();

    const memberTags = [
      { id: tagLiteratureId, name: '文学爱好者', color: '#3B82F6', description: '热爱文学阅读' },
      { id: tagHistoryId, name: '历史迷', color: '#10B981', description: '关注历史类书籍' },
      { id: tagParentId, name: '亲子阅读', color: '#F59E0B', description: '带孩子参加活动' },
      { id: tagFrequentId, name: '常客', color: '#8B5CF6', description: '经常参加活动' },
      { id: tagVIPId, name: 'VIP', color: '#EF4444', description: '高价值会员' },
    ];

    const tagStmt = db.prepare(`
      INSERT INTO member_tags (id, name, color, description, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    memberTags.forEach(t => tagStmt.run(t.id, t.name, t.color, t.description, now()));

    const member1Id = uuidv4();
    const member2Id = uuidv4();
    const member3Id = uuidv4();
    const member4Id = uuidv4();
    const member5Id = uuidv4();
    const member6Id = uuidv4();
    const member7Id = uuidv4();

    const members = [
      { id: member1Id, user_id: member1UserId, member_code: 'MBR001', name: '陈明华', phone: '13900000001', email: 'member1@test.com', join_date: '2025-01-15', level: '银卡会员', points: 2500, status: 'active' },
      { id: member2Id, user_id: null, member_code: 'MBR002', name: '李思琪', phone: '13900000002', email: 'siqi@test.com', join_date: '2025-02-20', level: '金卡会员', points: 5800, status: 'active' },
      { id: member3Id, user_id: null, member_code: 'MBR003', name: '王建国', phone: '13900000003', email: 'jgwang@test.com', join_date: '2025-03-10', level: '普通会员', points: 300, status: 'active' },
      { id: member4Id, user_id: null, member_code: 'MBR004', name: '赵晓燕', phone: '13900000004', email: 'xiaoyan@test.com', join_date: '2025-03-25', level: '普通会员', points: 150, status: 'active' },
      { id: member5Id, user_id: null, member_code: 'MBR005', name: '孙伟', phone: '13900000005', email: 'sunwei@test.com', join_date: '2025-04-01', level: '钻石会员', points: 12000, status: 'active' },
      { id: member6Id, user_id: null, member_code: 'MBR006', name: '周婷婷', phone: '13900000006', email: 'ttzhou@test.com', join_date: '2025-04-15', level: '普通会员', points: 50, status: 'active' },
      { id: member7Id, user_id: null, member_code: 'MBR007', name: '吴志强', phone: '13900000007', email: 'wuzq@test.com', join_date: '2025-05-01', level: '银卡会员', points: 1800, status: 'active' },
    ];

    const memberStmt = db.prepare(`
      INSERT INTO members (id, user_id, member_code, name, phone, email, join_date, level, points, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    members.forEach(m => memberStmt.run(m.id, m.user_id, m.member_code, m.name, m.phone, m.email, m.join_date, m.level, m.points, m.status, now(), now()));

    const tagRelStmt = db.prepare(`
      INSERT INTO member_tag_relations (id, member_id, tag_id, created_at)
      VALUES (?, ?, ?, ?)
    `);
    tagRelStmt.run(uuidv4(), member1Id, tagLiteratureId, now());
    tagRelStmt.run(uuidv4(), member1Id, tagFrequentId, now());
    tagRelStmt.run(uuidv4(), member2Id, tagLiteratureId, now());
    tagRelStmt.run(uuidv4(), member2Id, tagHistoryId, now());
    tagRelStmt.run(uuidv4(), member2Id, tagVIPId, now());
    tagRelStmt.run(uuidv4(), member3Id, tagHistoryId, now());
    tagRelStmt.run(uuidv4(), member4Id, tagParentId, now());
    tagRelStmt.run(uuidv4(), member5Id, tagLiteratureId, now());
    tagRelStmt.run(uuidv4(), member5Id, tagFrequentId, now());
    tagRelStmt.run(uuidv4(), member5Id, tagVIPId, now());
    tagRelStmt.run(uuidv4(), member7Id, tagParentId, now());

    const event1Id = uuidv4();
    const event2Id = uuidv4();
    const event3Id = uuidv4();
    const event4Id = uuidv4();
    const event5Id = uuidv4();
    const event6Id = uuidv4();

    const events = [
      {
        id: event1Id,
        title: '《活着》读书会 - 余华作品深度分享',
        description: '一起探讨余华代表作《活着》中的生命意义',
        type: '读书会',
        status: 'published',
        start_time: '2026-05-20T19:00:00',
        end_time: '2026-05-20T21:00:00',
        location: '二楼阅读区',
        capacity: 20,
        waitlist_capacity: 5,
        description_full: '本次读书会将深入探讨余华先生的代表作《活着》，通过分享和讨论，理解作品中的生命哲学。嘉宾：文学评论家 张明教授',
        organizer_name: '李策划',
        tags: '["文学","经典"]',
        is_book_related: 1,
        created_by: plannerId,
      },
      {
        id: event2Id,
        title: '儿童绘本故事会',
        description: '适合4-8岁儿童的亲子阅读活动',
        type: '亲子活动',
        status: 'published',
        start_time: '2026-05-17T15:00:00',
        end_time: '2026-05-17T16:30:00',
        location: '一楼儿童区',
        capacity: 15,
        waitlist_capacity: 5,
        description_full: '专业绘本老师带领孩子们阅读经典绘本，培养阅读兴趣。请家长陪同参加。',
        organizer_name: '李策划',
        tags: '["儿童","亲子"]',
        is_book_related: 1,
        created_by: plannerId,
      },
      {
        id: event3Id,
        title: '写作工坊：如何写出好故事',
        description: '专业作家分享写作技巧',
        type: '写作工坊',
        status: 'draft',
        start_time: '2026-06-01T14:00:00',
        end_time: '2026-06-01T17:00:00',
        location: '三楼多功能厅',
        capacity: 12,
        waitlist_capacity: 3,
        description_full: '知名作家将分享从构思到完稿的完整写作经验，适合想尝试写作的朋友。',
        organizer_name: '李策划',
        tags: '["写作","创作"]',
        is_book_related: 1,
        created_by: plannerId,
      },
      {
        id: event4Id,
        title: '历史讲座：中国古代文学史',
        description: '穿越千年文学发展历程',
        type: '讲座',
        status: 'published',
        start_time: '2026-05-25T19:30:00',
        end_time: '2026-05-25T21:00:00',
        location: '二楼阅读区',
        capacity: 30,
        waitlist_capacity: 10,
        description_full: '历史系教授带领我们探索中国古代文学的发展脉络。',
        organizer_name: '王店员',
        tags: '["历史","讲座"]',
        is_book_related: 1,
        created_by: staffId,
      },
      {
        id: event5Id,
        title: '新书签售会：《时光印记》',
        description: '作者现场签售',
        type: '签售会',
        status: 'ongoing',
        start_time: '2026-05-14T14:00:00',
        end_time: '2026-05-14T16:00:00',
        location: '一楼大厅',
        capacity: 50,
        waitlist_capacity: 0,
        description_full: '青年作家李晓新书《时光印记》首发签售会，现场与读者交流创作心得。',
        organizer_name: '李策划',
        tags: '["新书","签售"]',
        is_book_related: 1,
        created_by: plannerId,
      },
      {
        id: event6Id,
        title: '电影与文学：改编作品对比',
        description: '探讨文学与电影的关系',
        type: '讨论会',
        status: 'ended',
        start_time: '2026-05-01T19:00:00',
        end_time: '2026-05-01T21:00:00',
        location: '二楼阅读区',
        capacity: 25,
        waitlist_capacity: 5,
        description_full: '选取经典文学作品与其电影改编作品的对比讨论。',
        organizer_name: '李策划',
        tags: '["电影","文学"]',
        is_book_related: 1,
        created_by: plannerId,
      },
    ];

    const eventStmt = db.prepare(`
      INSERT INTO events (id, title, description, type, status, start_time, end_time, location, capacity, waitlist_capacity, description_full, organizer_name, tags, is_book_related, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    events.forEach(e => eventStmt.run(
      e.id, e.title, e.description, e.type, e.status, e.start_time, e.end_time, 
      e.location, e.capacity, e.waitlist_capacity, e.description_full, e.organizer_name, 
      e.tags, e.is_book_related, e.created_by, now(), now()
    ));

    const regStmt = db.prepare(`
      INSERT INTO registrations (id, event_id, member_id, status, source, registered_at, checked_in_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    regStmt.run(uuidv4(), event1Id, member1Id, 'registered', 'online', now(), null);
    regStmt.run(uuidv4(), event1Id, member2Id, 'registered', 'online', now(), null);
    regStmt.run(uuidv4(), event1Id, member5Id, 'confirmed', 'online', now(), null);
    regStmt.run(uuidv4(), event2Id, member4Id, 'registered', 'online', now(), null);
    regStmt.run(uuidv4(), event2Id, member7Id, 'waitlisted', 'online', now(), null);
    regStmt.run(uuidv4(), event4Id, member3Id, 'registered', 'online', now(), null);
    regStmt.run(uuidv4(), event5Id, member1Id, 'checked_in', 'online', now(), '2026-05-14T14:05:00');
    regStmt.run(uuidv4(), event5Id, member2Id, 'checked_in', 'online', now(), '2026-05-14T14:10:00');
    regStmt.run(uuidv4(), event5Id, member5Id, 'checked_in', 'online', now(), '2026-05-14T14:15:00');
    regStmt.run(uuidv4(), event5Id, member6Id, 'registered', 'online', now(), null);
    regStmt.run(uuidv4(), event6Id, member1Id, 'checked_in', 'online', now(), '2026-05-01T19:00:00');
    regStmt.run(uuidv4(), event6Id, member2Id, 'checked_in', 'online', now(), '2026-05-01T19:05:00');

    const fbStmt = db.prepare(`
      INSERT INTO feedback (id, event_id, member_id, rating, content, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    fbStmt.run(uuidv4(), event6Id, member1Id, 5, '非常精彩的讨论，学到了很多！', now());
    fbStmt.run(uuidv4(), event6Id, member2Id, 4, '希望下次能有更多电影片段播放。', now());

    const book1Id = uuidv4();
    const book2Id = uuidv4();
    const book3Id = uuidv4();
    const book4Id = uuidv4();
    const book5Id = uuidv4();
    const book6Id = uuidv4();

    const books = [
      { id: book1Id, title: '活着', author: '余华', isbn: '9787506365437', publisher: '作家出版社', category: '文学', price: 39.00, stock: 25 },
      { id: book2Id, title: '时光印记', author: '李晓', isbn: '9787506388888', publisher: '新星出版社', category: '文学', price: 45.00, stock: 50 },
      { id: book3Id, title: '中国文学史', author: '袁行霈', isbn: '9787040309881', publisher: '高等教育出版社', category: '历史', price: 158.00, stock: 15 },
      { id: book4Id, title: '小王子', author: '圣埃克苏佩里', isbn: '9787544732369', publisher: '译林出版社', category: '儿童', price: 29.80, stock: 40 },
      { id: book5Id, title: '写作这回事', author: '斯蒂芬·金', isbn: '9787020078982', publisher: '人民文学出版社', category: '艺术', price: 38.00, stock: 20 },
      { id: book6Id, title: '平凡的世界', author: '路遥', isbn: '9787530210007', publisher: '北京十月文艺出版社', category: '文学', price: 68.00, stock: 30 },
    ];

    const bookStmt = db.prepare(`
      INSERT INTO books (id, title, author, isbn, publisher, category, price, stock, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    books.forEach(b => bookStmt.run(b.id, b.title, b.author, b.isbn, b.publisher, b.category, b.price, b.stock, now(), now()));

    const ebRelStmt = db.prepare(`
      INSERT INTO event_book_relations (id, event_id, book_id, relation_type, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    ebRelStmt.run(uuidv4(), event1Id, book1Id, 'theme', now());
    ebRelStmt.run(uuidv4(), event5Id, book2Id, 'recommended', now());
    ebRelStmt.run(uuidv4(), event4Id, book3Id, 'theme', now());
    ebRelStmt.run(uuidv4(), event2Id, book4Id, 'recommended', now());
    ebRelStmt.run(uuidv4(), event3Id, book5Id, 'recommended', now());

    const purchase1Id = uuidv4();
    const purchase2Id = uuidv4();
    const purchase3Id = uuidv4();
    const purchase4Id = uuidv4();

    const purchaseStmt = db.prepare(`
      INSERT INTO purchases (id, member_id, total_amount, purchase_date, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    purchaseStmt.run(purchase1Id, member1Id, 39.00, '2026-05-10T10:30:00', '活动后购书', now());
    purchaseStmt.run(purchase2Id, member2Id, 45.00, '2026-05-14T14:30:00', '签售会购书', now());
    purchaseStmt.run(purchase3Id, member5Id, 226.00, '2026-05-08T16:00:00', '多本购买', now());
    purchaseStmt.run(purchase4Id, member7Id, 29.80, '2026-05-05T11:00:00', '亲子阅读活动购买', now());

    const piStmt = db.prepare(`
      INSERT INTO purchase_items (id, purchase_id, book_id, quantity, unit_price, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    piStmt.run(uuidv4(), purchase1Id, book1Id, 1, 39.00, 39.00);
    piStmt.run(uuidv4(), purchase2Id, book2Id, 1, 45.00, 45.00);
    piStmt.run(uuidv4(), purchase3Id, book1Id, 1, 39.00, 39.00);
    piStmt.run(uuidv4(), purchase3Id, book3Id, 1, 158.00, 158.00);
    piStmt.run(uuidv4(), purchase3Id, book6Id, 1, 68.00, 68.00);
    piStmt.run(uuidv4(), purchase4Id, book4Id, 1, 29.80, 29.80);

    db.exec('COMMIT');
    console.log('\u2713 模拟数据填充完成！');
    console.log('\n测试账号：');
    console.log('  店长:  admin / admin123');
    console.log('  策划:  planner / planner123');
    console.log('  店员:  staff / staff123');
    console.log('  会员:  member1 / member123');
    console.log('\n会员卡号：');
    console.log('  MBR001 - 陈明华 (会员登录账号)');
    console.log('  MBR002 - 李思琪 (金卡会员)');
    console.log('  MBR003 - 王建国 (普通会员)');
    console.log('  MBR004 - 赵晓燕 (普通会员)');
    console.log('  MBR005 - 孙伟 (钻石会员)');
    console.log('  MBR006 - 周婷婷 (普通会员)');
    console.log('  MBR007 - 吴志强 (银卡会员)');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('填充数据失败:', err);
    throw err;
  }
};

seed();
