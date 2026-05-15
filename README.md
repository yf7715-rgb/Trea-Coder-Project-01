# 施工现场安全巡查系统

一个面向安全员、施工班组、项目经理和监理的施工现场安全巡查、隐患整改和复验管理系统。

## 功能特性

### 📊 数据概览
- 隐患总数统计
- 整改中、待复验、逾期未整改、已闭环状态统计
- 高/中/低风险等级分布
- 最近隐患列表展示

### 📅 巡查计划管理
- 新建巡查计划
- 编辑现有计划
- 删除计划
- 按状态、区域筛选
- 计划状态跟踪（待执行/已完成）

### ⚠️ 隐患管理
- 隐患上报
- 风险等级划分（高/中/低）
- 整改责任人分配
- 整改截止日期设置
- 多条件筛选（状态、风险、责任人、区域）

### 🔧 整改流程
- 提交整改方案
- 整改记录跟踪
- 状态自动流转

### 🔍 复验审核
- 复验结果记录（通过/不通过）
- 复验意见填写
- 隐患闭环管理

### ⏰ 逾期提醒
- 自动识别超期隐患
- 逾期隐患集中展示
- 紧急提醒标识

## 技术栈

### 后端
- **Node.js** - 运行环境
- **Express.js** - Web框架
- **文件存储** - JSON文件持久化数据

### 前端
- **原生JavaScript** - 交互逻辑
- **HTML5** - 页面结构
- **CSS3** - 样式设计
- **响应式设计** - 支持多设备

## 项目结构

```
construction-safety-system/
├── server/
│   ├── index.js              # 服务入口
│   ├── models/
│   │   └── database.js       # 数据模型和存储
│   └── routes/
│       ├── plans.js          # 巡查计划API
│       ├── hazards.js        # 隐患管理API
│       └── users.js          # 用户API
├── public/
│   ├── index.html            # 主页面
│   ├── css/
│   │   └── style.css         # 样式文件
│   └── js/
│       └── app.js            # 前端交互逻辑
├── server/data/              # 数据存储目录
├── package.json
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动服务

```bash
npm start
```

服务将在 `http://localhost:8080` 启动

### 3. 访问系统

打开浏览器访问 `http://localhost:8080`

## API接口文档

### 巡查计划

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/plans | 获取巡查计划列表 |
| GET | /api/plans/:id | 获取单个计划详情 |
| POST | /api/plans | 创建新计划 |
| PUT | /api/plans/:id | 更新计划 |
| DELETE | /api/plans/:id | 删除计划 |

**查询参数:**
- `status`: 状态筛选 (pending/completed)
- `area`: 区域筛选

### 隐患管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/hazards | 获取隐患列表 |
| GET | /api/hazards/:id | 获取隐患详情 |
| POST | /api/hazards | 上报隐患 |
| POST | /api/hazards/:id/rectify | 提交整改 |
| POST | /api/hazards/:id/review | 提交复验 |
| GET | /api/hazards/statistics/summary | 获取统计数据 |

**查询参数:**
- `status`: 状态筛选 (rectifying/pending_review/closed/overdue)
- `riskLevel`: 风险等级 (high/medium/low)
- `responsiblePerson`: 责任人筛选
- `area`: 区域筛选

### 用户

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/users | 获取用户列表 |

## 数据模型

### 巡查计划 (InspectionPlan)
```javascript
{
  id: String,              // 计划ID
  title: String,           // 计划标题
  area: String,            // 检查区域
  inspector: String,       // 检查人
  inspectorRole: String,   // 检查人角色
  planDate: String,        // 计划日期
  status: String,          // 状态 (pending/completed)
  description: String,     // 描述
  createdAt: String        // 创建时间
}
```

### 隐患 (Hazard)
```javascript
{
  id: String,                    // 隐患ID
  planId: String|null,           // 关联计划ID
  title: String,                 // 隐患标题
  description: String,           // 隐患描述
  area: String,                  // 所在区域
  riskLevel: String,             // 风险等级 (high/medium/low)
  discoverer: String,            // 发现人
  discovererRole: String,        // 发现人角色
  discoverDate: String,          // 发现日期
  status: String,                // 状态 (rectifying/pending_review/closed/overdue)
  responsiblePerson: String,     // 整改责任人
  responsiblePersonRole: String, // 责任人角色
  deadline: String,               // 整改截止日期
  photos: Array,                 // 照片
  createdAt: String              // 创建时间
}
```

### 整改记录 (Rectification)
```javascript
{
  id: String,              // 整改ID
  hazardId: String,        // 隐患ID
  description: String,     // 整改描述
  rectifier: String,       // 整改人
  rectifierRole: String,   // 整改人角色
  submitDate: String,      // 提交日期
  photos: Array,           // 整改照片
  status: String,          // 状态 (pending_review/approved/rejected)
  rejectReason: String,    // 驳回原因
  createdAt: String        // 创建时间
}
```

### 复验记录 (Review)
```javascript
{
  id: String,                  // 复验ID
  rectificationId: String,     // 整改记录ID
  hazardId: String,            // 隐患ID
  result: String,              // 结果 (pass/fail)
  description: String,         // 复验意见
  reviewer: String,            // 复验人
  reviewerRole: String,        // 复验人角色
  reviewDate: String,          // 复验日期
  createdAt: String            // 创建时间
}
```

## 用户角色

系统预置以下用户角色：

- **安全员** - 负责巡查计划制定、隐患上报、复验审核
- **施工班组长** - 负责隐患整改执行
- **项目经理** - 负责整体安全管理监督
- **监理** - 负责安全巡查和监督

## 状态流转

### 隐患状态流转

```
发现隐患 → 整改中 → 提交整改 → 待复验
                        ↓
                    复验不通过 → 整改中
                        ↓
                    复验通过 → 已闭环
```

**自动逾期检查:** 当整改截止日期已过且未完成整改时，状态自动变为"逾期"

## 预置样例数据

系统首次启动时会自动加载以下样例数据：

### 巡查计划
1. 基坑支护安全专项检查
2. 脚手架安全检查
3. 临时用电安全检查

### 隐患记录
1. 基坑边坡局部开裂（高风险，整改中）
2. 基坑临边防护缺失（中风险，待复验）
3. 安全帽佩戴不规范（低风险，已闭环）
4. 电梯井口防护不严（高风险，逾期）

## 浏览器兼容性

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 开发说明

### 数据持久化
数据存储在 `server/data/data.json` 文件中，首次启动时会自动创建并加载样例数据。

### 自动逾期检查
系统启动时和每次API请求时会自动检查并更新逾期隐患状态。

## 许可证

MIT License
