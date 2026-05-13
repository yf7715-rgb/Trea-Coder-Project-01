<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { temperatureAlarmService, deliveryOrderService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDateTime, getAlarmTypeLabel, getAlarmSeverityLabel, getAlarmSeverityBadgeClass, getAlarmStatusLabel, getAlarmStatusBadgeClass } from '@/utils'
import type { TemperatureAlarm, DeliveryOrder } from '@/types'

const appStore = useAppStore()

const alarms = ref<TemperatureAlarm[]>([])
const orders = ref<DeliveryOrder[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const showDetailModal = ref(false)
const selectedAlarm = ref<TemperatureAlarm | null>(null)
const resolutionText = ref('')

const filters = ref({
  severity: '',
  status: ''
})

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const loadAlarms = async () => {
  loading.value = true
  try {
    const params: any = { page: page.value, pageSize: pageSize.value }
    if (filters.value.severity) params.severity = filters.value.severity
    if (filters.value.status) params.status = filters.value.status
    
    const response = await temperatureAlarmService.list(params)
    alarms.value = response.data.items
    total.value = response.data.total
  } catch (error) {
    appStore.showNotification('error', '加载告警数据失败')
  } finally {
    loading.value = false
  }
}

const loadOrders = async () => {
  const response = await deliveryOrderService.list({ pageSize: 100 })
  orders.value = response.data.items
}

const search = () => {
  page.value = 1
  loadAlarms()
}

const resetFilters = () => {
  filters.value = { severity: '', status: '' }
  page.value = 1
  loadAlarms()
}

const openDetail = (alarm: TemperatureAlarm) => {
  selectedAlarm.value = alarm
  resolutionText.value = ''
  showDetailModal.value = true
}

const closeDetail = () => {
  showDetailModal.value = false
  selectedAlarm.value = null
  resolutionText.value = ''
}

const acknowledgeAlarm = async () => {
  if (!selectedAlarm.value || !appStore.currentUser) return
  
  try {
    await temperatureAlarmService.acknowledge(
      selectedAlarm.value.id,
      appStore.currentUser.id,
      appStore.currentUser.name
    )
    appStore.showNotification('success', '告警已确认')
    closeDetail()
    loadAlarms()
  } catch (error) {
    appStore.showNotification('error', '确认失败')
  }
}

const resolveAlarm = async () => {
  if (!selectedAlarm.value || !appStore.currentUser) return
  if (!resolutionText.value.trim()) {
    appStore.showNotification('warning', '请填写处理说明')
    return
  }
  
  try {
    await temperatureAlarmService.resolve(
      selectedAlarm.value.id,
      appStore.currentUser.id,
      appStore.currentUser.name,
      resolutionText.value
    )
    appStore.showNotification('success', '告警已解决')
    closeDetail()
    loadAlarms()
  } catch (error) {
    appStore.showNotification('error', '处理失败')
  }
}

const getOrderInfo = (orderId: string) => {
  return orders.value.find(o => o.id === orderId)
}

onMounted(() => {
  loadAlarms()
  loadOrders()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">超温告警</h1>
        <p class="page-subtitle">管理和处理冷链运输中的温度异常告警</p>
      </div>
    </div>
    
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-title">总告警数</div>
        <div class="stat-value">{{ total }}</div>
        <div class="stat-trend">历史告警记录</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">待处理</div>
        <div class="stat-value text-danger">
          {{ alarms.filter(a => a.status === 'active').length }}
        </div>
        <div class="stat-trend stat-trend-down">需要立即处理</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">已解决</div>
        <div class="stat-value">
          {{ alarms.filter(a => a.status === 'resolved').length }}
        </div>
        <div class="stat-trend stat-trend-up">已妥善处理</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-body">
        <div class="filters">
          <div class="input-group">
            <label class="input-label">严重程度</label>
            <select v-model="filters.severity" class="input-field" @change="search">
              <option value="">全部</option>
              <option value="critical">严重</option>
              <option value="major">重要</option>
              <option value="minor">一般</option>
            </select>
          </div>
          <div class="input-group">
            <label class="input-label">状态</label>
            <select v-model="filters.status" class="input-field" @change="search">
              <option value="">全部</option>
              <option value="active">待处理</option>
              <option value="acknowledged">已确认</option>
              <option value="resolved">已解决</option>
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
      
      <div v-else-if="alarms.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M20 6 9 17l-5-5" />
        </svg>
        <div class="empty-state-title">暂无告警</div>
        <div class="empty-state-description">当前没有温度异常告警</div>
      </div>
      
      <table v-else class="table">
        <thead>
          <tr>
            <th>告警类型</th>
            <th>严重程度</th>
            <th>状态</th>
            <th>告警温度</th>
            <th>配送单</th>
            <th>开始时间</th>
            <th>持续时长</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="alarm in alarms" :key="alarm.id">
            <td>{{ alarm.description }}</td>
            <td>
              <span class="badge" :class="getAlarmSeverityBadgeClass(alarm.severity)">
                {{ getAlarmSeverityLabel(alarm.severity) }}
              </span>
            </td>
            <td>
              <span class="badge" :class="getAlarmStatusBadgeClass(alarm.status)">
                {{ getAlarmStatusLabel(alarm.status) }}
              </span>
            </td>
            <td v-if="alarm.temperature !== undefined">{{ alarm.temperature }} ℃</td>
            <td v-else>-</td>
            <td>
              {{ getOrderInfo(alarm.orderId)?.orderNo || alarm.orderId }}
            </td>
            <td>{{ formatDateTime(alarm.startTime) }}</td>
            <td>{{ alarm.duration ? alarm.duration + ' 分钟' : '-' }}</td>
            <td>
              <button class="btn btn-sm btn-primary" @click="openDetail(alarm)">查看详情</button>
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
            @click="page = Math.max(1, page - 1); loadAlarms()"
          >
            上一页
          </button>
          <button 
            v-for="p in Math.min(5, totalPages)" 
            :key="p"
            class="pagination-btn"
            :class="{ active: p === page }"
            @click="page = p; loadAlarms()"
          >
            {{ p }}
          </button>
          <button 
            class="pagination-btn" 
            :disabled="page === totalPages"
            @click="page = Math.min(totalPages, page + 1); loadAlarms()"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
    
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showDetailModal && selectedAlarm" class="modal-overlay" @click.self="closeDetail">
          <div class="modal-content">
            <div class="modal-header">
              <h3 class="modal-title">告警详情</h3>
              <button class="btn btn-sm btn-secondary" @click="closeDetail">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <div class="modal-body">
              <div class="space-y-4">
                <div class="flex justify-between">
                  <span class="text-gray-500">告警类型</span>
                  <span class="font-medium">{{ getAlarmTypeLabel(selectedAlarm.type) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">严重程度</span>
                  <span class="badge" :class="getAlarmSeverityBadgeClass(selectedAlarm.severity)">
                    {{ getAlarmSeverityLabel(selectedAlarm.severity) }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">状态</span>
                  <span class="badge" :class="getAlarmStatusBadgeClass(selectedAlarm.status)">
                    {{ getAlarmStatusLabel(selectedAlarm.status) }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">告警温度</span>
                  <span class="font-medium">{{ selectedAlarm.temperature }} ℃</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">阈值范围</span>
                  <span class="font-medium">
                    {{ selectedAlarm.threshold?.min }} ~ {{ selectedAlarm.threshold?.max }} ℃
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">开始时间</span>
                  <span class="font-medium">{{ formatDateTime(selectedAlarm.startTime) }}</span>
                </div>
                <div v-if="selectedAlarm.endTime" class="flex justify-between">
                  <span class="text-gray-500">结束时间</span>
                  <span class="font-medium">{{ formatDateTime(selectedAlarm.endTime) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">持续时长</span>
                  <span class="font-medium">{{ selectedAlarm.duration || '-' }} 分钟</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">描述</span>
                  <span class="font-medium text-right max-w-xs">{{ selectedAlarm.description }}</span>
                </div>
                
                <div v-if="selectedAlarm.acknowledgeTime" class="pt-4 border-t">
                  <div class="text-sm text-gray-500 mb-1">确认信息</div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">确认人</span>
                    <span class="font-medium">{{ selectedAlarm.acknowledgeUserName }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">确认时间</span>
                    <span class="font-medium">{{ formatDateTime(selectedAlarm.acknowledgeTime) }}</span>
                  </div>
                </div>
                
                <div v-if="selectedAlarm.resolution" class="pt-4 border-t">
                  <div class="text-sm text-gray-500 mb-1">处理结果</div>
                  <p class="text-gray-700">{{ selectedAlarm.resolution }}</p>
                  <div class="flex justify-between mt-2">
                    <span class="text-gray-500">处理人</span>
                    <span class="font-medium">{{ selectedAlarm.resolvedUserName }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">处理时间</span>
                    <span class="font-medium">{{ formatDateTime(selectedAlarm.resolvedTime!) }}</span>
                  </div>
                </div>
                
                <div v-if="selectedAlarm.status === 'active'" class="pt-4 border-t">
                  <div class="input-group">
                    <label class="input-label">处理说明</label>
                    <textarea 
                      v-model="resolutionText" 
                      class="input-field" 
                      rows="3"
                      placeholder="请输入处理说明..."
                    ></textarea>
                  </div>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" @click="closeDetail">关闭</button>
              <button 
                v-if="selectedAlarm.status === 'active'" 
                class="btn btn-outline" 
                @click="acknowledgeAlarm"
              >
                确认告警
              </button>
              <button 
                v-if="selectedAlarm.status !== 'resolved'" 
                class="btn btn-primary" 
                @click="resolveAlarm"
              >
                标记解决
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.mt-4 { margin-top: 1rem; }
.pt-4 { padding-top: 1rem; }
.border-t { border-top: 1px solid var(--color-border); }
.flex { display: flex; }
.gap-2 { gap: 0.5rem; }
.justify-between { justify-content: space-between; }
.text-right { text-align: right; }
.max-w-xs { max-width: 20rem; }
.space-y-4 { margin-top: 1rem; }
.space-y-4 > * + * { margin-top: 1rem; }
.w-4 { width: 1rem; }
.h-4 { height: 1rem; }
.text-gray-500 { color: var(--color-text-muted); }
.text-gray-700 { color: var(--color-text-primary); }
.font-medium { font-weight: 500; }
.text-danger { color: var(--color-danger); }
.mb-1 { margin-bottom: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }
.text-sm { font-size: 0.875rem; }
.justify-content-end { justify-content: flex-end; }
</style>
