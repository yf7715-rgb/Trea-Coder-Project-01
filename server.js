const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

let tables = [
  { id: 1, name: 'A1', seats: 2, status: 'available', currentOrderId: null },
  { id: 2, name: 'A2', seats: 2, status: 'available', currentOrderId: null },
  { id: 3, name: 'A3', seats: 4, status: 'available', currentOrderId: null },
  { id: 4, name: 'A4', seats: 4, status: 'available', currentOrderId: null },
  { id: 5, name: 'B1', seats: 6, status: 'available', currentOrderId: null },
  { id: 6, name: 'B2', seats: 6, status: 'available', currentOrderId: null },
  { id: 7, name: 'C1', seats: 8, status: 'available', currentOrderId: null },
  { id: 8, name: 'C2', seats: 10, status: 'available', currentOrderId: null }
];

let dishes = [
  { id: 1, name: '宫保鸡丁', category: '热菜', price: 38, stock: 20, cookingTime: 15 },
  { id: 2, name: '麻婆豆腐', category: '热菜', price: 28, stock: 25, cookingTime: 10 },
  { id: 3, name: '红烧肉', category: '热菜', price: 58, stock: 15, cookingTime: 25 },
  { id: 4, name: '清蒸鲈鱼', category: '热菜', price: 88, stock: 10, cookingTime: 20 },
  { id: 5, name: '蒜蓉西兰花', category: '热菜', price: 26, stock: 30, cookingTime: 8 },
  { id: 6, name: '凉拌黄瓜', category: '凉菜', price: 18, stock: 40, cookingTime: 5 },
  { id: 7, name: '夫妻肺片', category: '凉菜', price: 48, stock: 12, cookingTime: 5 },
  { id: 8, name: '番茄蛋汤', category: '汤类', price: 22, stock: 50, cookingTime: 10 },
  { id: 9, name: '紫菜蛋花汤', category: '汤类', price: 18, stock: 50, cookingTime: 8 },
  { id: 10, name: '米饭', category: '主食', price: 3, stock: 100, cookingTime: 2 },
  { id: 11, name: '扬州炒饭', category: '主食', price: 28, stock: 30, cookingTime: 12 },
  { id: 12, name: '可乐', category: '饮品', price: 8, stock: 60, cookingTime: 1 }
];

let orders = [];

let orderIdCounter = 1;
let orderItemIdCounter = 1;

app.get('/api/tables', (req, res) => {
  res.json({ success: true, data: tables });
});

