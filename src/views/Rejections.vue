<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { rejectionReasonService, deliveryOrderService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDateTime, getRejectionTypeLabel, getRejectionStatusLabel, getRejectionStatusBadgeClass } from '@/utils'
import type { RejectionReason, DeliveryOrder } from '@/types'

const appStore = useAppStore()

const rejections = ref<RejectionReason[]>([])
const orders = ref<DeliveryOrder[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const showModal = ref(false)
const editingRejection = ref<Partial<RejectionReason> | null>(null)
const isNew = ref(true)
const handlingComments = ref('')

const filters = ref({
  type: '',
  status: ''
})

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const loadRejections = async () => {
  loading.value = true
  try {
    const params: any = { page: page.value, pageSize: pageSize.value }
    if (filters.value.type) params.type = filters.value.type
    if (filters.value.status) params.status = filters.value.status
    
    const response = await rejectionReasonService.list(params)
    rejections.value = response.data.items
    total.value = response.data.total
  } catch (error) {
    appStore.showNotification('error', '加载拒收原因数据失败')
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
  loadRejections()
}

const resetFilters = () => {
  filters.value = { type: '', status: '' }
  page.value = 1
  loadRejections()
}

const openNewModal = () => {
  isNew.value = true
  editingRejection.value = {
    orderId: '',
    type: 'other',
    description: '',
    reportedBy: appStore.currentUser?.id || '',
    reporterName: appStore.currentUser?.name || '',
    status: 'pending'
  }
  showModal.value = true
}

const openEditModal = (rejection: RejectionReason) => {
  isNew.value = false
  editingRejection.value = { ...rejection }
  handlingComments.value = rejection.handlingComments || ''
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingRejection.value = null
  handlingComments.value = ''
}

const saveRejection = async () => {
  if (!editingRejection.value) return
  
  try {
    if (isNew.value) {
      await rejectionReasonService.create(editingRejection.value)
      appStore.showNotification('success', '拒收原因创建成功')
    }
    closeModal()
    loadRejections()
  } catch (error) {
    appStore.showNotification('error', '保存失败')
  }
}

const handleRejection = async (rejection: RejectionReason) => {
  if (!appStore.currentUser) return
  const comments = prompt('请输入处理意见:')
  if (!comments) return
  
  try {
    await rejectionReasonService.handle(
      rejection.id,
      appStore.currentUser.id,
      appStore.currentUser.name,
      comments
    )
    appStore.showNotification('success', '已标记为已处理')
    loadRejections()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const getOrderInfo = (orderId: string) => {
  return orders.value.find(o => o.id === orderId)
}

onMounted(() => {
  loadRejections()
  loadOrders()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">拒收原因</h1>
        <p class="page-subtitle">记录和管理药品拒收原因</p>
      </div>
      <button class="btn btn-primary" @click="openNewModal">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
        新建记录
      </button>
    </div>
    
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-title">总拒收记录</div>
        <div class="stat-value">{{ total }}</div>
        <div class="stat-trend">历史拒收记录</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">待处理</div>
        <div class="stat-value text-danger">
          {{ rejections.filter(r => r.status === 'pending').length }}
        </div>
        <div class="stat-trend stat-trend-down">需要处理</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">已处理</div>
        <div class="stat-value">
          {{ rejections.filter(r => r.status === 'resolved').length }}
        </div>
        <div class="stat-trend stat-trend-up">已跟进</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-body">
        <div class="filters">
          <div class="input-group">
            <label class="input-label">拒收类型</label>
            <select v-model="filters.type" class="input-field" @change="search">
              <option value="">全部</option>
              <option value="temperature_issue">温度异常</option>
              <option value="packaging_damage">包装破损</option>
              <option value="drug_damage">药品损坏</option>
              <option value="wrong_drug">药品错误</option>
              <option value="wrong_quantity">数量不符</option>
              <option value="expired">药品过期</option>
              <option value="other">其他原因</option>
            </select>
          </div>
          <div class="input-group">
            <label class="input-label">处理状态</label>
            <select v-model="filters.status" class="input-field" @change="search">
              <option value="">全部</option>
              <option value="pending">待处理</option>
              <option value="reviewing">处理中</option>
              <option value="resolved">已处理</option>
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
      
      <div v-else-if="rejections.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        <div class="empty-state-title">暂无拒收记录</div>
        <div class="empty-state-description">冷链配送质量良好</div>
      </div>
      
      <table v-else class="table">
        <thead>
          <tr>
            <th>配送单</th>
            <th>拒收类型</th>
            <th>描述</th>
            <th>报告人</th>
            <th>报告时间</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="rejection in rejections" :key="rejection.id">
            <td>
              {{ getOrderInfo(rejection.orderId)?.orderNo || rejection.orderId }}
            </td>
            <td>{{ getRejectionTypeLabel(rejection.type) }}</td>
            <td>{{ rejection.description }}</td>
            <td>{{ rejection.reporterName }}</td>
            <td>{{ formatDateTime(rejection.reportTime) }}</td>
            <td>
              <span class="badge" :class="getRejectionStatusBadgeClass(rejection.status)">
                {{ getRejectionStatusLabel(rejection.status) }}
              </span>
            </td>
            <td>
              <div class="flex gap-1">
                <button 
                  v-if="rejection.status !== 'resolved'" 
                  class="btn btn-sm btn-outline" 
                  @click="handleRejection(rejection)"
                >
                  标记处理
                </button>
                <button class="btn btn-sm btn-secondary" @click="openEditModal(rejection)">查看</button>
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
            @click="page = Math.max(1, page - 1); loadRejections()"
          >
            上一页
          </button>
          <button 
            v-for="p in Math.min(5, totalPages)" 
            :key="p"
            class="pagination-btn"
            :class="{ active: p === page }"
            @click="page = p; loadRejections()"
          >
            {{ p }}
          </button>
          <button 
            class="pagination-btn" 
            :disabled="page === totalPages"
            @click="page = Math.min(totalPages, page + 1); loadRejections()"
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
              <h3 class="modal-title">{{ isNew ? '新建拒收记录' : '拒收详情' }}</h3>
              <button class="btn btn-sm btn-secondary" @click="closeModal">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <div class="modal-body" v-if="editingRejection">
              <div class="input-group">
                <label class="input-label">关联配送单</label>
                <select v-model="editingRejection.orderId" class="input-field" :disabled="!isNew">
                  <option value="">请选择配送单</option>
                  <option v-for="order in orders" :key="order.id" :value="order.id">
                    {{ order.orderNo }} - {{ order.pharmacyName }}
                  </option>
                </select>
              </div>
              
              <div class="input-group">
                <label class="input-label">拒收类型</label>
                <select v-model="editingRejection.type" class="input-field" :disabled="!isNew">
                  <option value="temperature_issue">温度异常</option>
                  <option value="packaging_damage">包装破损</option>
                  <option value="drug_damage">药品损坏</option>
                  <option value="wrong_drug">药品错误</option>
                  <option value="wrong_quantity">数量不符</option>
                  <option value="expired">药品过期</option>
                  <option value="other">其他原因</option>
                </select>
              </div>
              
              <div class="input-group">
                <label class="input-label">简要描述</label>
                <input v-model="editingRejection.description" type="text" class="input-field" placeholder="简要描述拒收原因" :disabled="!isNew" />
              </div>
              
              <div class="flex justify-between">
                <span class="text-gray-500">报告人</span>
                <span class="font-medium">{{ editingRejection.reporterName }}</span>
              </div>
              
              <div class="flex justify-between">
                <span class="text-gray-500">报告时间</span>
                <span class="font-medium">{{ formatDateTime(editingRejection.reportTime || new Date()) }}</span>
              </div>
              
              <div class="flex justify-between">
                <span class="text-gray-500">状态</span>
                <span class="badge" :class="getRejectionStatusBadgeClass(editingRejection.status as RejectionReason['status'])">
                  {{ getRejectionStatusLabel(editingRejection.status as RejectionReason['status']) }}
                </span>
              </div>
              
              <div v-if="editingRejection.handlingComments" class="pt-4 border-t">
                <div class="text-sm text-gray-500 mb-1">处理意见</div>
                <p class="text-gray-700">{{ editingRejection.handlingComments }}</p>
                <div class="flex justify-between mt-2">
                  <span class="text-gray-500">处理人</span>
                  <span class="font-medium">{{ editingRejection.handlerName }}</span>
                </div>
                <div v-if="editingRejection.handlingTime" class="flex justify-between">
                  <span class="text-gray-500">处理时间</span>
                  <span class="font-medium">{{ formatDateTime(editingRejection.handlingTime) }}</span>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" @click="closeModal">关闭</button>
              <button v-if="isNew" class="btn btn-primary" @click="saveRejection">保存</button>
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
.gap-1 { gap: 0.25rem; }
.gap-2 { gap: 0.5rem; }
.w-4 { width: 1rem; }
.h-4 { height: 1rem; }
.text-gray-500 { color: var(--color-text-muted); }
.text-gray-700 { color: var(--color-text-primary); }
.font-medium { font-weight: 500; }
.mb-1 { margin-bottom: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }
.text-sm { font-size: 0.875rem; }
.justify-content-end { justify-content: flex-end; }
.justify-between { justify-content: space-between; }
.text-danger { color: var(--color-danger); }
</style>
