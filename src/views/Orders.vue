<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { deliveryOrderService, userService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDate, formatDateTime, getOrderStatusLabel, getOrderStatusBadgeClass } from '@/utils'
import type { DeliveryOrder, FilterParams, User } from '@/types'

const router = useRouter()
const appStore = useAppStore()

const orders = ref<DeliveryOrder[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const drivers = ref<User[]>([])

const filters = ref<FilterParams>({
  keyword: '',
  status: ''
})

const showModal = ref(false)
const editingOrder = ref<Partial<DeliveryOrder> | null>(null)
const isNew = ref(true)

const orderStatuses: { value: string; label: string }[] = [
  { value: '', label: '全部状态' },
  { value: 'pending', label: '待发货' },
  { value: 'in_transit', label: '运输中' },
  { value: 'delivered', label: '已送达' },
  { value: 'received', label: '已签收' },
  { value: 'rejected', label: '已拒收' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' }
]

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const loadOrders = async () => {
  loading.value = true
  try {
    const response = await deliveryOrderService.list({
      ...filters.value,
      page: page.value,
      pageSize: pageSize.value
    })
    orders.value = response.data.items
    total.value = response.data.total
  } catch (error) {
    appStore.showNotification('error', '加载配送单失败')
  } finally {
    loading.value = false
  }
}

const loadDrivers = async () => {
  const response = await userService.getDrivers()
  drivers.value = response.data
}

const search = () => {
  page.value = 1
  loadOrders()
}

const resetFilters = () => {
  filters.value = { keyword: '', status: '' }
  page.value = 1
  loadOrders()
}

const openNewModal = () => {
  isNew.value = true
  editingOrder.value = {
    pharmacyName: '',
    warehouseName: '',
    deliveryDate: new Date().toISOString().slice(0, 10),
    deliveryTime: '08:00-12:00',
    driverId: '',
    driverName: '',
    vehicleNo: '',
    totalQuantity: 0,
    temperatureRange: { min: 2, max: 8 },
    pharmacyAddress: { province: '', city: '', district: '', detail: '' },
    warehouseAddress: { province: '', city: '', district: '', detail: '' }
  }
  showModal.value = true
}

const openEditModal = (order: DeliveryOrder) => {
  isNew.value = false
  editingOrder.value = { ...order }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingOrder.value = null
}

const saveOrder = async () => {
  if (!editingOrder.value) return
  
  try {
    if (isNew.value) {
      await deliveryOrderService.create(editingOrder.value)
      appStore.showNotification('success', '配送单创建成功')
    } else {
      await deliveryOrderService.update(editingOrder.value.id!, editingOrder.value)
      appStore.showNotification('success', '配送单更新成功')
    }
    closeModal()
    loadOrders()
  } catch (error) {
    appStore.showNotification('error', '保存失败')
  }
}

const deleteOrder = async (order: DeliveryOrder) => {
  if (!confirm(`确定要删除配送单 ${order.orderNo} 吗？`)) return
  
  try {
    await deliveryOrderService.delete(order.id)
    appStore.showNotification('success', '配送单已删除')
    loadOrders()
  } catch (error) {
    appStore.showNotification('error', '删除失败')
  }
}

const updateStatus = async (order: DeliveryOrder, newStatus: DeliveryOrder['status']) => {
  try {
    await deliveryOrderService.updateStatus(order.id, newStatus)
    appStore.showNotification('success', '状态已更新')
    loadOrders()
  } catch (error) {
    appStore.showNotification('error', '状态更新失败')
  }
}

const selectDriver = (driverId: string) => {
  const driver = drivers.value.find(d => d.id === driverId)
  if (driver && editingOrder.value) {
    editingOrder.value.driverId = driverId
    editingOrder.value.driverName = driver.name
  }
}

onMounted(() => {
  loadOrders()
  loadDrivers()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">配送单管理</h1>
        <p class="page-subtitle">查看和管理所有药品冷链配送订单</p>
      </div>
      <button class="btn btn-primary" @click="openNewModal">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
        新建配送单
      </button>
    </div>
    
    <div class="card">
      <div class="card-body">
        <div class="filters">
          <div class="input-group">
            <label class="input-label">关键词搜索</label>
            <input 
              v-model="filters.keyword"
              type="text" 
              class="input-field" 
              placeholder="订单号、收货方、司机..."
              @keyup.enter="search"
            />
          </div>
          <div class="input-group">
            <label class="input-label">订单状态</label>
            <select v-model="filters.status" class="input-field" @change="search">
              <option v-for="status in orderStatuses" :key="status.value" :value="status.value">
                {{ status.label }}
              </option>
            </select>
          </div>
          <div class="input-group" style="justify-content: flex-end;">
            <label class="input-label">&nbsp;</label>
            <div class="flex gap-2">
              <button class="btn btn-secondary" @click="resetFilters">重置</button>
              <button class="btn btn-primary" @click="search">搜索</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="card mt-4">
      <div v-if="loading" class="page-loading">
        <div class="loading-spinner"></div>
      </div>
      
      <div v-else-if="orders.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <path d="M14 2v6h6" />
        </svg>
        <div class="empty-state-title">暂无配送单</div>
        <div class="empty-state-description">点击上方按钮创建新配送单</div>
      </div>
      
      <table v-else class="table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>收货方</th>
            <th>发货方</th>
            <th>司机</th>
            <th>配送日期</th>
            <th>药品数量</th>
            <th>温度要求</th>
            <th>告警数</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orders" :key="order.id">
            <td class="font-mono text-sm cursor-pointer text-teal-600 hover:underline" @click="router.push(`/orders/${order.id}`)">
              {{ order.orderNo }}
            </td>
            <td>{{ order.pharmacyName }}</td>
            <td>{{ order.warehouseName }}</td>
            <td>{{ order.driverName }}</td>
            <td>{{ formatDate(order.deliveryDate) }}</td>
            <td>{{ order.totalQuantity }}</td>
            <td>{{ order.temperatureRange.min }}~{{ order.temperatureRange.max }}℃</td>
            <td>
              <span v-if="order.alarmCount > 0" class="badge badge-danger">
                {{ order.alarmCount }}
              </span>
              <span v-else class="badge badge-success">0</span>
            </td>
            <td>
              <span class="badge" :class="getOrderStatusBadgeClass(order.status)">
                {{ getOrderStatusLabel(order.status) }}
              </span>
            </td>
            <td class="text-sm text-gray-500">{{ formatDateTime(order.updateTime) }}</td>
            <td>
              <div class="flex gap-1">
                <button class="btn btn-sm btn-outline" @click="router.push(`/orders/${order.id}`)">查看</button>
                <button class="btn btn-sm btn-secondary" @click="openEditModal(order)">编辑</button>
                <button v-if="order.status === 'pending'" class="btn btn-sm btn-primary" @click="updateStatus(order, 'in_transit')">发货</button>
                <button v-if="order.status === 'pending'" class="btn btn-sm btn-danger" @click="deleteOrder(order)">删除</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      
      <div v-if="total > 0" class="pagination">
        <div class="pagination-info">
          共 {{ total }} 条记录，第 {{ page }} / {{ totalPages }} 页
        </div>
        <div class="pagination-controls">
          <button 
            class="pagination-btn" 
            :disabled="page === 1"
            @click="page = Math.max(1, page - 1); loadOrders()"
          >
            上一页
          </button>
          <button 
            v-for="p in Math.min(5, totalPages)" 
            :key="p"
            class="pagination-btn"
            :class="{ active: p === page }"
            @click="page = p; loadOrders()"
          >
            {{ p }}
          </button>
          <button 
            class="pagination-btn" 
            :disabled="page === totalPages"
            @click="page = Math.min(totalPages, page + 1); loadOrders()"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
    
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
          <div class="modal-content">
            <div class="modal-header">
              <h3 class="modal-title">{{ isNew ? '新建配送单' : '编辑配送单' }}</h3>
              <button class="btn btn-sm btn-secondary" @click="closeModal">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <div class="modal-body" v-if="editingOrder">
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">收货药房</label>
                  <input v-model="editingOrder.pharmacyName" type="text" class="input-field" placeholder="请输入收货药房名称" />
                </div>
                <div class="input-group">
                  <label class="input-label">发货仓库</label>
                  <input v-model="editingOrder.warehouseName" type="text" class="input-field" placeholder="请输入发货仓库名称" />
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">配送日期</label>
                  <input v-model="editingOrder.deliveryDate" type="date" class="input-field" />
                </div>
                <div class="input-group">
                  <label class="input-label">配送时段</label>
                  <select v-model="editingOrder.deliveryTime" class="input-field">
                    <option value="08:00-12:00">08:00-12:00</option>
                    <option value="13:00-17:00">13:00-17:00</option>
                    <option value="17:00-21:00">17:00-21:00</option>
                  </select>
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">司机</label>
                  <select v-model="editingOrder.driverId" class="input-field" @change="selectDriver(editingOrder.driverId!)">
                    <option value="">请选择司机</option>
                    <option v-for="driver in drivers" :key="driver.id" :value="driver.id">
                      {{ driver.name }}
                    </option>
                  </select>
                </div>
                <div class="input-group">
                  <label class="input-label">车牌号</label>
                  <input v-model="editingOrder.vehicleNo" type="text" class="input-field" placeholder="请输入车牌号" />
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">药品总数量</label>
                  <input v-model.number="editingOrder.totalQuantity" type="number" class="input-field" min="0" />
                </div>
                <div class="input-group">
                  <label class="input-label">温度范围(℃)</label>
                  <div class="flex gap-2 items-center">
                    <input v-model.number="editingOrder.temperatureRange!.min" type="number" class="input-field w-24" />
                    <span>~</span>
                    <input v-model.number="editingOrder.temperatureRange!.max" type="number" class="input-field w-24" />
                    <span>℃</span>
                  </div>
                </div>
              </div>
              
              <div class="input-group mb-4">
                <label class="input-label">备注</label>
                <textarea v-model="editingOrder.description" class="input-field" rows="3" placeholder="请输入备注信息"></textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" @click="closeModal">取消</button>
              <button class="btn btn-primary" @click="saveOrder">保存</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.mt-4 {
  margin-top: 1rem;
}

.mb-4 {
  margin-bottom: 1rem;
}

.flex {
  display: flex;
}

.gap-1 {
  gap: 0.25rem;
}

.gap-2 {
  gap: 0.5rem;
}

.items-center {
  align-items: center;
}

.text-teal-600 {
  color: var(--color-primary);
}

.w-4 {
  width: 1rem;
}

.h-4 {
  height: 1rem;
}

.w-24 {
  width: 6rem;
}

.font-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.text-sm {
  font-size: 0.875rem;
}

.text-gray-500 {
  color: var(--color-text-secondary);
}

.cursor-pointer {
  cursor: pointer;
}

.hover\:underline:hover {
  text-decoration: underline;
}

.justify-content-end {
  justify-content: flex-end;
}
</style>
