<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { qualityControlService, deliveryOrderService, rejectionReasonService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDateTime, getQCStatusLabel, getQCStatusBadgeClass, getRejectionTypeLabel, getQCDecisionLabel } from '@/utils'
import type { QualityControl, DeliveryOrder, RejectionReason } from '@/types'

const appStore = useAppStore()

const processes = ref<QualityControl[]>([])
const orders = ref<DeliveryOrder[]>([])
const rejections = ref<RejectionReason[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const showDetailModal = ref(false)
const selectedProcess = ref<QualityControl | null>(null)
const investigationText = ref('')
const decisionText = ref('')
const decisionType = ref<QualityControl['decision']>('return_to_warehouse')

const filters = ref({
  status: ''
})

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const loadProcesses = async () => {
  loading.value = true
  try {
    const params: any = { page: page.value, pageSize: pageSize.value }
    if (filters.value.status) params.status = filters.value.status
    
    const response = await qualityControlService.list(params)
    processes.value = response.data.items
    total.value = response.data.total
  } catch (error) {
    appStore.showNotification('error', '加载质控数据失败')
  } finally {
    loading.value = false
  }
}

const loadOrders = async () => {
  const response = await deliveryOrderService.list({ pageSize: 100 })
  orders.value = response.data.items
}

const loadRejections = async () => {
  const response = await rejectionReasonService.list({ pageSize: 100 })
  rejections.value = response.data.items || response.data
}

const search = () => {
  page.value = 1
  loadProcesses()
}

const resetFilters = () => {
  filters.value = { status: '' }
  page.value = 1
  loadProcesses()
}

const openDetail = (process: QualityControl) => {
  selectedProcess.value = process
  investigationText.value = process.investigationFindings || ''
  decisionText.value = process.decisionComments || ''
  decisionType.value = process.decision || 'return_to_warehouse'
  showDetailModal.value = true
}

const closeDetail = () => {
  showDetailModal.value = false
  selectedProcess.value = null
  investigationText.value = ''
  decisionText.value = ''
  decisionType.value = 'return_to_warehouse'
}

const getOrderInfo = (orderId: string) => {
  return orders.value.find(o => o.id === orderId)
}

const getRejectionInfo = (rejectionId?: string) => {
  if (!rejectionId) return null
  return rejections.value.find(r => r.id === rejectionId)
}

const submitInvestigation = async () => {
  if (!selectedProcess.value || !appStore.currentUser) return
  if (!investigationText.value.trim()) {
    appStore.showNotification('warning', '请填写调查结果')
    return
  }
  
  try {
    await qualityControlService.investigate(
      selectedProcess.value.id,
      appStore.currentUser.id,
      appStore.currentUser.name,
      investigationText.value
    )
    appStore.showNotification('success', '调查结果已提交')
    closeDetail()
    loadProcesses()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const submitDecision = async () => {
  if (!selectedProcess.value) return
  if (!decisionText.value.trim()) {
    appStore.showNotification('warning', '请填写处置说明')
    return
  }
  
  try {
    await qualityControlService.makeDecision(
      selectedProcess.value.id,
      decisionType.value,
      decisionText.value
    )
    appStore.showNotification('success', '处置结果已提交')
    closeDetail()
    loadProcesses()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

onMounted(() => {
  loadProcesses()
  loadOrders()
  loadRejections()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">质控处理</h1>
        <p class="page-subtitle">处理冷链配送中的质量异常事件</p>
      </div>
    </div>
    
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-title">总质控流程</div>
        <div class="stat-value">{{ total }}</div>
        <div class="stat-trend">质量事件总数</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">待调查</div>
        <div class="stat-value text-danger">
          {{ processes.filter((p: QualityControl) => p.status === 'pending').length }}
        </div>
        <div class="stat-trend stat-trend-down">需要调查</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">已处理</div>
        <div class="stat-value">
          {{ processes.filter((p: QualityControl) => p.status === 'approved').length }}
        </div>
        <div class="stat-trend stat-trend-up">已完成处置</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-body">
        <div class="filters">
          <div class="input-group">
            <label class="input-label">处理状态</label>
            <select v-model="filters.status" class="input-field" @change="search">
              <option value="">全部</option>
              <option value="pending">待调查</option>
              <option value="under_review">调查中</option>
              <option value="approved">已处理</option>
              <option value="rejected">已驳回</option>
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
      
      <div v-else-if="processes.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        <div class="empty-state-title">暂无质控事件</div>
        <div class="empty-state-description">冷链配送质量良好</div>
      </div>
      
      <table v-else class="table">
        <thead>
          <tr>
            <th>配送单</th>
            <th>问题类型</th>
            <th>问题描述</th>
            <th>创建时间</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="process in processes" :key="process.id">
            <td>
              {{ getOrderInfo(process.orderId)?.orderNo || process.orderId }}
            </td>
            <td>
              {{ process.rejectionReasonId ? getRejectionTypeLabel(getRejectionInfo(process.rejectionReasonId)?.type || 'other') : '质控事件' }}
            </td>
            <td>{{ process.investigationFindings || '等待调查' }}</td>
            <td>{{ formatDateTime(process.createTime) }}</td>
            <td>
              <span class="badge" :class="getQCStatusBadgeClass(process.status)">
                {{ getQCStatusLabel(process.status) }}
              </span>
            </td>
            <td>
              <button class="btn btn-sm btn-primary" @click="openDetail(process)">查看处理</button>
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
            @click="page = Math.max(1, page - 1); loadProcesses()"
          >
            上一页
          </button>
          <button 
            v-for="p in Math.min(5, totalPages)" 
            :key="p"
            class="pagination-btn"
            :class="{ active: p === page }"
            @click="page = p; loadProcesses()"
          >
            {{ p }}
          </button>
          <button 
            class="pagination-btn" 
            :disabled="page === totalPages"
            @click="page = Math.min(totalPages, page + 1); loadProcesses()"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
    
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showDetailModal && selectedProcess" class="modal-overlay" @click.self="closeDetail">
          <div class="modal-content" style="max-width: 640px;">
            <div class="modal-header">
              <h3 class="modal-title">质控处理详情</h3>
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
                  <span class="text-gray-500">配送单</span>
                  <span class="font-medium">
                    {{ getOrderInfo(selectedProcess.orderId)?.orderNo || selectedProcess.orderId }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">状态</span>
                  <span class="badge" :class="getQCStatusBadgeClass(selectedProcess.status)">
                    {{ getQCStatusLabel(selectedProcess.status) }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">创建时间</span>
                  <span class="font-medium">{{ formatDateTime(selectedProcess.createTime) }}</span>
                </div>
                
                <div v-if="selectedProcess.investigationFindings" class="pt-4 border-t">
                  <div class="text-sm text-gray-500 mb-1">调查结果</div>
                  <p class="text-gray-700">{{ selectedProcess.investigationFindings }}</p>
                  <div class="flex justify-between mt-2">
                    <span class="text-gray-500">调查人</span>
                    <span class="font-medium">{{ selectedProcess.investigatorName }}</span>
                  </div>
                  <div v-if="selectedProcess.investigationTime" class="flex justify-between">
                    <span class="text-gray-500">调查时间</span>
                    <span class="font-medium">{{ formatDateTime(selectedProcess.investigationTime) }}</span>
                  </div>
                </div>
                
                <div v-if="selectedProcess.decision" class="pt-4 border-t">
                  <div class="flex justify-between">
                    <span class="text-gray-500">处置结论</span>
                    <span class="font-medium">{{ getQCDecisionLabel(selectedProcess.decision) }}</span>
                  </div>
                  <div class="text-sm text-gray-500 mb-1 mt-2">处置说明</div>
                  <p class="text-gray-700">{{ selectedProcess.decisionComments }}</p>
                  <div v-if="selectedProcess.investigatorName" class="flex justify-between mt-2">
                    <span class="text-gray-500">调查人</span>
                    <span class="font-medium">{{ selectedProcess.investigatorName }}</span>
                  </div>
                  <div v-if="selectedProcess.decisionTime" class="flex justify-between">
                    <span class="text-gray-500">处置时间</span>
                    <span class="font-medium">{{ formatDateTime(selectedProcess.decisionTime) }}</span>
                  </div>
                </div>
                
                <div v-if="selectedProcess.status === 'pending' || selectedProcess.status === 'under_review'" class="pt-4 border-t">
                  <div class="input-group">
                    <label class="input-label">调查结果</label>
                    <textarea 
                      v-model="investigationText" 
                      class="input-field" 
                      rows="3"
                      placeholder="请输入调查结果..."
                    ></textarea>
                  </div>
                </div>
                
                <div v-if="selectedProcess.status === 'under_review'" class="pt-4 border-t">
                  <div class="input-group">
                    <label class="input-label">处置结论</label>
                    <select v-model="decisionType" class="input-field">
                      <option value="return_to_warehouse">退回仓库</option>
                      <option value="destroy">销毁处理</option>
                      <option value="use_as_is">照常使用</option>
                      <option value="further_testing">进一步检测</option>
                      <option value="return_to_supplier">退回供应商</option>
                    </select>
                  </div>
                  <div class="input-group">
                    <label class="input-label">处置说明</label>
                    <textarea 
                      v-model="decisionText" 
                      class="input-field" 
                      rows="3"
                      placeholder="请输入处置说明..."
                    ></textarea>
                  </div>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" @click="closeDetail">关闭</button>
              <button 
                v-if="selectedProcess.status === 'pending' || selectedProcess.status === 'under_review'" 
                class="btn btn-outline" 
                @click="submitInvestigation"
              >
                提交调查
              </button>
              <button 
                v-if="selectedProcess.status === 'under_review'" 
                class="btn btn-primary" 
                @click="submitDecision"
              >
                提交处置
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
.space-y-4 > * + * { margin-top: 1rem; }
.w-4 { width: 1rem; }
.h-4 { height: 1rem; }
.text-gray-500 { color: var(--color-text-muted); }
.text-gray-700 { color: var(--color-text-primary); }
.font-medium { font-weight: 500; }
.mb-1 { margin-bottom: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }
.text-sm { font-size: 0.875rem; }
.justify-content-end { justify-content: flex-end; }
.text-danger { color: var(--color-danger); }
</style>
