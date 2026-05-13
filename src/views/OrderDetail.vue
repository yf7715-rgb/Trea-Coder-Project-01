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
  temperatureAlarmService,
  userService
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
  formatAddress,
  getAlarmTypeLabel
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
const alarms = ref<TemperatureAlarm[]>([])
const loading = ref(true)
const activeTab = ref('basic')
const currentUser = ref<User | null>(null)

const showDeliveredModal = ref(false)
const showSignOffModal = ref(false)
const showRejectionModal = ref(false)
const showInvestigateModal = ref(false)
const showDecisionModal = ref(false)
const showAlarmDetail = ref(false)
const selectedAlarm = ref<TemperatureAlarm | null>(null)
const resolveForm = ref({ resolution: '' })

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

const validationErrors = ref<Record<string, string>>({})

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

const pendingSignOffItem = computed(() => {
  return signOffs.value.find(s => s.status === 'pending') || null
})

const canShowSignOffButton = computed(() => {
  return order.value?.status === 'delivered' && hasPendingSignOff.value
})

const pendingQCItem = computed(() => {
  return qualityControls.value.find(q => q.status === 'pending' || q.status === 'under_review') || null
})

const activeAlarms = computed(() => {
  return alarms.value.filter(a => a.status === 'active' || a.status === 'acknowledged')
})

const resolvedAlarms = computed(() => {
  return alarms.value.filter(a => a.status === 'resolved')
})