app.post('/api/tables/:id/open', (req, res) => {
  const tableId = parseInt(req.params.id);
  const table = tables.find(t => t.id === tableId);
  
  if (!table) {
    return res.status(404).json({ success: false, message: '桌台不存在' });
  }
  
  if (table.status === 'occupied') {
    return res.status(400).json({ success: false, message: '桌台已被占用' });
  }
  
  table.status = 'occupied';
  table.currentOrderId = orderIdCounter;
  
  const newOrder = {
    id: orderIdCounter++,
    tableId: tableId,
    tableName: table.name,
    items: [],
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  
  orders.push(newOrder);
  
  res.json({ success: true, data: { table, order: newOrder } });
});

app.post('/api/tables/:id/close', (req, res) => {
  const tableId = parseInt(req.params.id);
  const table = tables.find(t => t.id === tableId);
  
  if (!table) {
    return res.status(404).json({ success: false, message: '桌台不存在' });
  }
  
  table.status = 'available';
  table.currentOrderId = null;
  
  res.json({ success: true, data: table });
});

app.get('/api/dishes', (req, res) => {
  res.json({ success: true, data: dishes });
});

app.put('/api/dishes/:id/stock', (req, res) => {
  const dishId = parseInt(req.params.id);
  const { stock } = req.body;
  const dish = dishes.find(d => d.id === dishId);
  
  if (!dish) {
    return res.status(404).json({ success: false, message: '菜品不存在' });
  }
  
  dish.stock = stock;
  res.json({ success: true, data: dish });
});

app.get('/api/orders', (req, res) => {
  res.json({ success: true, data: orders });
});

app.get('/api/orders/:tableId', (req, res) => {
  const tableId = parseInt(req.params.tableId);
  const order = orders.find(o => o.tableId === tableId && o.status !== 'completed');
  
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  res.json({ success: true, data: order });
});

app.post('/api/orders', (req, res) => {
  const { tableId, items } = req.body;
  const table = tables.find(t => t.id === tableId);
  
  if (!table) {
    return res.status(404).json({ success: false, message: '桌台不存在' });
  }
  
  let order = orders.find(o => o.tableId === tableId && o.status !== 'completed');
  
  if (!order) {
    order = {
      id: orderIdCounter++,
      tableId: tableId,
      tableName: table.name,
      items: [],
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    orders.push(order);
  }
  
  for (const item of items) {
    const dish = dishes.find(d => d.id === item.dishId);
    if (!dish) {
      return res.status(404).json({ success: false, message: `菜品ID ${item.dishId} 不存在` });
    }
    if (dish.stock < item.quantity) {
      return res.status(400).json({ success: false, message: `${dish.name} 库存不足` });
    }
  }
  
  for (const item of items) {
    const dish = dishes.find(d => d.id === item.dishId);
    dish.stock -= item.quantity;
    
    const orderItem = {
      id: orderItemIdCounter++,
      dishId: item.dishId,
      dishName: dish.name,
      quantity: item.quantity,
      price: dish.price,
      status: 'pending',
      urgencies: 0,
      createdAt: new Date().toISOString()
    };
    order.items.push(orderItem);
  }
  
  updateOrderStatus(order);
  
  res.json({ success: true, data: order });
});

app.post('/api/orders/:orderId/items/:itemId/accept', (req, res) => {
  const orderId = parseInt(req.params.orderId);
  const itemId = parseInt(req.params.itemId);
  
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  const item = order.items.find(i => i.id === itemId);
  if (!item) {
    return res.status(404).json({ success: false, message: '订单项不存在' });
  }
  
  if (item.status !== 'pending') {
    return res.status(400).json({ success: false, message: '该菜品已被接单' });
  }
  
  item.status = 'preparing';
  item.acceptedAt = new Date().toISOString();
  
  updateOrderStatus(order);
  
  res.json({ success: true, data: item });
});

app.post('/api/orders/:orderId/items/:itemId/complete', (req, res) => {
  const orderId = parseInt(req.params.orderId);
  const itemId = parseInt(req.params.itemId);
  
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  const item = order.items.find(i => i.id === itemId);
  if (!item) {
    return res.status(404).json({ success: false, message: '订单项不存在' });
  }
  
  if (item.status !== 'preparing') {
    return res.status(400).json({ success: false, message: '该菜品未在制作中' });
  }
  
  item.status = 'ready';
  item.completedAt = new Date().toISOString();
  
  updateOrderStatus(order);
  
  res.json({ success: true, data: item });
});

app.post('/api/orders/:orderId/items/:itemId/missing', (req, res) => {
  const orderId = parseInt(req.params.orderId);
  const itemId = parseInt(req.params.itemId);
  
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  const item = order.items.find(i => i.id === itemId);
  if (!item) {
    return res.status(404).json({ success: false, message: '订单项不存在' });
  }
  
  item.status = 'missing_pending';
  item.missingReportedAt = new Date().toISOString();
  
  updateOrderStatus(order);
  
  res.json({ success: true, data: item });
});

app.post('/api/orders/:orderId/items/:itemId/handle-missing', (req, res) => {
  const orderId = parseInt(req.params.orderId);
  const itemId = parseInt(req.params.itemId);
  const { action, newDishId } = req.body;
  
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  const item = order.items.find(i => i.id === itemId);
  if (!item) {
    return res.status(404).json({ success: false, message: '订单项不存在' });
  }
  
  if (item.status !== 'missing_pending') {
    return res.status(400).json({ success: false, message: '该菜品不是待处理缺菜状态' });
  }
  
  if (action === 'refund') {
    item.status = 'missing';
    item.handledAt = new Date().toISOString();
    item.handledBy = 'waiter';
    
    const dish = dishes.find(d => d.id === item.dishId);
    if (dish) {
      dish.stock += item.quantity;
    }
  } else if (action === 'exchange') {
    const newDish = dishes.find(d => d.id === newDishId);
    if (!newDish) {
      return res.status(404).json({ success: false, message: '新菜品不存在' });
    }
    if (newDish.stock < item.quantity) {
      return res.status(400).json({ success: false, message: `${newDish.name} 库存不足` });
    }
    
    const oldDish = dishes.find(d => d.id === item.dishId);
    if (oldDish) {
      oldDish.stock += item.quantity;
    }
    
    newDish.stock -= item.quantity;
    
    item.status = 'exchanged';
    item.exchangedTo = newDishId;
    item.exchangedToName = newDish.name;
    item.handledAt = new Date().toISOString();
    item.handledBy = 'waiter';
    
    const newOrderItem = {
      id: orderItemIdCounter++,
      dishId: newDishId,
      dishName: newDish.name,
      quantity: item.quantity,
      price: newDish.price,
      status: 'pending',
      urgencies: 0,
      exchangedFrom: item.id,
      exchangedFromName: item.dishName,
      createdAt: new Date().toISOString()
    };
    order.items.push(newOrderItem);
  } else {
    return res.status(400).json({ success: false, message: '无效的处理方式' });
  }
  
  updateOrderStatus(order);
  
  res.json({ success: true, data: item });
});

app.post('/api/orders/:orderId/items/:itemId/urge', (req, res) => {
  const orderId = parseInt(req.params.orderId);
  const itemId = parseInt(req.params.itemId);
  
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  const item = order.items.find(i => i.id === itemId);
  if (!item) {
    return res.status(404).json({ success: false, message: '订单项不存在' });
  }
  
  if (item.status === 'ready' || item.status === 'completed' || item.status === 'missing') {
    return res.status(400).json({ success: false, message: '该菜品无法催单' });
  }
  
  item.urgencies += 1;
  
  res.json({ success: true, data: item });
});

app.get('/api/bills/:tableId', (req, res) => {
  const tableId = parseInt(req.params.tableId);
  const order = orders.find(o => o.tableId === tableId && o.status !== 'completed');
  
  if (!order) {
    return res.status(404).json({ success: false, message: '该桌台暂无订单' });
  }
  
  const exchangedOutItems = order.items.filter(item => item.status === 'exchanged');
  
  const validItems = order.items.filter(item => 
    item.status !== 'missing' && 
    item.status !== 'exchanged'
  );
  
  const totalAmount = validItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const itemCount = validItems.reduce((sum, item) => sum + item.quantity, 0);
  
  const pendingItems = order.items.filter(item => 
    item.status === 'pending' || item.status === 'preparing' || item.status === 'missing_pending'
  );
  
  const canCheckout = pendingItems.length === 0;
  
  const bill = {
    orderId: order.id,
    tableId: order.tableId,
    tableName: order.tableName,
    items: validItems,
    allItems: order.items,
    exchangedOutItems,
    totalAmount,
    itemCount,
    canCheckout,
    pendingItems,
    createdAt: order.createdAt
  };
  
  res.json({ success: true, data: bill });
});

app.post('/api/bills/:tableId/pay', (req, res) => {
  const tableId = parseInt(req.params.tableId);
  const { paymentMethod = 'cash', force = false } = req.body;
  
  const order = orders.find(o => o.tableId === tableId && o.status !== 'completed');
  if (!order) {
    return res.status(404).json({ success: false, message: '该桌台暂无订单' });
  }
  
  const pendingItems = order.items.filter(item => 
    item.status === 'pending' || item.status === 'preparing' || item.status === 'missing_pending'
  );
  
  if (pendingItems.length > 0 && !force) {
    const pendingNames = pendingItems.map(i => i.dishName).join('、');
    return res.status(400).json({ 
      success: false, 
      message: `以下菜品未完成: ${pendingNames}，请完成后再结账`,
      pendingItems
    });
  }
  
  order.status = 'completed';
  order.paidAt = new Date().toISOString();
  order.paymentMethod = paymentMethod;
  
  const table = tables.find(t => t.id === tableId);
  if (table) {
    table.status = 'available';
    table.currentOrderId = null;
  }
  
  res.json({ success: true, data: order });
});

app.get('/api/stats', (req, res) => {
  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today);
  
  const totalRevenue = todayOrders
    .filter(o => o.status === 'completed')
    .reduce((sum, order) => {
      const validItems = order.items.filter(item => 
        item.status !== 'missing' && 
        item.status !== 'exchanged'
      );
      return sum + validItems.reduce((s, item) => s + (item.price * item.quantity), 0);
    }, 0);
  
  const pendingItems = orders.reduce((sum, order) => {
    return sum + order.items.filter(item => 
      item.status === 'pending' || 
      item.status === 'preparing' || 
      item.status === 'missing_pending'
    ).length;
  }, 0);
  
  const lowStockDishes = dishes.filter(d => d.stock <= 5);
  
  const stats = {
    totalOrders: todayOrders.length,
    completedOrders: todayOrders.filter(o => o.status === 'completed').length,
    totalRevenue,
    pendingItems,
    lowStockDishes: lowStockDishes.length,
    occupiedTables: tables.filter(t => t.status === 'occupied').length,
    totalTables: tables.length
  };
  
  res.json({ success: true, data: stats });
});

function updateOrderStatus(order) {
  const statuses = order.items.map(item => item.status);
  
  const hasPending = statuses.some(s => s === 'pending');
  const hasPreparing = statuses.some(s => s === 'preparing');
  const hasReady = statuses.some(s => s === 'ready');
  const hasMissingPending = statuses.some(s => s === 'missing_pending');
  const allCompleted = statuses.every(s => 
    s === 'ready' || s === 'missing' || s === 'exchanged'
  );
  
  if (allCompleted) {
    order.status = 'ready';
  } else if (hasMissingPending) {
    order.status = 'has_issue';
  } else if (hasReady) {
    order.status = 'ready';
  } else if (hasPreparing) {
    order.status = 'preparing';
  } else if (hasPending) {
    order.status = 'pending';
  } else {
    order.status = 'completed';
  }
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`餐饮门店管理系统已启动: http://localhost:${PORT}`);
});
