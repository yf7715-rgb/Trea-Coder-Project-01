<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { deliveryOrderService, drugBatchService, temperatureNodeService, routeStatusService, temperatureAlarmService, signOffReviewService, rejectionReasonService, qualityControlService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDate, formatDateTime, getOrderStatusLabel, getOrderStatusBadgeClass, getRouteStatusLabel, getTemperatureStatusClass, getTemperatureStatusLabel, getAlarmSeverityLabel, getAlarmSeverityBadgeClass, getAlarmStatusBadgeClass, getAlarmStatusLabel, getSignOffStatusLabel, getSignOffStatusBadgeClass, getRejectionTypeLabel, getRejectionStatusLabel, getRejectionStatusBadgeClass, getQCStatusLabel, getQCStatusBadgeClass, getQCDecisionLabel, formatAddress } from '@/utils'
import type { DeliveryOrder, DrugBatch, TemperatureNode, RouteStatus, TemperatureAlarm, SignOffReview, RejectionReason, QualityControl } from '@/types'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const orderId = computed(() => route.params.id as string)

const order = ref<DeliveryOrder | null>(null)
const batches = ref<DrugBatch[]>([])
const temperatures = ref<TemperatureNode[]>([])
const routes = ref<RouteStatus[]>([])
const alarms = ref<TemperatureAlarm[]>([])
const signOffs = ref<SignOffReview[]>([])
const rejections = ref<RejectionReason[]>([])
const qualityControls = ref<QualityControl[]>([])
const loading = ref(true)
const activeTab = ref('basic')

const tabs = [
  { key: 'basic', label: '基本信息' },
  { key: 'batches', label: '药品批次' },
  { key: 'temperature', label: '温度监控' },
  { key: 'route', label: '路线追踪' },
  { key: 'alarms', label: '异常告警' },
  { key: 'signoff', label: '签收复核' }
]

