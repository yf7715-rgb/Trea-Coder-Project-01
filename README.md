# 门诊疫苗库存管理系统

一个完整的门诊疫苗库存、预约占用和批次效期预警系统。

## 系统角色

- **接种护士**：查看库存、完成接种、扣减库存
- **库管**：疫苗入库、库存管理、报损处理、冷链监控
- **门诊主任**：审批调拨、查看报表、预警管理
- **预约客服**：预约登记、预约查询、占用管理

## 核心功能

### 第一版功能清单

1. ✅ **疫苗批次入库** - 疫苗信息录入、批次管理
2. ✅ **库存扣减** - 接种后自动扣减库存
3. ✅ **预约占用** - 预约时锁定库存
4. ✅ **冷链状态** - 温度监控记录
5. ✅ **近效期提醒** - 效期预警、过期提醒
6. ✅ **调拨申请** - 跨门诊调拨流程
7. ✅ **报损记录** - 破损、过期报损登记
8. ✅ **接种完成回写** - 接种后更新状态

## 技术栈

- **前端**：Vue 3 + Element Plus + Vite
- **后端**：Node.js + Express
- **数据库**：SQLite3
- **状态管理**：Pinia
- **路由**：Vue Router
- **HTTP客户端**：Axios

## 快速开始

### 安装依赖

```bash
# 安装后端依赖
cd server
npm install

# 安装前端依赖
cd ../client
npm install
```

### 启动服务

```bash
# 启动后端服务 (端口 3000)
cd server
node server.js

# 启动前端服务 (端口 5173)
cd ../client
npm run dev
```

**访问地址:**
- 前端: http://localhost:5173
- 后端 API: http://localhost:3000
- 健康检查: http://localhost:3000/api/health

### 默认账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 接种护士 | nurse1 | 123456 |
| 库管 | keeper1 | 123456 |
| 门诊主任 | director1 | 123456 |
| 预约客服 | service1 | 123456 |

## 项目结构

```
.
├── client/                      # 前端项目
│   ├── src/
│   │   ├── api/                # API接口
│   │   │   └── index.js
│   │   ├── views/              # 页面组件
│   │   │   ├── Login.vue
│   │   │   ├── Layout.vue
│   │   │   ├── Dashboard.vue
│   │   │   ├── vaccines/
│   │   │   ├── batches/
│   │   │   ├── appointments/
│   │   │   ├── inoculations/
│   │   │   ├── damages/
│   │   │   ├── transfers/
│   │   │   └── coldChain/
│   │   ├── router/             # 路由配置
│   │   │   └── index.js
│   │   ├── stores/             # 状态管理
│   │   │   └── user.js
│   │   ├── App.vue
│   │   ├── main.js
│   │   └── style.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/                      # 后端项目
│   ├── controllers/            # 控制器
│   │   ├── authController.js
│   │   ├── vaccineController.js
│   │   ├── batchController.js
│   │   ├── appointmentController.js
│   │   ├── inoculationController.js
│   │   ├── damageController.js
│   │   ├── transferController.js
│   │   └── coldChainController.js
│   ├── routes/                # 路由
│   │   ├── auth.js
│   │   ├── vaccines.js
│   │   ├── batches.js
│   │   ├── appointments.js
│   │   ├── inoculations.js
│   │   ├── damages.js
│   │   ├── transfers.js
│   │   └── coldChain.js
│   ├── middleware/            # 中间件
│   │   └── auth.js
│   ├── database.js            # 数据库配置
│   ├── server.js              # 入口文件
│   └── package.json
└── README.md
```

## 业务流程

### 入库流程
1. 库管登录系统
2. 进入疫苗批次页面
3. 点击疫苗入库按钮
4. 选择疫苗、录入批次号、生产日期、有效期
5. 提交入库申请
6. 系统自动更新库存

### 预约流程
1. 预约客服登录
2. 进入预约管理页面
3. 点击新增预约
4. 录入患者信息、选择疫苗、预约时间
5. 提交预约（系统自动锁定库存）
6. 系统生成预约记录

### 接种流程
1. 接种护士登录
2. 进入预约管理页面
3. 查询待接种预约记录
4. 核对患者信息
5. 点击完成接种
6. 系统扣减库存并生成接种记录

### 报损流程
1. 库管登录
2. 进入批次管理页面
3. 选择需要报损的批次
4. 点击报损按钮
5. 填写报损数量和原因
6. 系统扣减库存并生成报损记录

### 调拨流程
1. 用户登录
2. 进入调拨管理页面
3. 点击申请调拨
4. 填写调出门诊、调入门诊、疫苗批次、数量
5. 提交申请
6. 门诊主任审批通过/驳回

### 冷链监控流程
1. 库管登录
2. 进入冷链监控页面
3. 点击记录温度
4. 选择批次、录入温度
5. 系统自动判断是否异常并记录

## 数据库设计

主要数据表：
- **users** - 用户表（存储系统用户信息）
- **vaccines** - 疫苗信息表（存储疫苗基础信息）
- **vaccine_batches** - 疫苗批次表（存储疫苗批次信息）
- **inventory** - 库存表（存储批次库存详情）
- **appointments** - 预约表（存储预约记录）
- **inoculations** - 接种记录表（存储接种记录）
- **transfers** - 调拨表（存储调拨申请记录）
- **damages** - 报损表（存储报损记录）
- **cold_chain** - 冷链记录表（存储温度监控记录）

## 功能特性

### 库存管理
- 批次级库存管理
- 可用库存、已预约库存、已使用库存、已报损库存分类统计
- 库存变更自动记录
- 近效期批次自动预警（7天内、30天内、已过期三级预警）

### 预约管理
- 预约时自动锁定库存
- 支持取消预约并释放库存
- 预约状态跟踪（待接种、已完成、已取消）
- 预约时间筛选查询

### 接种管理
- 支持预约接种和直接接种
- 自动扣减库存并生成接种记录
- 接种部位、接种护士信息记录
- 接种日期范围筛选查询

### 报损管理
- 支持破损、过期等多种报损原因
- 报损时自动扣减对应批次库存
- 报损人和报损日期记录

### 调拨管理
- 跨门诊调拨申请流程
- 待审批、已通过、已驳回状态管理
- 审批通过后自动扣减对应库存

### 冷链监控
- 温度记录自动判断正常/异常
- 2-8℃标准温度范围校验
- 温度异常自动标记并支持备注说明

## 空状态与错误处理

系统已实现完整的空状态和错误处理：
- 列表数据为空时显示友好的空状态提示
- API请求失败时显示错误消息
- 表单提交必填项校验
- 库存不足等业务场景错误提示

## 开发说明

### 后端API响应格式
```json
{
  "success": true,
  "data": {},
  "message": "操作成功"
}
```

### 前端API调用
```javascript
import { vaccineApi } from '@/api'

// 获取疫苗列表
const res = await vaccineApi.getAll({ page: 1, pageSize: 10 })
```

## 浏览器支持

- Chrome (推荐)
- Firefox
- Safari
- Edge
