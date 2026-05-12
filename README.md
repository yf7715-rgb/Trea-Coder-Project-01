# 基层门诊转诊分诊与接收管理系统

面向全科医生、专科接收护士和医务科管理员的转诊管理系统，实现患者转诊申请、病情摘要、紧急程度分级、专科接收排班、退回补充材料、接收确认和转诊状态追踪等功能。

## 功能特性

### 核心功能

1. **患者管理**
   - 患者信息录入和查询
   - 身份证号唯一性校验

2. **转诊管理**
   - 转诊申请创建和提交
   - 病情摘要（主诉、病史、体格检查、诊断）
   - 紧急程度分级（低/中/高/紧急）
   - 目标科室选择
   - 转诊单号自动生成

3. **状态流转**
   - 已提交 → 待审核 → 需补充材料/已接收/已拒绝
   - 已接收 → 已预约 → 诊疗中 → 已完成
   - 状态变更记录追踪
   - 退回补充材料

4. **排班管理**
   - 专科接收排班创建
   - 排班时间和容量设置
   - 预约患者列表
   - 排班状态管理

5. **权限控制**
   - 全科医生：创建转诊、查看自己的转诊
   - 专科护士：接收转诊、管理排班、处理转诊
   - 管理员：全局管理权限

### 技术栈

- **前端框架**: Next.js 14 (App Router)
- **UI 框架**: Tailwind CSS
- **图标库**: Lucide React
- **后端**: Next.js API Routes
- **数据库**: SQLite + Prisma ORM
- **认证**: NextAuth.js
- **表单验证**: Zod
- **日期处理**: date-fns
- **语言**: TypeScript

### UI 状态

- ✅ 加载状态
- ✅ 空状态
- ✅ 错误状态
- ✅ 表单验证错误

## 快速开始

### 环境要求

- Node.js >= 18.17.0
- npm >= 9.0.0

### 安装依赖

```bash
npm install
```

### 数据库配置

1. 创建数据库并生成 Prisma Client：

```bash
npx prisma generate
```

2. 运行数据库迁移：

```bash
npx prisma migrate dev --name init
```

3. 导入示例数据（种子数据）：

```bash
npx prisma db seed
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 测试账号

系统预设以下测试账号：

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 全科医生 | gp@hospital.com | 123456 |
| 专科护士（心内科） | nurse@hospital.com | 123456 |
| 专科护士（骨科） | nurse2@hospital.com | 123456 |
| 医务科管理员 | admin@hospital.com | 123456 |

## 项目结构

```
src/
├── app/                      # Next.js App Router
│   ├── api/                  # API Routes
│   │   ├── auth/[...nextauth]/  # 认证接口
│   │   ├── departments/          # 科室接口
│   │   ├── patients/             # 患者接口
│   │   ├── referrals/            # 转诊接口
│   │   ├── schedules/            # 排班接口
│   │   └── stats/                # 统计接口
│   ├── login/                # 登录页面
│   ├── referrals/            # 转诊管理页面
│   │   ├── new/              # 新建转诊页面
│   │   └── [id]/             # 转诊详情页面
│   ├── schedules/            # 排班管理页面
│   ├── globals.css           # 全局样式
│   ├── layout.tsx            # 根布局
│   ├── page.tsx              # 首页（工作台）
│   └── providers.tsx         # NextAuth 提供者
├── components/               # UI 组件
│   ├── AppLayout.tsx         # 应用布局
│   ├── Badge.tsx             # 标签组件
│   ├── Button.tsx            # 按钮组件
│   ├── EmptyState.tsx        # 空状态组件
│   ├── Loading.tsx           # 加载状态组件
│   └── StatsCard.tsx         # 统计卡片组件
├── lib/                      # 工具库
│   ├── auth.ts               # 认证配置
│   ├── prisma.ts             # Prisma 客户端
│   ├── utils.ts              # 工具函数
│   └── validation.ts         # 表单验证
└── types/                    # 类型定义
    └── index.ts              # 类型和常量

prisma/
├── schema.prisma             # Prisma 数据模型
└── seed.ts                   # 种子数据脚本
```

## 数据模型

### 核心实体

- **User**: 用户（医生、护士、管理员）
- **Patient**: 患者
- **Department**: 科室
- **Schedule**: 排班
- **Referral**: 转诊记录
- **ReferralStatusLog**: 状态变更日志
- **Attachment**: 附件

### 状态流转图

```
DRAFT (草稿)
  ↓
SUBMITTED (已提交) ←────┐
  ↓                    │
PENDING_REVIEW (待审核) │
  ↓                    │
┌─┴─────────────────┐   │
↓                   ↓   │
ACCEPTED          NEEDS_MORE_INFO
  ↓                   ↑
SCHEDULED            │
  ↓                   │
IN_PROGRESS          │
  ↓                   │
COMPLETED             │
                      │
REJECTED              │
CANCELLED ────────────┘
```

## 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run start` | 启动生产服务器 |
| `npm run lint` | 代码检查 |
| `npm run prisma:generate` | 生成 Prisma Client |
| `npm run prisma:migrate` | 运行数据库迁移 |
| `npm run prisma:seed` | 导入种子数据 |
| `npm run prisma:studio` | 打开 Prisma Studio |

## API 文档

### 认证

- `POST /api/auth/[...nextauth]` - NextAuth 认证端点

### 科室

- `GET /api/departments` - 获取科室列表

### 患者

- `GET /api/patients?search=xxx` - 获取患者列表（支持搜索）
- `POST /api/patients` - 创建患者

### 转诊

- `GET /api/referrals?status=&urgency=&search=` - 获取转诊列表
- `POST /api/referrals` - 创建转诊申请
- `GET /api/referrals/[id]` - 获取转诊详情
- `POST /api/referrals/[id]/actions` - 执行转诊操作（接收/拒绝/退回/预约等）

### 排班

- `GET /api/schedules?departmentId=&date=` - 获取排班列表
- `POST /api/schedules` - 创建排班

### 统计

- `GET /api/stats` - 获取统计数据

## 角色权限说明

### 全科医生 (GENERAL_PRACTITIONER)

- ✅ 创建和查看自己的转诊申请
- ✅ 查看转诊状态和历史
- ✅ 取消待处理的转诊
- ❌ 接收或处理转诊
- ❌ 管理排班

### 专科护士 (SPECIALIST_NURSE)

- ✅ 查看和处理分配到本专科的转诊
- ✅ 接收/拒绝转诊
- ✅ 要求补充材料
- ✅ 安排预约
- ✅ 管理本专科排班
- ❌ 创建新的转诊申请（非本人提交的）
- ❌ 查看其他专科的转诊

### 医务科管理员 (ADMIN)

- ✅ 全部权限
- ✅ 查看所有转诊
- ✅ 管理所有科室的排班
- ✅ 全局统计

## 开发说明

### 环境变量

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

### 数据库管理

使用 Prisma Studio 可视化管理数据：

```bash
npm run prisma:studio
```

### 重置数据库

```bash
npx prisma migrate reset
```

## License

MIT