const loadData = async () => {
  loading.value = true
  try {
    const [orderRes, batchesRes, tempRes, routeRes, alarmRes, signRes, rejectRes, qcRes] = await Promise.all([
      deliveryOrderService.get(orderId.value),
      drugBatchService.list({ orderId: orderId.value }),
      temperatureNodeService.list({ orderId: orderId.value }),
      routeStatusService.list({ orderId: orderId.value }),
      temperatureAlarmService.list({ orderId: orderId.value }),
      signOffReviewService.list({ orderId: orderId.value }),
      rejectionReasonService.list({ orderId: orderId.value }),
      qualityControlService.list({ orderId: orderId.value })
    ])
    
    order.value = orderRes.data
    batches.value = batchesRes.data.items
    temperatures.value = tempRes.data
    routes.value = routeRes.data
    alarms.value = alarmRes.data.items
    signOffs.value = signRes.data.items
    rejections.value = rejectRes.data.items
    qualityControls.value = qcRes.data.items
  } catch (error) {
    appStore.showNotification('error', '加载数据失败')
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.push('/orders')
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="page-container">
    <div v-if="loading" class="page-loading">
      <div class="loading-spinner"></div>
    </div>
    
    <template v-else-if="order">
      <div class="page-header">
        <div class="flex items-center gap-4">
          <button class="btn btn-secondary" @click="goBack">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m15 18-6-6 6-6" />
            </svg>
            返回
          </button>
          <div>
            <h1 class="page-title">{{ order.orderNo }}</h1>
            <p class="page-subtitle">配送单详情</p>
          </div>
          <span class="badge" :class="getOrderStatusBadgeClass(order.status)">
            {{ getOrderStatusLabel(order.status) }}
          </span>
        </div>
        <div class="flex gap-2">
          <button v-if="order.status === 'in_transit'" class="btn btn-primary">
            标记已送达
          </button>
          <button v-if="order.status === 'delivered'" class="btn btn-primary">
            签收复核
          </button>
        </div>
      </div>
      
      <div class="card mb-4">
        <div class="flex border-b">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="px-6 py-3 font-medium text-sm border-b-2 transition-colors"
            :class="activeTab === tab.key ? 'border-teal-600 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
      
      <div v-if="activeTab === 'basic'" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">配送信息</h3>
          </div>
          <div class="card-body space-y-4">
            <div class="flex justify-between">
              <span class="text-gray-500">收货药房</span>
              <span class="font-medium">{{ order.pharmacyName }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">收货地址</span>
              <span class="font-medium text-right max-w-xs">{{ formatAddress(order.pharmacyAddress) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">发货仓库</span>
              <span class="font-medium">{{ order.warehouseName }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">发货地址</span>
              <span class="font-medium text-right max-w-xs">{{ formatAddress(order.warehouseAddress) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">配送日期</span>
              <span class="font-medium">{{ formatDate(order.deliveryDate) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">配送时段</span>
              <span class="font-medium">{{ order.deliveryTime }}</span>
            </div>
          </div>
        </div>
        
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">执行信息</h3>
          </div>
          <div class="card-body space-y-4">
            <div class="flex justify-between">
              <span class="text-gray-500">司机</span>
              <span class="font-medium">{{ order.driverName }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">车牌号</span>
              <span class="font-medium">{{ order.vehicleNo }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">药品总数量</span>
              <span class="font-medium">{{ order.totalQuantity }} 件</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">温度要求</span>
              <span class="font-medium">{{ order.temperatureRange.min }} ~ {{ order.temperatureRange.max }} ℃</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">告警次数</span>
              <span class="font-medium" :class="order.alarmCount > 0 ? 'text-red-600' : ''">
                {{ order.alarmCount }} 次
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">创建时间</span>
              <span class="font-medium">{{ formatDateTime(order.createTime) }}</span>
            </div>
          </div>
        </div>
        
        <div v-if="order.description" class="card lg:col-span-2">
          <div class="card-header">
            <h3 class="text-lg font-semibold">备注</h3>
          </div>
          <div class="card-body">
            <p class="text-gray-700">{{ order.description }}</p>
          </div>
        </div>
      </div>
      
      <div v-if="activeTab === 'batches'">
        <div class="card">
          <div v-if="batches.length === 0" class="empty-state">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M12 4v16" />
              <path d="M3 10h18" />
              <path d="M3 16h18" />
            </svg>
            <div class="empty-state-title">暂无药品批次</div>
            <div class="empty-state-description">该配送单尚未添加药品批次</div>
          </div>
          <table v-else class="table">
            <thead>
              <tr>
                <th>批次号</th>
                <th>药品名称</th>
                <th>药品编码</th>
                <th>生产厂家</th>
                <th>规格</th>
                <th>数量</th>
                <th>生产日期</th>
                <th>有效期</th>
                <th>储存条件</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="batch in batches" :key="batch.id">
                <td class="font-mono text-sm">{{ batch.batchNo }}</td>
                <td>{{ batch.drugName }}</td>
                <td class="font-mono text-sm">{{ batch.drugCode }}</td>
                <td>{{ batch.manufacturer }}</td>
                <td>{{ batch.specification }}</td>
                <td>{{ batch.quantity }} {{ batch.unit }}</td>
                <td>{{ formatDate(batch.productionDate) }}</td>
                <td>{{ formatDate(batch.expiryDate) }}</td>
                <td>{{ batch.storageCondition }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      
      <div v-if="activeTab === 'temperature'">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">温度监控记录</h3>
            <span class="text-sm text-gray-500">要求范围: {{ order.temperatureRange.min }} ~ {{ order.temperatureRange.max }} ℃</span>
          </div>
          <div v-if="temperatures.length === 0" class="empty-state">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
            </svg>
            <div class="empty-state-title">暂无温度数据</div>
            <div class="empty-state-description">该配送单尚未记录温度数据</div>
          </div>
          <table v-else class="table">
            <thead>
              <tr>
                <th>时间</th>
                <th>温度</th>
                <th>状态</th>
                <th>传感器</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="temp in temperatures" :key="temp.id">
                <td>{{ formatDateTime(temp.timestamp) }}</td>
                <td :class="temp.status !== 'normal' ? 'text-red-600 font-semibold' : ''">
                  {{ temp.temperature }} ℃
                </td>
                <td>
                  <span class="badge" :class="getTemperatureStatusClass(temp.status)">
                    {{ getTemperatureStatusLabel(temp.status) }}
                  </span>
                </td>
                <td>{{ temp.sensorId || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      
      <div v-if="activeTab === 'route'">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">路线追踪</h3>
          </div>
          <div v-if="routes.length === 0" class="empty-state">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 3.2c-.78-.42-1.77-.18-2.2.6-.42.78-.18 1.77.6 2.2L8 11l-3.5 3.5C3 16 2.5 18 3 19c1 .5 3 0 4.5-1.5L13 16l5.2 4.8c.78.42 1.77.18 2.2-.6.42-.78.18-1.77-.6-2.2z" />
            </svg>
            <div class="empty-state-title">暂无路线数据</div>
            <div class="empty-state-description">该配送单尚未开始运输</div>
          </div>
          <div v-else class="status-timeline p-6">
            <div v-for="(r, index) in [...routes].reverse()" :key="r.id" class="timeline-item" :class="{ inactive: false }">
              <div class="timeline-time">{{ formatDateTime(r.timestamp) }}</div>
              <div class="timeline-title">
                <span class="badge badge-info mr-2">{{ getRouteStatusLabel(r.status) }}</span>
                {{ r.location }}
              </div>
              <div class="timeline-description">
                {{ r.description }}
                <span v-if="r.operatorName" class="text-gray-500 ml-2">
                  - 操作人: {{ r.operatorName }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div v-if="activeTab === 'alarms'">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">超温告警</h3>
          </div>
          <div v-if="alarms.length === 0" class="empty-state">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            <div class="empty-state-title">一切正常</div>
            <div class="empty-state-description">该配送单暂无温度告警</div>
          </div>
          <table v-else class="table">
            <thead>
              <tr>
                <th>类型</th>
                <th>严重程度</th>
                <th>状态</th>
                <th>告警温度</th>
                <th>开始时间</th>
                <th>持续时长</th>
                <th>处理人</th>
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
                <td>{{ formatDateTime(alarm.startTime) }}</td>
                <td>{{ alarm.duration ? alarm.duration + ' 分钟' : '-' }}</td>
                <td>{{ alarm.resolvedUserName || alarm.acknowledgeUserName || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      
      <div v-if="activeTab === 'signoff'">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold">签收复核记录</h3>
            </div>
            <div v-if="signOffs.length === 0" class="empty-state">
              <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <div class="empty-state-title">暂无签收记录</div>
              <div class="empty-state-description">等待收货药师进行签收复核</div>
            </div>
            <div v-else class="p-6 space-y-4">
              <div v-for="sign in signOffs" :key="sign.id" class="border rounded-lg p-4">
                <div class="flex justify-between items-start mb-2">
                  <span class="badge" :class="getSignOffStatusBadgeClass(sign.status)">
                    {{ getSignOffStatusLabel(sign.status) }}
                  </span>
                  <span class="text-sm text-gray-500">{{ formatDateTime(sign.createTime) }}</span>
                </div>
                <div class="text-sm text-gray-600 mb-2">
                  复核人: <span class="font-medium">{{ sign.reviewerName }}</span>
                </div>
                <div class="flex gap-4 text-sm mb-2">
                  <span :class="sign.temperatureExceptions ? 'text-red-600' : 'text-green-600'">
                    {{ sign.temperatureExceptions ? '温度异常' : '温度正常' }}
                  </span>
                  <span :class="sign.packagingIntact ? 'text-green-600' : 'text-red-600'">
                    {{ sign.packagingIntact ? '包装完好' : '包装破损' }}
                  </span>
                  <span :class="sign.documentationComplete ? 'text-green-600' : 'text-red-600'">
                    {{ sign.documentationComplete ? '单据齐全' : '单据不全' }}
                  </span>
                </div>
                <p v-if="sign.comments" class="text-sm text-gray-700 mt-2">
                  备注: {{ sign.comments }}
                </p>
              </div>
            </div>
          </div>
          
          <div class="space-y-6">
            <div class="card">
              <div class="card-header">
                <h3 class="text-lg font-semibold">拒收原因</h3>
              </div>
              <div v-if="rejections.length === 0" class="empty-state">
                <div class="empty-state-title">无拒收记录</div>
              </div>
              <div v-else class="p-6 space-y-4">
                <div v-for="reject in rejections" :key="reject.id" class="border rounded-lg p-4">
                  <div class="flex justify-between items-start mb-2">
                    <span class="badge" :class="getRejectionStatusBadgeClass(reject.status)">
                      {{ getRejectionStatusLabel(reject.status) }}
                    </span>
                    <span class="text-sm text-gray-500">{{ formatDateTime(reject.reportTime) }}</span>
                  </div>
                  <div class="text-sm mb-2">
                    <span class="badge badge-danger mr-2">{{ getRejectionTypeLabel(reject.type) }}</span>
                    <span class="text-gray-600">报告人: {{ reject.reporterName }}</span>
                  </div>
                  <p class="text-sm text-gray-700">{{ reject.description }}</p>
                  <div v-if="reject.handlerName" class="mt-2 text-sm text-gray-500">
                    处理人: {{ reject.handlerName }}
                  </div>
                </div>
              </div>
            </div>
            
            <div class="card">
              <div class="card-header">
                <h3 class="text-lg font-semibold">质控处理</h3>
              </div>
              <div v-if="qualityControls.length === 0" class="empty-state">
                <div class="empty-state-title">无质控记录</div>
              </div>
              <div v-else class="p-6 space-y-4">
                <div v-for="qc in qualityControls" :key="qc.id" class="border rounded-lg p-4">
                  <div class="flex justify-between items-start mb-2">
                    <span class="badge" :class="getQCStatusBadgeClass(qc.status)">
                      {{ getQCStatusLabel(qc.status) }}
                    </span>
                    <span class="text-sm text-gray-500">{{ formatDateTime(qc.createTime) }}</span>
                  </div>
                  <div v-if="qc.decision" class="text-sm mb-2">
                    <span class="badge badge-info">{{ getQCDecisionLabel(qc.decision) }}</span>
                  </div>
                  <p v-if="qc.investigationFindings" class="text-sm text-gray-700 mb-2">
                    调查结果: {{ qc.investigationFindings }}
                  </p>
                  <p v-if="qc.decisionComments" class="text-sm text-gray-700">
                    处理意见: {{ qc.decisionComments }}
                  </p>
                  <div v-if="qc.investigatorName" class="mt-2 text-sm text-gray-500">
                    调查人: {{ qc.investigatorName }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mb-4 {
  margin-bottom: 1rem;
}

.flex {
  display: flex;
}

.gap-2 {
  gap: 0.5rem;
}

.gap-4 {
  gap: 1rem;
}

.gap-6 {
  gap: 1.5rem;
}

.items-center {
  align-items: center;
}

.justify-between {
  justify-content: space-between;
}

.text-right {
  text-align: right;
}

.max-w-xs {
  max-width: 20rem;
}

.space-y-4 {
  margin-top: 1rem;
}

.space-y-4 > * + * {
  margin-top: 1rem;
}

.space-y-6 {
  margin-top: 1.5rem;
}

.space-y-6 > * + * {
  margin-top: 1.5rem;
}

.mt-2 {
  margin-top: 0.5rem;
}

.mb-2 {
  margin-bottom: 0.5rem;
}

.grid {
  display: grid;
}

.grid-cols-1 {
  grid-template-columns: repeat(1, minmax(0, 1fr));
}

.text-lg {
  font-size: 1.125rem;
}

.font-semibold {
  font-weight: 600;
}

.font-medium {
  font-weight: 500;
}

.text-gray-500 {
  color: var(--color-text-muted);
}

.text-gray-600 {
  color: var(--color-text-secondary);
}

.text-gray-700 {
  color: var(--color-text-primary);
}

.text-teal-600 {
  color: var(--color-primary);
}

.text-red-600 {
  color: var(--color-danger);
}

.text-green-600 {
  color: var(--color-success);
}

.hover\:text-gray-700:hover {
  color: var(--color-text-primary);
}

.border {
  border: 1px solid var(--color-border);
}

.border-b {
  border-bottom: 1px solid var(--color-border);
}

.rounded-lg {
  border-radius: var(--radius-lg);
}

.p-4 {
  padding: 1rem;
}

.p-6 {
  padding: 1.5rem;
}

.px-6 {
  padding-left: 1.5rem;
  padding-right: 1.5rem;
}

.py-3 {
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}

.font-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.text-sm {
  font-size: 0.875rem;
}

.mr-2 {
  margin-right: 0.5rem;
}

.ml-2 {
  margin-left: 0.5rem;
}

.w-4 {
  width: 1rem;
}

.h-4 {
  height: 1rem;
}

.border-b-2 {
  border-bottom-width: 2px;
}

.border-transparent {
  border-color: transparent;
}

.border-teal-600 {
  border-color: var(--color-primary);
}

.transition-colors {
  transition: color var(--transition-fast);
}

.lg\:col-span-2 {
  grid-column: span 2 / span 2;
}

@media (min-width: 1024px) {
  .lg\:grid-cols-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