const loadData = async () => {
  loading.value = true
  try {
    const usersRes = await userService.list()
    currentUser.value = usersRes.data[0]
    
    const [orderRes, batchesRes, tempRes, routeRes, signRes, rejectRes, qcRes, alarmRes] = await Promise.all([
      deliveryOrderService.get(orderId.value),
      drugBatchService.list({ orderId: orderId.value }),
      temperatureNodeService.list({ orderId: orderId.value }),
      routeStatusService.list({ orderId: orderId.value }),
      signOffReviewService.list({ orderId: orderId.value }),
      rejectionReasonService.list({ orderId: orderId.value }),
      qualityControlService.list({ orderId: orderId.value }),
      temperatureAlarmService.list({ orderId: orderId.value })
    ])
    
    order.value = orderRes.data
    batches.value = batchesRes.data.items
    temperatures.value = tempRes.data
    routes.value = routeRes.data
    signOffs.value = signRes.data.items
    rejections.value = rejectRes.data.items
    qualityControls.value = qcRes.data.items
    alarms.value = alarmRes.data.items
  } catch (error) {
    appStore.showNotification('error', '加载数据失败')
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.push('/orders')
}

const clearValidation = () => {
  validationErrors.value = {}
}

const validateRejectionForm = (): boolean => {
  clearValidation()
  let valid = true
  
  if (!rejectionForm.value.description.trim()) {
    validationErrors.value.rejectionDescription = '请输入拒收原因描述'
    valid = false
  }
  
  return valid
}

const validateInvestigationForm = (): boolean => {
  clearValidation()
  let valid = true
  
  if (!qcForm.value.investigationFindings.trim()) {
    validationErrors.value.investigationFindings = '请输入调查发现'
    valid = false
  }
  
  return valid
}

const validateDecisionForm = (): boolean => {
  clearValidation()
  let valid = true
  
  if (!decisionForm.value.decisionComments.trim()) {
    validationErrors.value.decisionComments = '请输入决策说明'
    valid = false
  }
  
  return valid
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
  clearValidation()
  if (pendingSignOffItem.value) {
    signOffForm.value = {
      temperatureExceptions: pendingSignOffItem.value.temperatureExceptions ?? false,
      packagingIntact: pendingSignOffItem.value.packagingIntact ?? true,
      documentationComplete: pendingSignOffItem.value.documentationComplete ?? true,
      comments: pendingSignOffItem.value.comments || ''
    }
  } else {
    signOffForm.value = {
      temperatureExceptions: false,
      packagingIntact: true,
      documentationComplete: true,
      comments: ''
    }
  }
  showSignOffModal.value = true
}

const closeSignOffModal = () => {
  showSignOffModal.value = false
}

const approveSignOff = async () => {
  if (!pendingSignOffItem.value || !order.value || !currentUser.value) return
  
  try {
    await signOffReviewService.update(pendingSignOffItem.value.id, {
      temperatureExceptions: signOffForm.value.temperatureExceptions,
      packagingIntact: signOffForm.value.packagingIntact,
      documentationComplete: signOffForm.value.documentationComplete
    })
    
    await signOffReviewService.approve(pendingSignOffItem.value.id, signOffForm.value.comments)
    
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
  if (!pendingSignOffItem.value || !order.value || !currentUser.value) return
  
  try {
    await signOffReviewService.update(pendingSignOffItem.value.id, {
      temperatureExceptions: signOffForm.value.temperatureExceptions,
      packagingIntact: signOffForm.value.packagingIntact,
      documentationComplete: signOffForm.value.documentationComplete
    })
    
    clearValidation()
    rejectionForm.value = {
      type: 'temperature_issue',
      description: signOffForm.value.comments || ''
    }
    closeSignOffModal()
    showRejectionModal.value = true
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const closeRejectionModal = () => {
  showRejectionModal.value = false
}

const submitRejection = async () => {
  if (!validateRejectionForm()) return
  if (!pendingSignOffItem.value || !order.value || !currentUser.value) return
  
  try {
    await signOffReviewService.reject(pendingSignOffItem.value.id, rejectionForm.value.description)
    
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
  clearValidation()
  qcForm.value = {
    investigationFindings: qc.investigationFindings || ''
  }
  showInvestigateModal.value = true
}

const closeInvestigateModal = () => {
  showInvestigateModal.value = false
}

const submitInvestigation = async () => {
  if (!validateInvestigationForm()) return
  if (!pendingQCItem.value || !currentUser.value) return
  
  try {
    await qualityControlService.investigate(
      pendingQCItem.value.id,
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

const openDecisionModal = (qc: QualityControl) => {
  clearValidation()
  decisionForm.value = {
    decision: qc.decision || 'return_to_warehouse',
    decisionComments: qc.decisionComments || ''
  }
  showDecisionModal.value = true
}

const closeDecisionModal = () => {
  showDecisionModal.value = false
}

const submitDecision = async () => {
  if (!validateDecisionForm()) return
  if (!pendingQCItem.value || !currentUser.value || !order.value) return
  
  try {
    await qualityControlService.makeDecision(
      pendingQCItem.value.id,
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
    
    await routeStatusService.create({
      orderId: order.value.id,
      status: 'delivered',
      location: order.value.pharmacyName,
      timestamp: new Date().toISOString(),
      description: `质控处理完成：${getQCDecisionLabel(decisionForm.value.decision)}`,
      operatorId: currentUser.value.id,
      operatorName: currentUser.value.name
    })
    
    appStore.showNotification('success', '质控处理决策已提交，拒收流程完成')
    closeDecisionModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const openAlarmDetailModal = (alarm: TemperatureAlarm) => {
  clearValidation()
  selectedAlarm.value = alarm
  resolveForm.value = { resolution: alarm.resolution || '' }
  showAlarmDetail.value = true
}

const closeAlarmDetailModal = () => {
  showAlarmDetail.value = false
  selectedAlarm.value = null
}

const acknowledgeAlarm = async () => {
  if (!selectedAlarm.value || !currentUser.value) return
  
  try {
    await temperatureAlarmService.acknowledge(
      selectedAlarm.value.id,
      currentUser.value.id,
      currentUser.value.name
    )
    appStore.showNotification('success', '告警已确认')
    closeAlarmDetailModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const resolveAlarm = async () => {
  if (!selectedAlarm.value || !currentUser.value) return
  
  if (!resolveForm.value.resolution.trim()) {
    validationErrors.value.resolution = '请输入处置描述'
    return
  }
  
  try {
    await temperatureAlarmService.resolve(
      selectedAlarm.value.id,
      currentUser.value.id,
      currentUser.value.name,
      resolveForm.value.resolution
    )
    
    appStore.showNotification('success', '告警已处理完成')
    closeAlarmDetailModal()
    await loadData()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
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
            处理签收复核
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
            <span 
              v-if="tab.key === 'alarms' && activeAlarms.length > 0" 
              class="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-red-100 text-red-600"
            >
              {{ activeAlarms.length }}
            </span>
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
        <div class="space-y-6">
          <div v-if="activeAlarms.length > 0" class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold text-red-600">待处理告警 ({{ activeAlarms.length }})</h3>
            </div>
            <div class="overflow-x-auto">
              <table class="table min-w-full">
                <thead>
                  <tr>
                    <th>告警类型</th>
                    <th>严重程度</th>
                    <th>告警温度</th>
                    <th>阈值</th>
                    <th>开始时间</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="alarm in activeAlarms" :key="alarm.id">
                    <td>{{ getAlarmTypeLabel(alarm.type) }}</td>
                    <td>
                      <span class="badge" :class="getAlarmSeverityBadgeClass(alarm.severity)">
                        {{ getAlarmSeverityLabel(alarm.severity) }}
                      </span>
                    </td>
                    <td class="text-red-600 font-semibold">{{ alarm.temperature }} ℃</td>
                    <td>{{ alarm.threshold }} ℃</td>
                    <td>{{ formatDateTime(alarm.startTime) }}</td>
                    <td>
                      <span class="badge" :class="getAlarmStatusBadgeClass(alarm.status)">
                        {{ getAlarmStatusLabel(alarm.status) }}
                      </span>
                    </td>
                    <td>
                      <button class="btn btn-primary btn-sm" @click="openAlarmDetailModal(alarm)">
                        查看详情
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          <div v-if="resolvedAlarms.length > 0" class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold">已处理告警 ({{ resolvedAlarms.length }})</h3>
            </div>
            <div class="overflow-x-auto">
              <table class="table min-w-full">
                <thead>
                  <tr>
                    <th>告警类型</th>
                    <th>严重程度</th>
                    <th>告警温度</th>
                    <th>开始时间</th>
                    <th>处理人</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="alarm in resolvedAlarms" :key="alarm.id">
                    <td>{{ getAlarmTypeLabel(alarm.type) }}</td>
                    <td>
                      <span class="badge" :class="getAlarmSeverityBadgeClass(alarm.severity)">
                        {{ getAlarmSeverityLabel(alarm.severity) }}
                      </span>
                    </td>
                    <td>{{ alarm.temperature }} ℃</td>
                    <td>{{ formatDateTime(alarm.startTime) }}</td>
                    <td>{{ alarm.resolvedUserName || '-' }}</td>
                    <td>
                      <span class="badge" :class="getAlarmStatusBadgeClass(alarm.status)">
                        {{ getAlarmStatusLabel(alarm.status) }}
                      </span>
                    </td>
                    <td>
                      <button class="btn btn-secondary btn-sm" @click="openAlarmDetailModal(alarm)">
                        查看详情
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          <div v-if="alarms.length === 0" class="card">
            <div class="empty-state">
              <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <div class="empty-state-title">一切正常</div>
              <div class="empty-state-description">该配送单暂无温度告警记录</div>
            </div>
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
                  点击右上角按钮处理签收复核
                </template>
                <template v-else-if="order.status === 'in_transit'">
                  等待货物送达后进行签收复核
                </template>
                <template v-else>
                  该配送单无需签收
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
                  <span v-if="sign.reviewTime" class="ml-2">
                    复核时间: {{ formatDateTime(sign.reviewTime) }}
                  </span>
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
                  <button class="btn btn-primary btn-sm" @click="openSignOffModal">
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
                      @click="openDecisionModal(qc)"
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
          <div class="p-3 bg-gray-50 rounded-lg">
            <h4 class="text-sm font-medium text-gray-700 mb-2">请逐项核对以下内容：</h4>
            <div class="space-y-3">
              <label class="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" v-model="signOffForm.temperatureExceptions" class="w-4 h-4" />
                <span>存在温度异常</span>
              </label>
              <label class="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" v-model="signOffForm.packagingIntact" class="w-4 h-4" />
                <span>包装完好</span>
              </label>
              <label class="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" v-model="signOffForm.documentationComplete" class="w-4 h-4" />
                <span>单据齐全</span>
              </label>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">复核备注</label>
            <textarea 
              v-model="signOffForm.comments" 
              class="form-input h-24" 
              placeholder="请输入复核备注（可选）..."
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
            <label class="block text-sm font-medium text-gray-700 mb-1">拒收类型 <span class="text-red-500">*</span></label>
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
            <label class="block text-sm font-medium text-gray-700 mb-1">详细描述 <span class="text-red-500">*</span></label>
            <textarea 
              v-model="rejectionForm.description" 
              class="form-input h-32" 
              placeholder="请详细描述拒收原因..."
            ></textarea>
            <p v-if="validationErrors.rejectionDescription" class="text-red-500 text-sm mt-1">
              {{ validationErrors.rejectionDescription }}
            </p>
          </div>
          <div class="p-3 bg-yellow-50 rounded-lg text-sm text-yellow-700">
            提示：拒收后将自动创建质控处理任务，需要质控负责人进行调查和决策。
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
        <div class="modal-body space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">调查发现 <span class="text-red-500">*</span></label>
            <textarea 
              v-model="qcForm.investigationFindings" 
              class="form-input h-40" 
              placeholder="请记录调查发现和评估结果..."
            ></textarea>
            <p v-if="validationErrors.investigationFindings" class="text-red-500 text-sm mt-1">
              {{ validationErrors.investigationFindings }}
            </p>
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
            <label class="block text-sm font-medium text-gray-700 mb-1">处置决策 <span class="text-red-500">*</span></label>
            <select v-model="decisionForm.decision" class="form-input">
              <option value="return_to_warehouse">退回仓库</option>
              <option value="destroy">销毁处理</option>
              <option value="use_as_is">继续使用</option>
              <option value="further_testing">进一步检测</option>
              <option value="return_to_supplier">退回供应商</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">决策说明 <span class="text-red-500">*</span></label>
            <textarea 
              v-model="decisionForm.decisionComments" 
              class="form-input h-32" 
              placeholder="请输入决策说明..."
            ></textarea>
            <p v-if="validationErrors.decisionComments" class="text-red-500 text-sm mt-1">
              {{ validationErrors.decisionComments }}
            </p>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeDecisionModal">取消</button>
          <button class="btn btn-primary" @click="submitDecision">提交决策</button>
        </div>
      </div>
    </div>
    
    <div v-if="showAlarmDetail && selectedAlarm" class="modal-overlay" @click.self="closeAlarmDetailModal">
      <div class="modal max-w-2xl">
        <div class="modal-header">
          <h3 class="text-lg font-semibold">告警详情</h3>
        </div>
        <div class="modal-body space-y-4">
          <div class="grid grid-cols-2 gap-4">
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
              <span class="text-gray-500">告警温度</span>
              <span class="font-medium text-red-600">{{ selectedAlarm.temperature }} ℃</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">阈值</span>
              <span class="font-medium">{{ selectedAlarm.threshold }} ℃</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">开始时间</span>
              <span class="font-medium">{{ formatDateTime(selectedAlarm.startTime) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">状态</span>
              <span class="badge" :class="getAlarmStatusBadgeClass(selectedAlarm.status)">
                {{ getAlarmStatusLabel(selectedAlarm.status) }}
              </span>
            </div>
          </div>
          
          <div v-if="selectedAlarm.description" class="p-3 bg-gray-50 rounded-lg">
            <div class="text-sm text-gray-500 mb-1">告警描述</div>
            <p class="text-gray-700">{{ selectedAlarm.description }}</p>
          </div>
          
          <div v-if="selectedAlarm.acknowledgeTime" class="p-3 bg-blue-50 rounded-lg">
            <div class="text-sm text-blue-600 mb-1">已确认</div>
            <p class="text-sm text-gray-700">
              确认人: {{ selectedAlarm.acknowledgeUserName || '-' }} 
              ({{ formatDateTime(selectedAlarm.acknowledgeTime) }})
            </p>
          </div>
          
          <div v-if="selectedAlarm.status === 'resolved'" class="p-3 bg-green-50 rounded-lg">
            <div class="text-sm text-green-600 mb-1">已处理</div>
            <p class="text-sm text-gray-700">
              处理人: {{ selectedAlarm.resolvedUserName || '-' }} 
              <span v-if="selectedAlarm.resolvedTime">({{ formatDateTime(selectedAlarm.resolvedTime) }}</span>
            </p>
            <p v-if="selectedAlarm.resolution" class="text-sm text-gray-700 mt-1">
              处置措施: {{ selectedAlarm.resolution }}
            </p>
          </div>
          
          <div v-if="selectedAlarm.status === 'active' || selectedAlarm.status === 'acknowledged'">
            <label class="block text-sm font-medium text-gray-700 mb-1">处置描述</label>
            <textarea 
              v-model="resolveForm.resolution" 
              class="form-input h-20" 
              placeholder="请输入处置措施（用于处理告警）..."
            ></textarea>
            <p v-if="validationErrors.resolution" class="text-red-500 text-sm mt-1">
              {{ validationErrors.resolution }}
            </p>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="closeAlarmDetailModal">关闭</button>
          <button 
            v-if="selectedAlarm.status === 'active'" 
            class="btn btn-primary"
            @click="acknowledgeAlarm"
          >
            确认告警
          </button>
          <button 
            v-if="selectedAlarm.status === 'active' || selectedAlarm.status === 'acknowledged'" 
            class="btn btn-success"
            @click="resolveAlarm"
          >
            标记已处理
          </button>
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
.max-w-2xl { max-width: 42rem; }
.space-y-4 > * + * { margin-top: 1rem; }
.space-y-3 > * + * { margin-top: 0.75rem; }
.mt-1 { margin-top: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }
.mt-3 { margin-top: 0.75rem; }
.mr-1 { margin-right: 0.25rem; }
.mr-2 { margin-right: 0.5rem; }
.ml-1 { margin-left: 0.25rem; }
.ml-2 { margin-left: 0.5rem; }
.mb-1 { margin-bottom: 0.25rem; }
.mb-2 { margin-bottom: 0.5rem; }
.grid { display: grid; }
.grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
.grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.text-lg { font-size: 1.125rem; }
.font-semibold { font-weight: 600; }
.font-medium { font-weight: 500; }
.text-sm { font-size: 0.875rem; }
.text-xs { font-size: 0.75rem; }
.text-gray-500 { color: var(--color-text-muted); }
.text-gray-600 { color: var(--color-text-secondary); }
.text-gray-700 { color: var(--color-text-primary); }
.text-teal-600 { color: var(--color-primary); }
.text-red-500 { color: var(--color-danger); }
.text-red-600 { color: var(--color-danger); }
.text-green-600 { color: var(--color-success); }
.text-yellow-600 { color: var(--color-warning); }
.text-yellow-700 { color: #b45309; }
.text-blue-600 { color: var(--color-info); }
.hover\:text-gray-700:hover { color: var(--color-text-primary); }
.border { border: 1px solid var(--color-border); }
.border-b { border-bottom: 1px solid var(--color-border); }
.rounded-lg { border-radius: var(--radius-lg); }
.rounded-full { border-radius: 9999px; }
.p-3 { padding: 0.75rem; }
.p-4 { padding: 1rem; }
.p-6 { padding: 1.5rem; }
.px-1\.5 { padding-left: 0.375rem; padding-right: 0.375rem; }
.py-0\.5 { padding-top: 0.125rem; padding-bottom: 0.125rem; }
.px-6 { padding-left: 1.5rem; padding-right: 1.5rem; }
.py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
.font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
.whitespace-nowrap { white-space: nowrap; }
.overflow-x-auto { overflow-x: auto; }
.min-w-full { min-width: 100%; }
.w-4 { width: 1rem; }
.h-4 { height: 1rem; }
.h-20 { height: 5rem; }
.h-24 { height: 6rem; }
.h-32 { height: 8rem; }
.h-40 { height: 10rem; }
.block { display: block; }
.inline { display: inline; }
.flex-wrap { flex-wrap: wrap; }
.justify-end { justify-content: flex-end; }
.bg-gray-50 { background-color: #f9fafb; }
.bg-yellow-50 { background-color: #fffbeb; }
.bg-blue-50 { background-color: #eff6ff; }
.bg-green-50 { background-color: #f0fdf4; }
.bg-red-100 { background-color: #fee2e2; }
.cursor-pointer { cursor: pointer; }

@media (min-width: 1024px) {
  .lg\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .lg\:col-span-2 { grid-column: span 2 / span 2; }
}
</style>
