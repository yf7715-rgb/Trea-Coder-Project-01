# 餐饮门店管理系统

一个完整的餐饮门店点单、后厨出餐排队和缺菜处理系统。

## 功能特性

### 角色
- **服务员**: 桌台开单、下单、催菜、退换菜
- **后厨**: 订单排队、接单、出餐确认、缺菜处理
- **店长**: 菜品管理、库存管理、数据统计
- **收银员**: 结账摘要、支付处理

### 核心功能
- ✅ 桌台开单
- ✅ 菜品库存管理
- ✅ 下单拆分到后厨
- ✅ 后厨接单
- ✅ 出餐确认
- ✅ 缺菜退换
- ✅ 催菜记录
- ✅ 结账摘要

## 快速开始

```bash
# 安装依赖
npm install

# 启动服务
npm start
```

访问 http://localhost:3000

## 页面入口

- 首页: http://localhost:3000
- 服务员端: http://localhost:3000/waiter.html
- 后厨端: http://localhost:3000/kitchen.html
- 店长端: http://localhost:3000/manager.html
- 收银员端: http://localhost:3000/cashier.html

## API 接口

基础路径: `http://localhost:3000/api`

### 桌台
- `GET /tables` - 获取所有桌台
- `POST /tables/:id/open` - 开单
- `POST /tables/:id/close` - 关桌

### 菜品
- `GET /dishes` - 获取所有菜品
- `PUT /dishes/:id/stock` - 更新库存

### 订单
- `GET /orders` - 获取所有订单
- `GET /orders/:tableId` - 获取桌台订单
- `POST /orders` - 创建订单
- `POST /orders/:orderId/items/:itemId/accept` - 后厨接单
- `POST /orders/:orderId/items/:itemId/complete` - 出餐确认
- `POST /orders/:orderId/items/:itemId/missing` - 缺菜处理
- `POST /orders/:orderId/items/:itemId/urge` - 催菜

### 结账
- `GET /bills/:tableId` - 获取结账摘要
- `POST /bills/:tableId/pay` - 结账支付

## 数据模型

### Table (桌台)
- id: 桌台ID
- name: 桌台名称
- seats: 座位数
- status: 状态 (available/occupied)
- currentOrderId: 当前订单ID

### Dish (菜品)
- id: 菜品ID
- name: 菜品名称
- category: 分类
- price: 价格
- stock: 库存数量
- cookingTime: 预计烹饪时间(分钟)

### Order (订单)
- id: 订单ID
- tableId: 桌台ID
- tableName: 桌台名称
- items: 订单项列表
- status: 状态 (pending/preparing/ready/completed)
- createdAt: 创建时间

### OrderItem (订单项)
- id: 订单项ID
- dishId: 菜品ID
- dishName: 菜品名称
- quantity: 数量
- price: 单价
- status: 状态 (pending/preparing/ready/completed/missing)
- urgencies: 催菜次数
- acceptedAt: 接单时间
- completedAt: 完成时间
