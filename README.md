# 酒店客房管理系统

一个完整的酒店客房维修、保洁联动和停用房管理系统，支持多角色协作和业务闭环管理。

## 功能特性

### 核心业务闭环
- **房态管理** - 房间状态可视化展示，支持状态变更和历史记录
- **报修工单** - 前台/客房主管发起报修，支持紧急程度和分类
- **维修派单** - 店长/客房主管分配维修任务给工程人员
- **备件记录** - 维修完成时记录使用的备件，自动扣减库存
- **保洁复查** - 维修完成后客房主管确认清洁状况
- **停用/恢复房** - 因维修或其他原因临时停用房间
- **超时提醒** - 根据优先级设置的响应时间自动超时预警
- **处理评价** - 服务完成后进行多维度评价（及时性、质量、态度）

### 角色权限系统
| 角色 | 主要职责 | 可访问功能 |
|------|----------|------------|
| 店长 | 全局管理 | 全部功能 |
| 前台 | 接待、房态 | 房态管理、报修工单、服务评价 |
| 客房主管 | 保洁管理、派单 | 房态管理、报修工单、派单、服务评价 |
| 工程维修 | 执行维修 | 工单处理、维修记录 |

## 技术架构

### 后端
- **Node.js + Express** - RESTful API 服务
- **文件系统数据持久化** - JSON 文件模拟数据库
- **角色权限中间件** - ensureAuth + requireRoles

### 前端
- **原生 JavaScript** - 单页应用，无框架依赖
- **响应式设计** - 适配桌面端和移动端
- **组件化架构** - 模块化页面组件和工具函数

## 快速开始

### 安装依赖
```bash
npm install
```

### 初始化种子数据（首次运行）
```bash
npm run seed
```

### 启动服务
```bash
npm start
```

访问地址：http://localhost:3000

## 测试账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 店长 | manager | 123456 |
| 前台 | frontdesk | 123456 |
| 客房主管 | housekeeper | 123456 |
| 维修工 | engineer | 123456 |
| 维修工2 | engineer2 | 123456 |

## 数据模型

### 用户 (users)
- id, username, password, name, role, phone, status

### 房间 (rooms)
- id, roomNumber, floor, type, status, isOutOfService, outOfServiceReason, hasActiveTicket

### 工单 (tickets)
- id, ticketNumber, roomId, category, priority, title, description, status, assignedTo, dueTime, isOverdue

### 维修记录 (maintenance)
- id, ticketId, engineerId, diagnosis, solution, partsUsed, laborHours, status

### 备件 (spareParts)
- id, code, name, category, stock, minStock, maxStock, unitPrice, isLowStock

### 评价 (evaluations)
- id, ticketId, evaluatorId, engineerId, rating, timeliness, quality, attitude, comment

### 状态变更历史 (roomStatusHistory)
- 记录房间状态变更和停用房操作

## API 接口

### 认证
- POST /api/auth/login - 用户登录
- POST /api/auth/logout - 用户登出
- GET /api/auth/me - 获取当前用户

### 房间
- GET /api/rooms - 获取房间列表（支持筛选）
- GET /api/rooms/:id - 获取房间详情
- PUT /api/rooms/:id/status - 变更房间状态
- PUT /api/rooms/:id/out-of-service - 停用/恢复房间

### 工单
- GET /api/tickets - 获取工单列表
- POST /api/tickets - 创建工单
- PUT /api/tickets/:id/assign - 派单
- PUT /api/tickets/:id/start - 开始维修
- PUT /api/tickets/:id/complete - 完成维修
- PUT /api/tickets/:id/close - 关闭工单
- POST /api/tickets/:id/comments - 添加评论

### 维修记录
- GET /api/maintenance - 获取维修记录列表
- GET /api/maintenance/:id - 获取维修记录详情

### 备件
- GET /api/spare-parts - 获取备件列表
- POST /api/spare-parts - 新增备件
- PUT /api/spare-parts/:id/stock - 调整库存

### 评价
- GET /api/evaluations - 获取评价列表
- POST /api/evaluations - 创建评价

### 仪表盘
- GET /api/dashboard/stats - 获取统计数据
- GET /api/dashboard/overdue - 获取超期工单
- GET /api/dashboard/urgent - 获取紧急工单

## 业务流程

### 标准维修流程
1. **前台/客房主管** 发现问题，创建报修工单
2. **店长/客房主管** 查看待派单工单，分配给维修人员
3. **工程维修** 接收任务，开始维修（点击"开始维修"）
4. **工程维修** 维修完成，填写诊断、解决方案、使用备件
5. **客房主管/店长** 检查确认，进行服务评价
6. **客房主管/店长** 关闭工单

### 房间状态流转
```
干净房 → 住客房 → 脏房 → 待检查 → 干净房
                     ↓
                (如有维修需求)
                     ↓
              创建工单 → 维修 → 评价 → 关闭
```

### 停用房流程
1. 发现房间问题需要停用
2. 前台/店长操作"停用房间"，填写原因
3. 维修完成后"恢复房间"
4. 系统记录完整的停用历史

## 优先级与响应时间

| 优先级 | 响应时限 | 颜色标识 |
|--------|----------|----------|
| 紧急 | 2小时 | 红色 |
| 高 | 4小时 | 橙色 |
| 中 | 24小时 | 黄色 |
| 低 | 48小时 | 灰色 |

## 目录结构

```
.
├── server.js              # 后端服务
├── package.json           # 项目配置
├── data/
│   ├── database.js        # 数据库操作
│   ├── seed.js            # 种子数据
│   └── db.json            # 运行时数据（自动生成）
└── public/
    ├── index.html         # 入口页面
    ├── css/
    │   └── style.css      # 样式文件
    └── js/
        ├── app.js         # 应用入口
        ├── api.js         # API 客户端
        ├── router.js      # 路由系统
        ├── store.js       # 状态管理
        ├── utils.js       # 工具函数
        └── components/
            ├── common.js          # 通用布局组件
            ├── login.js           # 登录页
            ├── dashboard.js       # 仪表盘
            ├── rooms.js           # 房态管理
            ├── tickets.js         # 报修工单
            ├── maintenance.js     # 维修记录
            ├── spare-parts.js     # 备件管理
            └── evaluations.js     # 服务评价
```

## 注意事项

1. **数据存储**：当前版本使用 JSON 文件存储数据，适合演示和小型场景
2. **会话管理**：使用简单的内存会话，重启服务会清除登录状态
3. **多用户**：当前设计为单服务单用户，如需多用户并发需要扩展会话管理
4. **生产环境**：生产部署建议使用真正的数据库（MySQL/PostgreSQL/MongoDB）

## 后续扩展建议

- [ ] 引入真实数据库（MySQL/PostgreSQL）
- [ ] 添加 JWT 会话管理
- [ ] 实现 WebSocket 实时通知
- [ ] 添加图片上传功能
- [ ] 生成维修报告和统计报表
- [ ] 集成短信/邮件提醒
- [ ] 移动端原生应用
