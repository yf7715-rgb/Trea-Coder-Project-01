# 独立书店活动预约、签到和会员运营系统

一个完整的独立书店活动管理系统，支持活动发布、会员报名、签到、反馈、购书关联和会员标签管理。

## 技术栈

### 后端
- **Node.js** - 运行环境
- **Express** - Web 框架
- **SQLite (better-sqlite3)** - 轻量级数据库，无需单独安装
- **CORS** - 跨域支持

### 前端
- **React 18** - UI 框架
- **Vite** - 构建工具
- **React Router v6** - 路由管理
- **Tailwind CSS** - 样式框架
- **Lucide React** - 图标库
- **Day.js** - 日期处理
- **Axios** - HTTP 客户端

## 项目结构

```
bookstore-event-system/
├── server/                    # 后端
│   ├── src/
│   │   ├── index.js          # 入口文件
│   │   ├── database.js       # 数据库初始化
│   │   ├── seed.js           # 模拟数据
│   │   └── routes/           # API 路由
│   │       ├── auth.js       # 认证
│   │       ├── members.js    # 会员
│   │       ├── tags.js       # 会员标签
│   │       ├── events.js     # 活动
│   │       ├── registrations.js  # 报名/签到
│   │       ├── feedback.js   # 反馈
│   │       ├── books.js      # 书籍
│   │       ├── purchases.js  # 购书
│   │       └── stats.js      # 统计
│   └── package.json
├── client/                    # 前端
│   ├── src/
│   │   ├── main.jsx          # 入口
│   │   ├── App.jsx           # 路由配置
│   │   ├── index.css         # 全局样式
│   │   ├── context/          # 状态管理
│   │   ├── lib/              # 工具函数
│   │   ├── components/       # 组件
│   │   └── pages/            # 页面
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
└── package.json               # Monorepo 配置
```

## 角色系统

| 角色 | 权限 |
|------|------|
| 店长 (manager) | 所有权限：活动管理、会员管理、标签管理、签到、书籍管理、购书记录、查看统计 |
| 活动策划 (planner) | 活动管理（发布/编辑/状态推进）、活动签到、查看活动详情 |
| 店员 (staff) | 会员管理、标签管理、签到、书籍管理、购书记录 |
| 会员 (member) | 浏览活动、报名活动、取消报名、查看我的活动、提交反馈 |

## 快速开始

### 1. 安装依赖

```bash
npm run install:all
```

### 2. 填充模拟数据

```bash
npm run seed
```

### 3. 启动开发服务器

```bash
npm run dev
```

- 前端地址: http://localhost:3000
- 后端地址: http://localhost:3001

### 4. 登录测试账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 店长 | admin | admin123 |
| 活动策划 | planner | planner123 |
| 店员 | staff | staff123 |
| 会员 | member1 | member123 |

## 功能模块

### 1. 活动管理
- 活动发布（草稿 → 已发布 → 进行中 → 已结束）
- 名额管理（容量 + 候补容量）
- 活动类型（读书会、讲座、写作工坊、签售会等）
- 关联书籍（推荐书籍、主题书籍）
- 状态推进

### 2. 报名系统
- 会员报名
- 候补机制（有人取消时自动转正）
- 签到管理
- 取消报名
- 改签（转给其他会员）

### 3. 会员管理
- 会员信息 CRUD
- 会员标签
- 会员等级（普通/银卡/金卡/钻石，基于积分）
- 积分系统（签到 +10 分，反馈 +5 分，购书 1 元=1 分）
- 会员活动记录

### 4. 反馈系统
- 活动评分（1-5 星）
- 文字反馈
- 积分奖励

### 5. 书籍管理
- 书籍信息管理
- 分类管理
- 库存管理

### 6. 购书记录
- 购书记录录入
- 自动计算积分奖励
- 会员积分累计

### 7. 工作台
- 关键数据统计
- 会员等级分布
- 活动状态分布
- 报名状态统计

## 数据模型

### users (用户表)
- id, username, password, name, role, created_at

### members (会员表)
- id, user_id, name, phone, email, level, points, status, created_at

### member_tags (会员标签表)
- id, name, color, description, created_at

### member_tag_relations (会员-标签关联)
- member_id, tag_id

### events (活动表)
- id, title, type, description, start_time, end_time, location, capacity, waitlist_capacity, status, created_by, created_at

### registrations (报名表)
- id, event_id, member_id, status, source, notes, registered_at, checked_in_at, cancelled_at, cancelled_reason

### feedback (反馈表)
- id, event_id, member_id, rating, content, created_at

### books (书籍表)
- id, title, author, isbn, publisher, publish_date, category, price, stock, description, cover_image, created_at, updated_at

### purchases (购书记录表)
- id, member_id, total_amount, purchase_date, notes, created_at

### purchase_items (购书明细表)
- id, purchase_id, book_id, quantity, unit_price, subtotal

### event_book_relations (活动-书籍关联)
- id, event_id, book_id, relation_type, created_at

## API 接口

### 认证
- POST /api/auth/login - 登录
- POST /api/auth/register - 注册

### 会员
- GET /api/members - 会员列表（支持筛选、分页）
- GET /api/members/:id - 会员详情
- POST /api/members - 创建会员
- PUT /api/members/:id - 更新会员
- DELETE /api/members/:id - 删除会员
- POST /api/members/:id/tags - 更新会员标签

### 标签
- GET /api/tags - 标签列表
- POST /api/tags - 创建标签
- PUT /api/tags/:id - 更新标签
- DELETE /api/tags/:id - 删除标签

