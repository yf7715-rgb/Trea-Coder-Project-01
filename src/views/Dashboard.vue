<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { deliveryOrderService, temperatureAlarmService, signOffReviewService, rejectionReasonService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDateTime, getOrderStatusLabel, getOrderStatusBadgeClass, getAlarmSeverityLabel, getAlarmSeverityBadgeClass, getAlarmStatusBadgeClass, getAlarmStatusLabel } from '@/utils'
import type { DeliveryOrder, TemperatureAlarm } from '@/types'

const router = useRouter()
const appStore = useAppStore()

const stats = ref({
  totalOrders: 0,
  inTransitOrders: 0,
  activeAlarms: 0,
  pendingSignoffs: 0,
  pendingRejections: 0,
  completedToday: 0
})

const recentOrders = ref<DeliveryOrder[]>([])
const recentAlarms = ref<TemperatureAlarm[]>([])
const loading = ref(true)

const loadStats = async () => {
  try {
    const [ordersResponse, alarmsResponse, signoffsResponse, rejectionsResponse] = await Promise.all([
      deliveryOrderService.list(),
      temperatureAlarmService.list(),
      signOffReviewService.list({ status: 'pending' }),
      rejectionReasonService.list({ status: 'pending' })
    ])
    
    const allOrders = ordersResponse.data.items
    stats.value.totalOrders = ordersResponse.data.total
    stats.value.inTransitOrders = allOrders.filter(o => o.status === 'in_transit').length
    stats.value.completedToday = allOrders.filter(o => 
      o.status === 'completed' && 
      o.updateTime.startsWith(new Date().toISOString().slice(0, 10))
    ).length
    
    stats.value.activeAlarms = alarmsResponse.data.items.filter(a => a.status !== 'resolved').length
    stats.value.pendingSignoffs = signoffsResponse.data.total
    stats.value.pendingRejections = rejectionsResponse.data.total
    
    recentOrders.value = allOrders.slice(0, 5)
    recentAlarms.value = alarmsResponse.data.items.slice(0, 5)
  } catch (error) {
    appStore.showNotification('error', '加载数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadStats()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">工作台</h1>
        <p class="page-subtitle">药品冷链配送温控追踪与签收异常处置系统</p>
      </div>
      <button class="btn btn-primary" @click="router.push('/orders')">
        新建配送单
      </button>
    </div>
    
    <div v-if="loading" class="page-loading">
      <div class="loading-spinner"></div>
    </div>
    
    <div v-else>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-title">今日配送</div>
          <div class="stat-value">{{ stats.totalOrders }}</div>
          <div class="stat-trend stat-trend-up">较昨日 +12%</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-title">运输中</div>
          <div class="stat-value">{{ stats.inTransitOrders }}</div>
          <div class="stat-trend">需重点关注</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-title">待处理告警</div>
          <div class="stat-value" :class="{ 'text-danger': stats.activeAlarms > 0 }">
            {{ stats.activeAlarms }}
          </div>
          <div class="stat-trend" :class="stats.activeAlarms > 0 ? 'stat-trend-down' : 'stat-trend-up'">
            {{ stats.activeAlarms > 0 ? '需要立即处理' : '全部正常' }}
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-title">待复核签收</div>
          <div class="stat-value">{{ stats.pendingSignoffs }}</div>
          <div class="stat-trend">待药师确认</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-title">待处理拒收</div>
          <div class="stat-value">{{ stats.pendingRejections }}</div>
          <div class="stat-trend" :class="stats.pendingRejections > 0 ? 'stat-trend-down' : 'stat-trend-up'">
            {{ stats.pendingRejections > 0 ? '需要质控介入' : '无待处理' }}
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-title">今日完成</div>
          <div class="stat-value">{{ stats.completedToday }}</div>
          <div class="stat-trend stat-trend-up">完成率 95%</div>
        </div>
      </div>
      
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card">
          <div class="card-header">
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-semibold">最近配送单</h2>
              <button class="btn btn-sm btn-secondary" @click="router.push('/orders')">
                查看全部
              </button>
            </div>
          </div>
          <div class="card-body p-0">
            <div v-if="recentOrders.length === 0" class="empty-state">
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
                  <th>状态</th>
                  <th>更新时间</th>
                </tr>
              </thead>
              <tbody>
                <tr 
                  v-for="order in recentOrders" 
                  :key="order.id"
                  class="cursor-pointer hover:bg-gray-50"
                  @click="router.push(`/orders/${order.id}`)"
                >
                  <td class="font-mono text-sm">{{ order.orderNo }}</td>
                  <td>{{ order.pharmacyName }}</td>
                  <td>
                    <span class="badge" :class="getOrderStatusBadgeClass(order.status)">
                      {{ getOrderStatusLabel(order.status) }}
                    </span>
                  </td>
                  <td class="text-sm text-gray-500">{{ formatDateTime(order.updateTime) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        
        <div class="card">
          <div class="card-header">
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-semibold">最近告警</h2>
              <button class="btn btn-sm btn-secondary" @click="router.push('/alarms')">
                查看全部
              </button>
            </div>
          </div>
          <div class="card-body p-0">
            <div v-if="recentAlarms.length === 0" class="empty-state">
              <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <div class="empty-state-title">一切正常</div>
              <div class="empty-state-description">暂无温度告警</div>
            </div>
            <table v-else class="table">
              <thead>
                <tr>
                  <th>类型</th>
                  <th>严重程度</th>
                  <th>状态</th>
                  <th>时间</th>
                </tr>
              </thead>
              <tbody>
                <tr 
                  v-for="alarm in recentAlarms" 
                  :key="alarm.id"
                  class="cursor-pointer hover:bg-gray-50"
                  @click="router.push('/alarms')"
                >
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
                  <td class="text-sm text-gray-500">{{ formatDateTime(alarm.createTime) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
}

.grid-cols-1 {
  grid-template-columns: repeat(1, minmax(0, 1fr));
}

.gap-6 {
  gap: 1.5rem;
}

.flex {
  display: flex;
}

.items-center {
  align-items: center;
}

.justify-between {
  justify-content: space-between;
}

.text-lg {
  font-size: 1.125rem;
}

.font-semibold {
  font-weight: 600;
}

.text-sm {
  font-size: 0.875rem;
}

.text-danger {
  color: var(--color-danger);
}

.hover\:bg-gray-50:hover {
  background-color: var(--color-bg-tertiary);
}

.p-0 {
  padding: 0;
}

.cursor-pointer {
  cursor: pointer;
}

.font-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

@media (min-width: 1024px) {
  .lg\:grid-cols-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
