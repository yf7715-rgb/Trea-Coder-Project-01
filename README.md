# 社区图书馆管理系统

一个功能完整的社区图书馆借阅、预约、逾期处理和读者运营系统，面向馆员、读者、志愿者和馆长。

## 功能特性

### 📚 图书管理
- 图书台账管理（新增、编辑、查询）
- 图书分类管理
- 可借/已借数量统计
- 馆藏位置管理

### 👥 读者管理
- 读者信息管理
- 读者标签系统（支持自定义标签）
- 借阅数量限制
- 读者状态管理

### 📖 借阅管理
- 图书借阅登记
- 图书归还确认
- 借阅续借功能（最多2次）
- 借阅记录查询

### ⏰ 预约排队
- 图书预约功能
- 预约队列管理
- 预约状态跟踪

### ⚠️ 逾期处理
- 逾期图书自动检测
- 逾期提醒功能
- 逾期记录管理

### 📋 损坏赔付
- 图书损坏登记
- 赔付金额管理
- 赔付状态跟踪

### 🎉 活动推荐
- 活动创建与管理
- 活动报名功能
- 活动人数限制

### 🏷️ 读者标签
- 标签管理与统计
- 读者分群运营
- 标签搜索功能

## 技术栈

- **前端框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **数据库**: SQLite (better-sqlite3)
- **状态管理**: React Hooks
- **图标库**: Lucide React

## 快速开始

### 安装依赖

```bash
npm install
# 或
yarn install
# 或
pnpm install
```

### 初始化数据库

首次运行时，访问系统首页，点击"初始化系统"按钮，系统将自动创建数据库表并导入示例数据。

或者通过 API 手动初始化：

```bash
curl -X POST http://localhost:3000/api/init
```

### 启动开发服务器

```bash
npm run dev
# 或
yarn dev
# 或
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可访问系统。

## 项目结构

```
.
├── app/                    # Next.js App Router
│   ├── api/               # API 路由
│   │   ├── books/        # 图书相关 API
│   │   ├── readers/      # 读者相关 API
│   │   ├── borrow/       # 借阅相关 API
│   │   ├── reservations/ # 预约相关 API
│   │   ├── overdue/      # 逾期相关 API
│   │   ├── damage/       # 损坏赔付相关 API
│   │   ├── activities/   # 活动相关 API
│   │   ├── stats/        # 统计相关 API
│   │   └── init/         # 数据库初始化 API
│   ├── books/            # 图书管理页面
│   ├── readers/          # 读者管理页面
│   ├── borrow/           # 借阅管理页面
│   ├── overdue/          # 逾期处理页面
│   ├── activities/       # 活动推荐页面
│   ├── tags/             # 读者标签页面
│   ├── globals.css       # 全局样式
│   ├── layout.tsx        # 根布局
│   └── page.tsx          # 首页（仪表盘）
├── components/           # 公共组件
│   ├── Navbar.tsx       # 导航栏
│   ├── Modal.tsx        # 模态框
│   ├── EmptyState.tsx   # 空状态组件
│   ├── ErrorState.tsx   # 错误状态组件
│   └── StatsCard.tsx    # 统计卡片组件
├── lib/                 # 工具库
│   ├── db.ts           # 数据库连接
│   ├── services.ts     # 业务逻辑服务
│   └── types.ts        # TypeScript 类型定义
├── scripts/             # 脚本文件
│   └── seed-db.ts      # 数据库种子数据
├── package.json         # 项目依赖
├── tsconfig.json        # TypeScript 配置
├── tailwind.config.ts   # Tailwind CSS 配置
├── next.config.js       # Next.js 配置
└── README.md           # 项目说明文档
```

## 数据库设计

系统包含以下核心数据表：

- `books` - 图书表
- `readers` - 读者表
- `reader_tags` - 读者标签表
- `borrow_records` - 借阅记录表
- `reservations` - 预约记录表
- `damage_records` - 损坏记录表
- `activities` - 活动表
- `activity_participants` - 活动参与者表
- `users` - 系统用户表

## 业务流程

### 借阅流程
1. 读者选择图书 → 检查可借数量 → 检查读者借阅限制 → 创建借阅记录 → 更新图书可借数量 → 更新读者已借数量

### 归还流程
1. 检查借阅记录 → 更新归还状态 → 更新图书可借数量 → 更新读者已借数量 → 如有损坏记录损坏信息 → 通知下一位预约者

### 预约流程
1. 检查图书可借状态 → 检查读者是否已预约 → 创建预约记录 → 加入队列

## API 接口

### 图书相关
- `GET /api/books` - 获取图书列表
- `GET /api/books/:id` - 获取图书详情
- `POST /api/books` - 创建图书
- `PUT /api/books/:id` - 更新图书

### 读者相关
- `GET /api/readers` - 获取读者列表
- `GET /api/readers/:id` - 获取读者详情
- `POST /api/readers` - 创建读者
- `POST /api/readers/:id` - 添加/移除标签

### 借阅相关
- `GET /api/borrow` - 获取借阅记录
- `POST /api/borrow` - 创建借阅
- `POST /api/borrow/:id/return` - 归还图书
- `POST /api/borrow/:id/renew` - 续借图书

### 其他接口
- `GET /api/reservations` - 获取预约记录
- `POST /api/reservations` - 创建预约
- `GET /api/overdue` - 获取逾期记录
- `GET /api/damage` - 获取损坏记录
- `GET /api/activities` - 获取活动列表
- `GET /api/stats` - 获取统计数据
- `POST /api/init` - 初始化数据库

## 开发说明

### 新增功能
1. 在 `lib/types.ts` 中定义相关类型
2. 在 `lib/services.ts` 中实现业务逻辑
3. 在 `app/api/` 中创建对应的 API 路由
4. 在 `components/` 中创建可复用组件
5. 在 `app/` 中创建页面

### 数据模型修改
修改数据库表结构时，需要更新：
1. `lib/db.ts` 中的建表 SQL
2. `lib/types.ts` 中的类型定义
3. `lib/services.ts` 中的相关方法

## 注意事项

1. 数据库文件默认保存在项目根目录 `library.db`
2. 首次运行需要初始化数据库
3. 示例数据包含 10 本图书、5 位读者、若干借阅记录
4. 系统默认借阅期限 30 天，最多可续借 2 次

## 浏览器支持

- Chrome (推荐)
- Firefox
- Safari
- Edge

## License

MIT
