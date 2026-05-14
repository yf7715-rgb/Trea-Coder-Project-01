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

## 功能验证

### 一、验收链路验证

验收操作会触发以下联动：

**验收通过流程**：
```
工单状态: 已完成 → 验收通过
病害状态: 待验收 → 已验收
创建: Acceptance 记录 (result=PASS)
写入: DefectHistory 变更日志
```

**验收驳回流程**：
```
工单状态: 已完成 → 验收驳回
病害状态: 待验收 → 验收驳回
创建: Acceptance 记录 (result=REJECT)
写入: DefectHistory 变更日志
```

**验证步骤**：

1. **准备测试数据**（如无数据先执行 `npm run db:seed`）

2. **使用管理员/巡检员账号登录**
   - 账号: `admin` 或 `inspector1`
   - 密码: `123456`

3. **创建完整测试链路**（如需要）：
   ```
   1. 上报病害（巡检员）
   2. 确认病害（调度员/管理员）
   3. 创建工单（调度员/管理员）
   4. 分配养护队（调度员/管理员）
   5. 开始维修（养护队账号）
   6. 完成维修（养护队账号）
   7. 验收通过/驳回（管理员/巡检员）← 关键验证点
   ```

4. **执行验收操作**：
   - 进入「工单管理」页面
   - 找到状态为「已完成」的工单（种子数据中有 WO2024010002 处于此状态）
   - 点击「验收通过」或「验收驳回」按钮
   - 填写验收意见（通过时可选，驳回时必填）
   - 确认提交

5. **验证联动效果**：
   - 查看「工单管理」：工单状态变为「验收通过」或「验收驳回」
   - 查看「病害管理」：关联病害状态同步变化
   - 打开病害详情抽屉 → 查看「处理历史」时间线
     - 应显示新记录："验收通过" 或 "验收驳回"
   - 打开工单详情抽屉 → 查看「验收记录」区域
     - 应显示验收人、结果、验收时间、验收意见

**验收链路修改的文件**：
- `src/app/work-orders/page.tsx` - 前端验收操作按钮、弹窗逻辑、页面间刷新
- `src/app/api/work-orders/[id]/route.ts` - 后端验收联动逻辑（创建Acceptance、更新工单/病害状态、写入历史）
- `src/app/api/work-orders/route.ts` - 工单列表API返回defectId字段，支持前端emitRefresh
- `src/hooks/useRefresh.ts` - 页面间刷新机制（CustomEvent + Storage事件）
- `src/app/defects/page.tsx` - 病害详情监听刷新事件、关联工单枚举显示修复
- `src/constants/index.ts` - 工单优先级标签和颜色常量

#### 2026-05-14 实际验证结果

使用 Prisma Client 直接模拟 API 行为，完整验证验收通过和验收驳回两条链路：

**测试数据**：
- 测试工单: WO2024010002 (状态: COMPLETED)
- 关联病害: DF2024010002 (状态: AWAITING_ACCEPTANCE)
- 验收人: admin (系统管理员)

**验收通过测试结果**：
```
✅ 工单状态: COMPLETED → ACCEPTED
✅ 病害状态: AWAITING_ACCEPTANCE → ACCEPTED
✅ Acceptance 记录已创建
   - result: PASS
   - remark: 验收通过，维修质量合格
✅ DefectHistory 新增一条记录
   - action: 验收通过
   - fromStatus: AWAITING_ACCEPTANCE
   - toStatus: ACCEPTED
✅ 关联工单状态同步显示 ACCEPTED
```

**验收驳回测试结果**（创建新测试工单 WOTEST001）：
```
✅ 工单状态: COMPLETED → REJECTED
✅ 病害状态: AWAITING_ACCEPTANCE → REJECTED
✅ Acceptance 记录已创建
   - result: REJECT
   - remark: 验收驳回，存在质量问题需要返工
✅ DefectHistory 新增验收驳回记录
   - action: 验收驳回
   - fromStatus: AWAITING_ACCEPTANCE
   - toStatus: REJECTED
```

**页面间刷新机制验证**：
- `emitRefresh('defect:${defectId}')` 触发刷新事件
- `useRefreshListener('defect:${viewingItem?.id}')` 监听刷新事件
- 跨页面/跨标签页同步更新病害详情抽屉

---

### 二、关键词筛选验证

**病害列表关键词筛选**：

- **搜索范围**：
  - 病害编号 (defectCode)
  - 位置描述 (locationDetail)
  - 问题描述 (description)
  - 道路信息 (roadCode、roadName、district)
  - 上报人姓名

- **验证步骤**：
  1. 进入「病害管理」页面
  2. 在搜索框输入关键词，如：
     - `"K1+200"` → 搜索位置包含此桩号的病害
     - `"人民大道"` → 搜索该道路上的所有病害
     - `"坑槽"` → 搜索描述中包含"坑槽"的病害
     - `"李巡检"` → 搜索该巡检员上报的病害
  3. 按回车或等待自动刷新
  4. 验证结果列表是否正确过滤

**工单列表关键词筛选**：

- **搜索范围**：
  - 工单号 (orderCode)
  - 维修描述 (description)
  - 关联病害信息 (defectCode、locationDetail、description)
  - 养护队名称

- **验证步骤**：
  1. 进入「工单管理」页面
  2. 在搜索框输入关键词，如：
     - `"WO2024010001"` → 按工单号精确搜索
     - `"养护一队"` → 搜索分配给该养护队的工单
     - `"坑槽"` → 搜索关联病害描述包含"坑槽"的工单
  3. 按回车或等待自动刷新
  4. 验证结果列表是否正确过滤

**关键词筛选修改的文件**：
- `src/app/api/defects/route.ts` - 病害列表关键词搜索逻辑
- `src/app/api/work-orders/route.ts` - 工单列表关键词搜索逻辑

---

## 注意事项

1. **首次运行**：必须先执行 `npm run db:push` 和 `npm run db:seed` 初始化数据库和数据
2. **生产环境**：请修改 `.env` 中的 `JWT_SECRET` 为随机安全字符串
3. **图片上传**：第一版暂不支持真实图片上传，字段已预留
4. **权限控制**：API 层面已有权限校验，前端按钮也根据状态动态显示
5. **验收操作**：验收驳回必须填写原因，验收通过意见可选
6. **状态流转**：验收后状态不可逆，请谨慎操作

## License

MIT
