# 健身房会员管理系统

专业的健身房会员课程预约、私教跟进和续费提醒系统，面向前台、私教、会员和门店经理。

## 功能特性

### 会员管理
- 会员档案管理（新增、编辑、删除）
- 会员卡类型管理（次卡、月卡、季卡、年卡）
- 剩余课时追踪
- 紧急联系人信息

### 课程排期
- 课程类型管理（团课、私教）
- 课程排期管理
- 教练排班
- 课程容量设置

### 预约签到
- 会员课程预约
- 签到管理
- 爽约记录和处理
- 预约状态追踪

### 私教跟进
- 私教训练记录
- 训练内容记录
- 下次训练计划
- 教练工作记录

### 体测指标
- 身高、体重、BMI记录
- 体脂率、肌肉量追踪
- 围度数据（腰围、臀围、胸围、臂围、腿围）
- 历史数据对比

### 续费提醒
- 即将到期会员提醒（7天、30天）
- 课时不足提醒（≤5节）
- 已过期会员管理

### 经营报表
- 会员增长趋势
- 预约数量统计
- 签到率分析
- 月度/周度数据图表
- 会员状态分布

## 技术栈

- **框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **ORM**: Prisma
- **数据库**: SQLite (可切换为 PostgreSQL/MySQL)
- **图标**: Lucide React
- **图表**: Recharts
- **日期处理**: date-fns

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化数据库

```bash
npx prisma migrate dev --name init
```

### 3. 生成 Prisma Client

```bash
npx prisma generate
```

### 4. 导入示例数据（可选）

```bash
npx ts-node src/lib/seed.ts
```

### 5. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000 查看应用。

## 项目结构

```
├── src/
│   ├── app/
│   │   ├── api/             # API 路由
│   │   │   ├── members/     # 会员相关 API
│   │   │   ├── schedules/   # 排期相关 API
│   │   │   ├── bookings/    # 预约相关 API
│   │   │   ├── courses/     # 课程相关 API
│   │   │   ├── trainers/    # 教练相关 API
│   │   │   ├── training/    # 训练记录 API
│   │   │   └── measurements/ # 体测数据 API
│   │   ├── members/         # 会员管理页面
│   │   ├── schedule/        # 课程排期页面
│   │   ├── bookings/        # 预约管理页面
│   │   ├── training/        # 私教训练页面
│   │   ├── measurements/    # 体测指标页面
│   │   ├── renewals/        # 续费提醒页面
│   │   ├── reports/         # 经营报表页面
│   │   ├── globals.css      # 全局样式
│   │   ├── layout.tsx       # 根布局
│   │   └── page.tsx         # 首页
│   ├── components/          # 组件
│   │   ├── Sidebar.tsx      # 侧边栏导航
│   │   ├── Header.tsx       # 顶部导航
│   │   ├── DataTable.tsx    # 数据表格组件
│   │   ├── Modal.tsx        # 弹窗组件
│   │   ├── StatsCard.tsx    # 统计卡片组件
│   │   └── Badge.tsx        # 状态标签组件
│   └── lib/                 # 工具函数
│       ├── prisma.ts        # Prisma 客户端
│       ├── utils.ts         # 通用工具函数
│       └── seed.ts          # 种子数据脚本
├── prisma/
│   ├── schema.prisma        # 数据库模型
│   └── dev.db               # SQLite 数据库文件
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

## 数据库模型

- **Member**: 会员信息
- **Trainer**: 教练信息
- **Course**: 课程类型
- **Schedule**: 课程排期
- **Booking**: 预约记录
- **TrainingRecord**: 私教训练记录
- **BodyMeasurement**: 体测数据
- **Payment**: 缴费记录

## 构建部署

```bash
# 构建生产版本
npm run build

# 启动生产服务器
npm start
```

## 切换数据库

如需使用 PostgreSQL 或 MySQL，修改 `prisma/schema.prisma` 中的 datasource 配置：

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

然后更新 `.env` 文件中的数据库连接字符串。

## 开发说明

- 使用 App Router 进行页面路由
- Server Components 用于数据获取
- Client Components 用于交互逻辑
- API Routes 提供 RESTful 接口
- Prisma ORM 处理数据库操作

## 许可证

MIT
