<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 
  deliveryOrderService, 
  drugBatchService, 
  temperatureNodeService, 
  routeStatusService, 
  signOffReviewService, 
  rejectionReasonService, 
  qualityControlService,
  userService,
  dataService
} from '@/services'
import { useAppStore } from '@/stores/app'
import { 
  formatDate, 
  formatDateTime, 
  getOrderStatusLabel, 
  getOrderStatusBadgeClass, 
  getRouteStatusLabel, 
  getTemperatureStatusClass, 
  getTemperatureStatusLabel, 
  getAlarmSeverityLabel, 
  getAlarmSeverityBadgeClass, 
  getAlarmStatusBadgeClass, 
  getAlarmStatusLabel, 
  getSignOffStatusLabel, 
  getSignOffStatusBadgeClass, 
  getRejectionTypeLabel, 
  getRejectionStatusLabel, 
  getRejectionStatusBadgeClass, 
  getQCStatusLabel, 
  getQCStatusBadgeClass, 
  getQCDecisionLabel, 
  formatAddress 
} from '@/utils'
import type { 
  DeliveryOrder, 
  DrugBatch, 
  TemperatureNode, 
  RouteStatus, 
  TemperatureAlarm, 
  SignOffReview, 
  RejectionReason, 
  QualityControl,
  User
} from '@/types'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const orderId = computed(() => route.params.id as string)

const order = ref<DeliveryOrder | null>(null)
const batches = ref<DrugBatch[]>([])
const temperatures = ref<TemperatureNode[]>([])
const routes = ref<RouteStatus[]>([])
const signOffs = ref<SignOffReview[]>([])
const rejections = ref<RejectionReason[]>([])
const qualityControls = ref<QualityControl[]>([])
const loading = ref(true)
const activeTab = ref('basic')
const currentUser = ref<User | null>(null)

const showDeliveredModal = ref(false)
const showSignOffModal = ref(false)
const showRejectionModal = ref(false)
const showQCModal = ref(false)
const showInvestigateModal = ref(false)
const showDecisionModal = ref(false)

const signOffForm = ref({
  temperatureExceptions: false,
  packagingIntact: true,
  documentationComplete: true,
  comments: ''
})

const rejectionForm = ref({
  type: 'temperature_issue' as RejectionReason['type'],
  description: ''
})

const qcForm = ref({
  investigationFindings: ''
})

const decisionForm = ref({
  decision: 'return_to_warehouse' as QualityControl['decision'],
  decisionComments: ''
})

const pendingSignOff = ref<SignOffReview | null>(null)

const tabs = [
  { key: 'basic', label: '基本信息' },
  { key: 'batches', label: '药品批次' },
  { key: 'temperature', label: '温度监控' },
  { key: 'route', label: '路线追踪' },
  { key: 'alarms', label: '异常告警' },
  { key: 'signoff', label: '签收复核' }
]

const hasPendingSignOff = computed(() => {
  return signOffs.value.some(s => s.status === 'pending')
})

const hasPendingRejection = computed(() => {
  return rejections.value.some(r => r.status === 'pending')
})

const hasPendingQC = computed(() => {
  return qualityControls.value.some(q => q.status === 'pending')
})

const canShowSignOffButton = computed(() => {
  return order.value?.status === 'delivered' && !hasPendingSignOff.value && signOffs.value.length === 0
})