### 活动
- GET /api/events - 活动列表（支持筛选、分页）
- GET /api/events/:id - 活动详情
- POST /api/events - 创建活动
- PUT /api/events/:id - 更新活动
- DELETE /api/events/:id - 删除活动
- POST /api/events/:id/status - 更新活动状态
- POST /api/events/:id/books - 更新关联书籍

### 报名
- GET /api/registrations - 报名列表
- POST /api/registrations - 报名活动
- POST /api/registrations/:id/checkin - 签到
- POST /api/registrations/:id/cancel - 取消
- POST /api/registrations/:id/transfer - 改签
- DELETE /api/registrations/:id - 删除

### 反馈
- GET /api/feedback - 反馈列表
- POST /api/feedback - 提交反馈
- DELETE /api/feedback/:id - 删除反馈

**提交反馈请求示例：**
```bash
POST /api/feedback
{
  "eventId": "uuid-event-1",
  "memberId": "uuid-member-1",
  "rating": 5,
  "comment": "非常精彩的活动！"
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "id": "uuid-feedback-1",
    "pointsAwarded": 5,
    "oldPoints": 2500,
    "newPoints": 2505,
    "message": "反馈提交成功，积分+5"
  }
}
```

### 书籍
- GET /api/books - 书籍列表
- POST /api/books - 创建书籍
- PUT /api/books/:id - 更新书籍
- DELETE /api/books/:id - 删除书籍

### 购书
- GET /api/purchases - 购书记录
- POST /api/purchases - 记录购书

**购书记录列表查询参数：**
- `memberId`: 按会员筛选
- `search`: 搜索会员名或书名
- `page`: 页码（默认 1）
- `limit`: 每页条数（默认 20）

**购书记录列表响应示例：**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid-purchase-1",
        "member_id": "uuid-member-1",
        "member_name": "陈明华",
        "member_code": "MBR001",
        "purchase_date": "2026-05-14T14:30:00.000Z",
        "total_amount": 226,
        "total_quantity": 3,
        "points_awarded": 265,
        "first_book_title": "活着",
        "books": [
          {
            "book_id": "uuid-book-1",
            "book_title": "活着",
            "author": "余华",
            "quantity": 1,
            "unit_price": 39,
            "subtotal": 39
          },
          {
            "book_id": "uuid-book-2",
            "book_title": "中国文学史",
            "author": "袁行霈",
            "quantity": 1,
            "unit_price": 158,
            "subtotal": 158
          },
          {
            "book_id": "uuid-book-3",
            "book_title": "平凡的世界",
            "author": "路遥",
            "quantity": 1,
            "unit_price": 68,
            "subtotal": 68
          }
        ]
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

**单本书购买请求示例：**
```bash
POST /api/purchases
{
  "memberId": "uuid-member-1",
  "bookId": "uuid-book-1",
  "quantity": 1,
  "price": 39
}
```

**多本书购买请求示例：**
```bash
POST /api/purchases
{
  "memberId": "uuid-member-1",
  "items": [
    { "bookId": "uuid-book-1", "quantity": 1 },
    { "bookId": "uuid-book-2", "quantity": 2, "price": 50 }
  ]
}
```

**购书响应示例：**
```json
{
  "success": true,
  "data": {
    "id": "uuid-purchase-1",
    "totalAmount": 139,
    "pointsAwarded": 139,
    "oldPoints": 2500,
    "newPoints": 2639,
    "message": "购书记录创建成功"
  }
}
```

### 报名
- GET /api/registrations - 报名列表
- POST /api/registrations - 报名活动
- POST /api/registrations/:id/checkin - 签到
- POST /api/registrations/:id/cancel - 取消
- POST /api/registrations/:id/transfer - 改签
- DELETE /api/registrations/:id - 删除

**报名列表查询参数：**
- `eventId`: 按活动筛选
- `memberId`: 按会员筛选
- `status`: 按报名状态筛选（registered, waitlisted, confirmed, checked_in, cancelled）
- `eventStatus`: 按活动状态筛选（upcoming, ongoing, ended, cancelled）

**改签请求示例：**
```bash
POST /api/registrations/:id/transfer
{
  "toMemberId": "uuid-target-member"
}
```

## 业务规则

### 活动状态机
- draft → published → ongoing → ended
- 任何状态都可以 → cancelled

### 报名状态
- registered (已报名)
- waitlisted (候补)
- confirmed (已确认)
- checked_in (已签到)
- cancelled (已取消)
- no_show (未出席)

### 候补转正
- 当有已报名用户取消时，按候补顺序自动转正
- 候补用户转为已报名状态

### 积分规则
- 签到：+10 积分
- 提交反馈：+5 积分
- 购书：每消费 1 元 = 1 积分

### 会员等级
- 普通会员：0 分
- 银卡会员：1000 分
- 金卡会员：5000 分
- 钻石会员：10000 分

## 开发说明

### 数据库
- 使用 SQLite，无需安装
- 数据库文件：`server/database.db`
- 每次运行 `npm run seed` 会重置数据库并填充模拟数据

### 前端代理
- Vite 配置了代理，`/api/*` 请求会转发到 `http://localhost:3001`

### 权限控制
- 前端通过 `useAuth()` Hook 检查角色权限
- 菜单和按钮根据角色动态显示
- 路由层也有权限校验

### 错误处理
- 统一的 API 错误拦截
- 页面级错误提示（Alert 组件）
- 空状态展示（EmptyState 组件）
- 加载状态（Spinner、PageLoading 组件）

## 生产构建

```bash
npm run build
npm run start
```

## License

MIT
