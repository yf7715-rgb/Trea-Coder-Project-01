# 市政道路巡检系统

一个完整的市政道路巡检、病害上报和维修验收系统，面向巡检员、养护队、调度员和市政主管。

## 功能特性

### 第一版功能

- **道路路段台账**：道路基础信息管理，支持增删改查
- **巡检计划**：制定和执行巡检任务，支持开始/完成/取消操作
- **病害上报**：坑槽、井盖、裂缝等问题上报，支持风险等级评定
- **风险等级**：低/中/高/紧急四级风险等级体系
- **维修派单**：创建和分配维修工单，支持封路影响设置
- **封路影响**：无影响/半幅封闭/全幅封闭三级影响
- **完工验收**：验收通过/驳回，验收记录管理
- **历史追踪**：完整的状态变更时间线
- **统计摘要**：仪表盘展示关键指标和趋势

### 用户角色

| 角色 | 账号 | 密码 | 主要职责 |
|------|------|------|----------|
| 管理员 | admin | 123456 | 系统管理和数据维护 |
| 调度员 | dispatcher | 123456 | 创建巡检计划、派单、确认病害 |
| 巡检员 | inspector1~3 | 123456 | 执行巡检、上报病害、验收 |
| 养护队 | maintenance1~2 | 123456 | 接收工单、维修施工、上报进度 |

## 技术栈

- **框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **UI**: Ant Design 5.x
- **数据库**: SQLite
- **ORM**: Prisma
- **认证**: JWT (jose)
- **密码加密**: bcryptjs
- **日期处理**: dayjs

## 快速开始

### 环境要求

- Node.js >= 18.17.0
- npm 或 yarn

### 安装步骤

1. **克隆项目并进入目录**

```bash
cd "Trea-Coder-Project-01-6"
```

2. **安装依赖**

```bash
npm install
```

3. **配置环境变量**

```bash
cp .env.example .env
```

编辑 `.env` 文件（可选，默认配置可直接运行）

4. **初始化数据库**

```bash
npx prisma db push
```

5. **生成示例数据**

```bash
npm run db:seed
```

6. **启动开发服务器**

```bash
npm run dev
```

7. **访问系统**

打开浏览器访问 http://localhost:3000

## 项目结构

```
├── prisma/
│   ├── schema.prisma          # 数据模型定义
│   └── seed.ts                # 种子数据脚本
├── src/
│   ├── app/
│   │   ├── api/               # API 路由
│   │   │   ├── auth/          # 认证相关
│   │   │   ├── roads/         # 道路 API
│   │   │   ├── inspections/   # 巡检 API
│   │   │   ├── defects/       # 病害 API
│   │   │   ├── work-orders/   # 工单 API
│   │   │   ├── users/         # 用户 API
│   │   │   └── stats/         # 统计 API
│   │   ├── login/             # 登录页面
│   │   ├── dashboard/         # 仪表盘
│   │   ├── roads/             # 道路台账
│   │   ├── inspections/       # 巡检计划
│   │   ├── defects/           # 病害管理
│   │   ├── work-orders/       # 工单管理
│   │   ├── layout.tsx         # 根布局
│   │   ├── page.tsx           # 首页重定向
│   │   └── globals.css        # 全局样式
│   ├── components/
│   │   └── AppLayout.tsx      # 应用主布局
│   ├── constants/
│   │   └── index.ts           # 常量定义（标签、颜色等）
│   └── lib/
│       ├── auth.ts            # 认证工具
│       ├── prisma.ts          # Prisma 客户端
│       └── utils.ts           # 工具函数
├── .env.example               # 环境变量示例
├── .gitignore
├── next.config.js
├── package.json
├── tsconfig.json
└── README.md
```

## 业务流程

### 典型业务流程

1. **巡检员上报病害**
   - 执行巡检任务 → 发现问题 → 上报病害（选择类型、风险等级）

2. **调度员处理**
   - 确认病害 → 创建维修工单 → 分配养护队 → 设置封路影响

3. **养护队执行**
   - 接收工单 → 开始维修 → 上报进度 → 完成维修

4. **巡检员验收**
   - 检查维修质量 → 验收通过（或驳回）

5. **调度员关闭**
   - 验收通过 → 关闭病害 → 流程结束

### 状态流转

**病害状态**：
`已上报` → `已确认` → `已派单` → `维修中` → `待验收` → `已验收` → `已关闭`

**工单状态**：
`待分配` → `已分配` → `维修中` → `已完成` → `已验收/已驳回`

## API 接口

### 认证

- `POST /api/auth/login` - 用户登录
- `POST /api/auth/logout` - 退出登录
- `GET /api/auth/me` - 获取当前用户

### 道路

- `GET /api/roads` - 获取道路列表
- `POST /api/roads` - 创建道路
- `GET /api/roads/:id` - 获取道路详情
- `PUT /api/roads/:id` - 更新道路
- `DELETE /api/roads/:id` - 删除道路

### 巡检

- `GET /api/inspections` - 获取巡检列表
- `POST /api/inspections` - 创建巡检计划
- `GET /api/inspections/:id` - 获取巡检详情
- `PUT /api/inspections/:id` - 更新巡检（开始/完成/取消）

### 病害

- `GET /api/defects` - 获取病害列表
- `POST /api/defects` - 上报病害
- `GET /api/defects/:id` - 获取病害详情
- `PUT /api/defects/:id` - 更新病害状态

### 工单

- `GET /api/work-orders` - 获取工单列表
- `POST /api/work-orders` - 创建工单
- `GET /api/work-orders/:id` - 获取工单详情
- `PUT /api/work-orders/:id` - 更新工单状态/进度

### 统计

- `GET /api/stats` - 获取统计数据

### 用户

- `GET /api/users` - 获取用户列表
- `GET /api/users/options` - 获取用户选项

## 数据模型

主要实体：

- **User**: 用户（四种角色）
- **Road**: 道路基础信息
- **Inspection**: 巡检计划
- **Defect**: 病害记录
- **DefectHistory**: 病害历史变更
- **WorkOrder**: 维修工单
- **WorkProgress**: 工单进度
- **Acceptance**: 验收记录
- **AuditLog**: 审计日志

## 常用命令

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm run start

# 数据库同步
npm run db:push

# 生成种子数据
npm run db:seed

# 数据库可视化
npm run db:studio
```

## 注意事项

1. **首次运行**：必须先执行 `npm run db:push` 和 `npm run db:seed` 初始化数据库和数据
2. **生产环境**：请修改 `.env` 中的 `JWT_SECRET` 为随机安全字符串
3. **图片上传**：第一版暂不支持真实图片上传，字段已预留
4. **权限控制**：API 层面已有权限校验，前端按钮也根据状态动态显示

## License

MIT