const loadData = async () => {
  loading.value = true
  try {
    const usersRes = await userService.list()
    currentUser.value = usersRes.data[0]
    
    const [orderRes, batchesRes, tempRes, routeRes, signRes, rejectRes, qcRes] = await Promise.all([
      deliveryOrderService.get(orderId.value),
      drugBatchService.list({ orderId: orderId.value }),
      temperatureNodeService.list({ orderId: orderId.value }),
      routeStatusService.list({ orderId: orderId.value }),
      signOffReviewService.list({ orderId: orderId.value }),
      rejectionReasonService.list({ orderId: orderId.value }),
      qualityControlService.list({ orderId: orderId.value })
    ])
    
    order.value = orderRes.data
    batches.value = batchesRes.data.items
    temperatures.value = tempRes.data
    routes.value = routeRes.data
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

const openDeliveredModal = () => {
  showDeliveredModal.value = true
}

const closeDeliveredModal = () => {
  showDeliveredModal.value = false
}

const markAsDelivered = async () => {
  if (!order.value || !currentUser.value) return
  
  try {
    await routeStatusService.create({
      orderId: order.value.id,
      status: 'delivered',
      location: order.value.pharmacyName,
      timestamp: new Date().toISOString(),
      description: '货物已送达目的地，等待签收',
      operatorId: currentUser.value.id,
      operatorName: currentUser.value.name
    })
    
    await deliveryOrderService.updateStatus(order.value.id, 'delivered')
    
    await signOffReviewService.create({
      orderId: order.value.id,
      status: 'pending',
      reviewerId: currentUser.value.id,
      reviewerName: currentUser.value.name
    })
    
    appStore.showNotification('success', '已标记为已送达，等待签收复核')
    closeDeliveredModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const openSignOffModal = () => {
  showSignOffModal.value = true
  signOffForm.value = {
    temperatureExceptions: false,
    packagingIntact: true,
    documentationComplete: true,
    comments: ''
  }
}

const closeSignOffModal = () => {
  showSignOffModal.value = false
}

const approveSignOff = async () => {
  const pendingReview = signOffs.value.find(s => s.status === 'pending')
  if (!pendingReview || !order.value || !currentUser.value) return
  
  try {
    await signOffReviewService.approve(pendingReview.id, signOffForm.value.comments)
    
    await deliveryOrderService.updateStatus(order.value.id, 'completed')
    
    await routeStatusService.create({
      orderId: order.value.id,
      status: 'delivered',
      location: order.value.pharmacyName,
      timestamp: new Date().toISOString(),
      description: '签收复核通过，配送完成',
      operatorId: currentUser.value.id,
      operatorName: currentUser.value.name
    })
    
    appStore.showNotification('success', '签收复核通过，配送已完成')
    closeSignOffModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const rejectSignOff = async () => {
  pendingSignOff.value = signOffs.value.find(s => s.status === 'pending') || null
  if (!pendingSignOff.value) return
  
  closeSignOffModal()
  showRejectionModal.value = true
  rejectionForm.value = {
    type: 'temperature_issue',
    description: ''
  }
}

const closeRejectionModal = () => {
  showRejectionModal.value = false
  pendingSignOff.value = null
}

const submitRejection = async () => {
  if (!pendingSignOff.value || !order.value || !currentUser.value) return
  
  try {
    await signOffReviewService.reject(pendingSignOff.value.id, rejectionForm.value.description)
    
    await deliveryOrderService.updateStatus(order.value.id, 'rejected')
    
    const rejectionRes = await rejectionReasonService.create({
      orderId: order.value.id,
      type: rejectionForm.value.type,
      description: rejectionForm.value.description,
      reportedBy: currentUser.value.id,
      reporterName: currentUser.value.name,
      status: 'pending'
    })
    
    await qualityControlService.create({
      orderId: order.value.id,
      rejectionReasonId: rejectionRes.data.id,
      status: 'pending'
    })
    
    await routeStatusService.create({
      orderId: order.value.id,
      status: 'delivered',
      location: order.value.pharmacyName,
      timestamp: new Date().toISOString(),
      description: `拒收，原因：${rejectionForm.value.description}`,
      operatorId: currentUser.value.id,
      operatorName: currentUser.value.name
    })
    
    appStore.showNotification('success', '已拒收并创建质控处理任务')
    closeRejectionModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const openInvestigateModal = (qc: QualityControl) => {
  showInvestigateModal.value = true
  qcForm.value = {
    investigationFindings: qc.investigationFindings || ''
  }
}

const closeInvestigateModal = () => {
  showInvestigateModal.value = false
}

const submitInvestigation = async () => {
  const pending = qualityControls.value.find(q => q.status === 'pending' || q.status === 'under_review')
  if (!pending || !currentUser.value) return
  
  try {
    await qualityControlService.investigate(
      pending.id,
      currentUser.value.id,
      currentUser.value.name,
      qcForm.value.investigationFindings
    )
    
    appStore.showNotification('success', '调查结果已提交')
    closeInvestigateModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const openDecisionModal = () => {
  showDecisionModal.value = true
  decisionForm.value = {
    decision: 'return_to_warehouse',
    decisionComments: ''
  }
}

const closeDecisionModal = () => {
  showDecisionModal.value = false
}

const submitDecision = async () => {
  const underReview = qualityControls.value.find(q => q.status === 'under_review')
  if (!underReview || !currentUser.value || !order.value) return
  
  try {
    await qualityControlService.makeDecision(
      underReview.id,
      decisionForm.value.decision,
      decisionForm.value.decisionComments
    )
    
    const pendingRejection = rejections.value.find(r => r.status === 'pending')
    if (pendingRejection) {
      await rejectionReasonService.handle(
        pendingRejection.id,
        currentUser.value.id,
        currentUser.value.name,
        decisionForm.value.decisionComments
      )
    }
    
    await deliveryOrderService.updateStatus(order.value.id, 'completed')
    
    appStore.showNotification('success', '质控处理决策已提交')
    closeDecisionModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const handlePendingSignOff = (signOff: SignOffReview) => {
  pendingSignOff.value = signOff
  openSignOffModal()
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
          <button 
            v-if="order.status === 'in_transit'" 
            class="btn btn-primary"
            @click="openDeliveredModal"
          >
            标记已送达
          </button>
          <button 
            v-if="canShowSignOffButton" 
            class="btn btn-primary"
            @click="openSignOffModal"
          >
            开始签收复核
          </button>
        </div>
      </div>
      
      <div class="card mb-4">
        <div class="flex border-b overflow-x-auto">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="px-6 py-3 font-medium text-sm border-b-2 transition-colors whitespace-nowrap"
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
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">药品批次</h3>
          </div>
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
          <div v-else class="overflow-x-auto">
            <table class="table min-w-full">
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
          <div v-else class="overflow-x-auto">
            <table class="table min-w-full">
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
          <div v-if="temperatures.filter(t => t.status !== 'normal').length === 0" class="empty-state">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            <div class="empty-state-title">一切正常</div>
            <div class="empty-state-description">该配送单暂无温度异常</div>
          </div>
          <div v-else class="overflow-x-auto">
            <table class="table min-w-full">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>温度</th>
                  <th>状态</th>
                  <th>传感器</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="temp in temperatures.filter(t => t.status !== 'normal')" :key="temp.id">
                  <td>{{ formatDateTime(temp.timestamp) }}</td>
                  <td class="text-red-600 font-semibold">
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
              <div class="empty-state-description">
                <template v-if="order.status === 'delivered'">
                  点击右上角按钮开始签收复核
                </template>
                <template v-else>
                  等待货物送达后进行签收复核
                </template>
              </div>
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
                <div class="flex flex-wrap gap-4 text-sm mb-2">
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
                <div v-if="sign.status === 'pending'" class="mt-3">
                  <button class="btn btn-primary btn-sm mr-2" @click="handlePendingSignOff(sign)">
                    处理签收
                  </button>
                </div>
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
                  <div v-if="reject.handlingComments" class="mt-1 text-sm text-gray-600">
                    处理意见: {{ reject.handlingComments }}
                  </div>
                </div>
              </div>
            </div>
            
            <div class="card">
              <div class="card-header flex justify-between items-center">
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
                  <div class="mt-3 flex gap-2">
                    <button 
                      v-if="qc.status === 'pending'" 
                      class="btn btn-primary btn-sm"
                      @click="openInvestigateModal(qc)"
                    >
                      开始调查
                    </button>
                    <button 
                      v-if="qc.status === 'under_review'" 
                      class="btn btn-primary btn-sm"
                      @click="openDecisionModal"
                    >
                      提交决策
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
    
    <div v-if="showDeliveredModal" class="modal-overlay" @click.self="closeDeliveredModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="text-lg font-semibold">标记已送达</h3>
        </div>
        <div class="modal-body">
          <p class="text-gray-600">确认将此配送单标记为已送达？送达后将自动创建签收复核任务。</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeDeliveredModal">取消</button>
          <button class="btn btn-primary" @click="markAsDelivered">确认送达</button>
        </div>
      </div>
    </div>
    
    <div v-if="showSignOffModal" class="modal-overlay" @click.self="closeSignOffModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="text-lg font-semibold">签收复核</h3>
        </div>
        <div class="modal-body space-y-4">
          <div class="space-y-3">
            <label class="flex items-center gap-3">
              <input type="checkbox" v-model="signOffForm.temperatureExceptions" class="w-4 h-4" />
              <span>存在温度异常</span>
            </label>
            <label class="flex items-center gap-3">
              <input type="checkbox" v-model="signOffForm.packagingIntact" class="w-4 h-4" />
              <span>包装完好</span>
            </label>
            <label class="flex items-center gap-3">
              <input type="checkbox" v-model="signOffForm.documentationComplete" class="w-4 h-4" />
              <span>单据齐全</span>
            </label>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">备注</label>
            <textarea 
              v-model="signOffForm.comments" 
              class="form-input h-24" 
              placeholder="请输入签收复核备注..."
            ></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeSignOffModal">取消</button>
          <button class="btn btn-danger" @click="rejectSignOff">拒收</button>
          <button class="btn btn-success" @click="approveSignOff">通过签收</button>
        </div>
      </div>
    </div>
    
    <div v-if="showRejectionModal" class="modal-overlay" @click.self="closeRejectionModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="text-lg font-semibold">填写拒收原因</h3>
        </div>
        <div class="modal-body space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">拒收类型</label>
            <select v-model="rejectionForm.type" class="form-input">
              <option value="temperature_issue">温度问题</option>
              <option value="packaging_damage">包装破损</option>
              <option value="drug_damage">药品损坏</option>
              <option value="wrong_drug">药品错误</option>
              <option value="wrong_quantity">数量错误</option>
              <option value="expired">过期</option>
              <option value="other">其他</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">详细描述</label>
            <textarea 
              v-model="rejectionForm.description" 
              class="form-input h-32" 
              placeholder="请详细描述拒收原因..."
              required
            ></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeRejectionModal">取消</button>
          <button class="btn btn-danger" @click="submitRejection">确认拒收</button>
        </div>
      </div>
    </div>
    
    <div v-if="showInvestigateModal" class="modal-overlay" @click.self="closeInvestigateModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="text-lg font-semibold">质控调查</h3>
        </div>
        <div class="modal-body">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">调查发现</label>
            <textarea 
              v-model="qcForm.investigationFindings" 
              class="form-input h-40" 
              placeholder="请记录调查发现和评估结果..."
              required
            ></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeInvestigateModal">取消</button>
          <button class="btn btn-primary" @click="submitInvestigation">提交调查</button>
        </div>
      </div>
    </div>
    
    <div v-if="showDecisionModal" class="modal-overlay" @click.self="closeDecisionModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="text-lg font-semibold">质控决策</h3>
        </div>
        <div class="modal-body space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">处置决策</label>
            <select v-model="decisionForm.decision" class="form-input">
              <option value="return_to_warehouse">退回仓库</option>
              <option value="destroy">销毁处理</option>
              <option value="use_as_is">继续使用</option>
              <option value="further_testing">进一步检测</option>
              <option value="return_to_supplier">退回供应商</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">决策说明</label>
            <textarea 
              v-model="decisionForm.decisionComments" 
              class="form-input h-32" 
              placeholder="请输入决策说明..."
              required
            ></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeDecisionModal">取消</button>
          <button class="btn btn-primary" @click="submitDecision">提交决策</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mb-4 { margin-bottom: 1rem; }
.flex { display: flex; }
.gap-2 { gap: 0.5rem; }
.gap-3 { gap: 0.75rem; }
.gap-4 { gap: 1rem; }
.gap-6 { gap: 1.5rem; }
.items-center { align-items: center; }
.justify-between { justify-content: space-between; }
.text-right { text-align: right; }
.max-w-xs { max-width: 20rem; }
.space-y-4 > * + * { margin-top: 1rem; }
.space-y-3 > * + * { margin-top: 0.75rem; }
.mt-1 { margin-top: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }
.mt-3 { margin-top: 0.75rem; }
.mr-2 { margin-right: 0.5rem; }
.ml-2 { margin-left: 0.5rem; }
.mb-1 { margin-bottom: 0.25rem; }
.mb-2 { margin-bottom: 0.5rem; }
.grid { display: grid; }
.grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
.text-lg { font-size: 1.125rem; }
.font-semibold { font-weight: 600; }
.font-medium { font-weight: 500; }
.text-sm { font-size: 0.875rem; }
.text-gray-500 { color: var(--color-text-muted); }
.text-gray-600 { color: var(--color-text-secondary); }
.text-gray-700 { color: var(--color-text-primary); }
.text-teal-600 { color: var(--color-primary); }
.text-red-600 { color: var(--color-danger); }
.text-green-600 { color: var(--color-success); }
.hover\:text-gray-700:hover { color: var(--color-text-primary); }
.border { border: 1px solid var(--color-border); }
.border-b { border-bottom: 1px solid var(--color-border); }
.rounded-lg { border-radius: var(--radius-lg); }
.p-4 { padding: 1rem; }
.p-6 { padding: 1.5rem; }
.px-6 { padding-left: 1.5rem; padding-right: 1.5rem; }
.py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
.font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
.whitespace-nowrap { white-space: nowrap; }
.overflow-x-auto { overflow-x: auto; }
.min-w-full { min-width: 100%; }
.w-4 { width: 1rem; }
.w-4\.h-4 { width: 1rem; height: 1rem; }
.h-4 { height: 1rem; }
.h-24 { height: 6rem; }
.h-32 { height: 8rem; }
.h-40 { height: 10rem; }
.block { display: block; }
.flex-wrap { flex-wrap: wrap; }
.justify-end { justify-content: flex-end; }

@media (min-width: 1024px) {
  .lg\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .lg\:col-span-2 { grid-column: span 2 / span 2; }
}
</style>
