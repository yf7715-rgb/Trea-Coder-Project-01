# 机场遗失行李协同系统

Baggage Tracking System - 机场遗失行李登记、查找和赔付协同系统

## 功能特性

### 核心业务模块

1. **遗失登记** - 旅客服务台录入遗失行李信息
   - 旅客信息（姓名、电话、邮箱）
   - 航班信息（航班号、日期、航线）
   - 行李特征（颜色、材质、尺寸、品牌、特征描述）
   - 物品清单和预估价值

2. **查找任务** - 行李查询员创建和管理查找任务
   - 任务分配和优先级管理
   - 任务状态跟踪（待处理、进行中、已完成）
   - 关联登记记录

3. **候选匹配** - 系统自动匹配找到的行李
   - 匹配度评分显示
   - 确认/拒绝匹配
   - 匹配状态跟踪

4. **赔付管理** - 理赔专员处理赔付申请
   - 赔付申请创建
   - 审批流程（待审批、已批准、已拒绝、已支付）
   - 支付信息管理

### 用户角色

- **旅客服务台**：登记遗失行李、通知旅客
- **行李查询员**：创建查找任务、匹配行李
- **航空公司客服**：跟进任务、协调各方
- **理赔专员**：处理赔付申请、审批支付

## 技术栈

- **后端**：Node.js + Express
- **前端**：原生 HTML/CSS/JavaScript（SPA）
- **数据存储**：JSON 文件（便于演示）
- **依赖**：express, cors, uuid

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
npm start
```

服务运行于：http://localhost:3001

### 访问系统

打开浏览器访问 http://localhost:3001 即可使用系统。

## 项目结构

```
.
├── server.js              # Express 服务器和 API
├── package.json           # 项目配置
├── data.json              # 数据存储（运行后自动生成）
├── README.md              # 项目文档
└── public/
    ├── index.html         # 入口 HTML
    ├── styles.css         # 样式文件
    └── app.js             # 前端应用逻辑
```

## API 接口

### 统计数据
- `GET /api/stats` - 获取仪表板统计数据

### 遗失登记
- `GET /api/registrations` - 获取登记列表（支持筛选）
- `GET /api/registrations/:id` - 获取登记详情
- `POST /api/registrations` - 创建登记
- `PUT /api/registrations/:id` - 更新登记
- `PUT /api/registrations/:id/status` - 更新状态

### 查找任务
- `GET /api/tasks` - 获取任务列表
- `GET /api/tasks/:id` - 获取任务详情
- `POST /api/tasks` - 创建任务
- `PUT /api/tasks/:id` - 更新任务
- `PUT /api/tasks/:id/status` - 更新任务状态

### 候选匹配
- `GET /api/matches` - 获取匹配列表
- `GET /api/matches/:id` - 获取匹配详情
- `PUT /api/matches/:id/status` - 确认/拒绝匹配

### 赔付管理
- `GET /api/claims` - 获取赔付列表
- `GET /api/claims/:id` - 获取赔付详情
- `POST /api/claims` - 创建赔付申请
- `PUT /api/claims/:id` - 更新赔付申请

### 通知
- `GET /api/notifications` - 获取通知记录
- `POST /api/notifications` - 发送通知

## 状态流转

### 遗失登记状态
```
待处理 → 查找中 → 匹配中 → 已找到 → 赔付中 → 已关闭
                                    ↓
                                 赔付中
```

### 任务状态
```
待处理 → 进行中 → 已完成
```

### 赔付状态
```
待审批 → 已批准 → 已支付
       ↓
    已拒绝
```

### 匹配状态
```
待确认 → 已确认
       ↓
    已拒绝
```

## 示例数据

系统首次运行时会自动创建示例数据：

- **3 条遗失登记**：张三（MU5101）、李四（CA1234）、王五（HU7890）
- **2 条查找任务**：查找黑色行李箱、安排行李配送
- **2 条匹配记录**：张三 95% 匹配、王五 88% 匹配
- **1 条赔付记录**：李四 3500 元赔付已批准

## 移动端适配

系统完全响应式设计，支持：
- 桌面端（>900px）：侧边栏固定显示
- 平板端（600-900px）：可折叠侧边栏
- 手机端（<600px）：单列布局，表格简化显示

## 开发说明

### 数据持久化

所有数据存储在 `data.json` 文件中，首次运行时自动创建。删除此文件可重置所有数据。

### 添加新功能

1. 后端 API：在 `server.js` 中添加路由
2. 前端页面：在 `app.js` 中添加 render 方法和路由
3. 样式：在 `styles.css` 中添加样式

## 浏览器兼容性

- Chrome (推荐)
- Firefox
- Safari
- Edge

## License

MIT
