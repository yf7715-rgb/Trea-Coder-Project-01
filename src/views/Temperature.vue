<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { temperatureNodeService, deliveryOrderService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDateTime, getTemperatureStatusClass, getTemperatureStatusLabel } from '@/utils'
import type { TemperatureNode, DeliveryOrder } from '@/types'

const appStore = useAppStore()

const temperatures = ref<TemperatureNode[]>([])
const orders = ref<DeliveryOrder[]>([])
const loading = ref(false)

const filters = ref({
  orderId: ''
})

const loadTemperatures = async () => {
  loading.value = true
  try {
    const params = filters.value.orderId ? { orderId: filters.value.orderId } : {}
    const response = await temperatureNodeService.list(params)
    temperatures.value = response.data
  } catch (error) {
    appStore.showNotification('error', '加载温度数据失败')
  } finally {
    loading.value = false
  }
}

const loadOrders = async () => {
  const response = await deliveryOrderService.list({ pageSize: 100 })
  orders.value = response.data.items
}

const search = () => {
  loadTemperatures()
}

const resetFilters = () => {
  filters.value = { orderId: '' }
  loadTemperatures()
}

const abnormalCount = () => temperatures.value.filter(t => t.status !== 'normal').length

onMounted(() => {
  loadTemperatures()
  loadOrders()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">温度监控</h1>
        <p class="page-subtitle">实时监控冷链运输中的温度数据</p>
      </div>
    </div>
    
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-title">总记录数</div>
        <div class="stat-value">{{ temperatures.length }}</div>
        <div class="stat-trend stat-trend-up">数据采集正常</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">正常记录</div>
        <div class="stat-value">{{ temperatures.length - abnormalCount() }}</div>
        <div class="stat-trend stat-trend-up">
          {{ temperatures.length > 0 ? Math.round(((temperatures.length - abnormalCount()) / temperatures.length) * 100) : 100 }}% 合格率
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">异常记录</div>
        <div class="stat-value" :class="abnormalCount() > 0 ? 'text-danger' : ''">{{ abnormalCount() }}</div>
        <div class="stat-trend" :class="abnormalCount() > 0 ? 'stat-trend-down' : 'stat-trend-up'">
          {{ abnormalCount() > 0 ? '需要关注' : '无异常' }}
        </div>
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
      
      <div v-else-if="temperatures.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
        </svg>
        <div class="empty-state-title">暂无温度数据</div>
        <div class="empty-state-description">选择配送单查看温度监控记录</div>
      </div>
      
      <table v-else class="table">
        <thead>
          <tr>
            <th>时间</th>
            <th>配送单</th>
            <th>温度</th>
            <th>状态</th>
            <th>传感器</th>
            <th>位置</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="temp in temperatures" :key="temp.id">
            <td>{{ formatDateTime(temp.timestamp) }}</td>
            <td>
              {{ orders.find(o => o.id === temp.orderId)?.orderNo || temp.orderId }}
            </td>
            <td :class="temp.status !== 'normal' ? 'text-danger font-semibold' : ''">
              {{ temp.temperature }} ℃
            </td>
            <td>
              <span class="badge" :class="getTemperatureStatusClass(temp.status)">
                {{ getTemperatureStatusLabel(temp.status) }}
              </span>
            </td>
            <td>{{ temp.sensorId || '-' }}</td>
            <td>{{ temp.location || '-' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.mt-4 { margin-top: 1rem; }
.flex { display: flex; }
.gap-2 { gap: 0.5rem; }
.text-danger { color: var(--color-danger); }
.font-semibold { font-weight: 600; }
.justify-content-end { justify-content: flex-end; }
</style>
