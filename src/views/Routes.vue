<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { routeStatusService, deliveryOrderService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDateTime, getRouteStatusLabel } from '@/utils'
import type { RouteStatus, DeliveryOrder } from '@/types'

const appStore = useAppStore()

const routes = ref<RouteStatus[]>([])
const orders = ref<DeliveryOrder[]>([])
const loading = ref(false)

const filters = ref({
  orderId: ''
})

const loadRoutes = async () => {
  loading.value = true
  try {
    const params = filters.value.orderId ? { orderId: filters.value.orderId } : {}
    const response = await routeStatusService.list(params)
    routes.value = response.data
  } catch (error) {
    appStore.showNotification('error', '加载路线数据失败')
  } finally {
    loading.value = false
  }
}

const loadOrders = async () => {
  const response = await deliveryOrderService.list({ pageSize: 100 })
  orders.value = response.data.items
}

const search = () => {
  loadRoutes()
}

const resetFilters = () => {
  filters.value = { orderId: '' }
  loadRoutes()
}

const getOrderInfo = (orderId: string) => {
  return orders.value.find(o => o.id === orderId)
}

onMounted(() => {
  loadRoutes()
  loadOrders()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">路线追踪</h1>
        <p class="page-subtitle">追踪冷链配送车辆的行驶路线和位置</p>
      </div>
    </div>
    
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-title">总路线节点</div>
        <div class="stat-value">{{ routes.length }}</div>
        <div class="stat-trend stat-trend-up">实时更新中</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">运输中订单</div>
        <div class="stat-value">{{ orders.filter(o => o.status === 'in_transit').length }}</div>
        <div class="stat-trend">正在配送</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">今日送达</div>
        <div class="stat-value">{{ orders.filter(o => o.status === 'delivered' || o.status === 'received').length }}</div>
        <div class="stat-trend stat-trend-up">配送顺利</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-body">
        <div class="filters">
          <div class="input-group">
            <label class="input-label">配送单</label>
            <select v-model="filters.orderId" class="input-field" @change="search">
              <option value="">全部配送单</option>
              <option v-for="order in orders" :key="order.id" :value="order.id">
                {{ order.orderNo }} - {{ order.pharmacyName }}
              </option>
            </select>
          </div>
          <div class="input-group" style="justify-content: flex-end;">
            <label class="input-label">&nbsp;</label>
            <div class="flex gap-2">
              <button class="btn btn-secondary" @click="resetFilters">重置</button>
              <button class="btn btn-primary" @click="search">查询</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="card mt-4">
      <div v-if="loading" class="page-loading">
        <div class="loading-spinner"></div>
      </div>
      
      <div v-else-if="routes.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 3.2c-.78-.42-1.77-.18-2.2.6-.42.78-.18 1.77.6 2.2L8 11l-3.5 3.5C3 16 2.5 18 3 19c1 .5 3 0 4.5-1.5L13 16l5.2 4.8c.78.42 1.77.18 2.2-.6.42-.78.18-1.77-.6-2.2z" />
        </svg>
        <div class="empty-state-title">暂无路线数据</div>
        <div class="empty-state-description">选择配送单查看路线追踪记录</div>
      </div>
      
      <div v-else class="p-6">
        <div class="status-timeline">
          <div v-for="route in [...routes].reverse()" :key="route.id" class="timeline-item">
            <div class="timeline-time">{{ formatDateTime(route.timestamp) }}</div>
            <div class="timeline-title">
              <span class="badge badge-info mr-2">{{ getRouteStatusLabel(route.status) }}</span>
              {{ route.location }}
            </div>
            <div class="timeline-description">
              {{ route.description }}
              <span v-if="route.operatorName" class="text-gray-500 ml-2">
                - 操作人: {{ route.operatorName }}
              </span>
              <span v-if="getOrderInfo(route.orderId)" class="text-gray-500 ml-2">
                - 配送单: {{ getOrderInfo(route.orderId)?.orderNo }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mt-4 { margin-top: 1rem; }
.p-6 { padding: 1.5rem; }
.flex { display: flex; }
.gap-2 { gap: 0.5rem; }
.mr-2 { margin-right: 0.5rem; }
.ml-2 { margin-left: 0.5rem; }
.text-gray-500 { color: var(--color-text-muted); }
.justify-content-end { justify-content: flex-end; }
</style>
