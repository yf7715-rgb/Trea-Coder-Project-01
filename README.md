# 餐饮门店管理系统

一个完整的餐饮门店点单、后厨出餐排队和缺菜处理系统。

## 功能特性

### 角色
- **服务员**: 桌台开单、下单、催菜、处理缺菜(退菜/换菜)
- **后厨**: 订单排队、接单、出餐确认、标记缺菜
- **店长**: 菜品管理、库存管理、数据统计、实时监控
- **收银员**: 账单明细、结账校验、支付处理

### 核心功能
- ✅ 桌台开单
- ✅ 菜品库存管理
- ✅ 下单拆分到后厨
- ✅ 后厨接单
- ✅ 出餐确认
- ✅ 缺菜处理闭环(退菜/换菜)
- ✅ 催菜记录
- ✅ 结账前校验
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

## 业务流程验证

### 完整流程: 服务员下单 → 后厨缺菜 → 服务员退/换 → 收银结账

#### 1. 服务员端下单
1. 打开 http://localhost:3000/waiter.html
2. 选择一个空闲桌台（如A1），系统自动开单
3. 在弹出的菜品选择窗口中，选择3-4个菜品（例如：宫保鸡丁、麻婆豆腐、米饭）
4. 点击"确认添加"，菜品加入待下单列表
5. 点击"确认下单"，订单发送到后厨
6. 菜品状态显示为"等待中"，每5秒自动刷新

#### 2. 后厨端接单与标记缺菜
1. 打开 http://localhost:3000/kitchen.html
2. 看到服务员刚下的订单，显示桌台号和下单时间
3. 对部分"等待中"的菜品，点击"接单"，状态变为"制作中"
4. 对其中一道菜，点击"缺菜"按钮
   - 确认弹窗显示："确认标记该菜品缺菜吗？将通知服务员进行退菜或换菜处理。"
   - 确认后，成功提示显示："已标记缺菜，待服务员处理"
   - 菜品状态变为"⏳ 待服务员处理"
   - 订单卡片边框变为红色，状态显示"⚠️ 有待处理问题"

#### 3. 服务员处理缺菜（两种方式验证）

##### 方式A: 退菜处理
1. 回到服务员端，缺菜菜品旁显示红色"处理"按钮
2. 点击"处理"，弹出处理窗口
3. 选择"💰 退菜"选项
4. 点击"确认处理"
   - 提示"退菜成功"
   - 菜品状态变为"已退菜"
   - 该菜品从待计费列表中移除
   - 库存自动返还

##### 方式B: 换菜处理
1. 在服务员端对另一道缺菜点击"处理"按钮
2. 选择"🔄 换菜"选项
3. 在下拉菜单中选择新菜品（例如：把宫保鸡丁换成红烧肉）
4. 点击"确认处理"
   - 提示"换菜成功"
   - 原菜品状态变为"已换菜"
   - 新菜品加入订单，状态显示"等待中 (由宫保鸡丁更换)"
   - 原菜品库存返还，新菜品库存扣减
   - 账单按新菜品价格计算，不重复计费

5. 回到后厨端，接单并完成新换入的菜品

#### 4. 店长端实时统计验证
1. 打开 http://localhost:3000/manager.html
2. 查看"今日营业额"统计
   - 验证：已退菜、已换出菜品不计入营业额
   - 验证：换入新菜品按实际价格计入营业额
3. 查看"待制作菜品"统计
   - 验证：包含待处理缺菜数量

#### 5. 收银员端结账校验
1. 打开 http://localhost:3000/cashier.html
2. 选择对应桌台，查看账单
3. **账单明细验证**:
   - 正常菜品：显示状态标签、正常计费
   - 已退菜：灰色显示、划线价格、不计入总计
   - 已换出菜品：蓝色分类显示"已换出(不计费)"，灰色显示，划线价格
   - 换入新菜品：正常计费，并标注"(由XX更换)"
4. **结账校验**:
   - 如还有未完成菜品（等待中/制作中/待处理缺菜），结账按钮禁用
   - 按钮文字提示"有X项未完成，无法结账"
   - 所有菜品完成后，显示"确认结账"按钮
5. 点击确认结账，验证总金额是否正确（退菜已扣除、换菜按新菜计费）
6. 结账完成，桌台状态变为空闲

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
- `POST /orders/:orderId/items/:itemId/missing` - 标记缺菜(后厨)
- `POST /orders/:orderId/items/:itemId/handle-missing` - 处理缺菜(服务员)
  - `action: refund` - 退菜
  - `action: exchange, newDishId: N` - 换菜
- `POST /orders/:orderId/items/:itemId/urge` - 催菜

### 结账
- `GET /bills/:tableId` - 获取结账摘要(含校验信息)
  - `canCheckout`: 是否可以结账
  - `pendingItems`: 未完成菜品列表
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
- status: 状态 (pending/preparing/ready/has_issue/completed)
- createdAt: 创建时间

### OrderItem (订单项)
- id: 订单项ID
- dishId: 菜品ID
- dishName: 菜品名称
- quantity: 数量
- price: 单价
- status: 状态
  - pending: 等待中
  - preparing: 制作中
  - ready: 已出餐
  - missing_pending: 待处理缺菜
  - missing: 已退菜
  - exchanged: 已换菜
- urgencies: 催菜次数
- acceptedAt: 接单时间
- completedAt: 完成时间
- exchangedFromName: 换菜来源菜品名
- exchangedToName: 换菜目标菜品名

## 修改文件说明

### 后端
- **server.js**: 
  - 新增 `missing_pending`, `exchanged`, `has_issue` 状态
  - 新增 `POST /orders/:orderId/items/:itemId/handle-missing` 处理缺菜接口
  - 修改 `/bills/:tableId` 新增结账校验逻辑
  - 修改 `updateOrderStatus` 支持多状态判断
  - 库存自动同步：退菜返还库存，换菜自动增减库存

### 前端
- **waiter.html**: 
  - 新增缺菜处理弹窗（退菜/换菜选择）
  - 订单项状态显示扩展（含待处理缺菜、已换菜标记）
  - 新增5秒自动刷新订单状态
  - 每个待处理缺菜项显示红色"处理"按钮
  
- **kitchen.html**: 
  - 订单卡片状态显示扩展（显示"有待处理问题"）
  - 订单项状态显示扩展（已换菜、待处理缺菜）
  - 缺菜标记后显示"待服务员处理"状态
  
- **cashier.html**: 
  - 账单明细显示每个菜品的实时状态
  - 新增未完成菜品汇总提示
  - 结账按钮校验：有未完成菜品时禁用并提示
  - 显示已换菜、已退菜明细记录
