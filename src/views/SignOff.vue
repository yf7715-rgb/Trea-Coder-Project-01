<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { signOffReviewService, deliveryOrderService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDateTime, getSignOffStatusLabel, getSignOffStatusBadgeClass } from '@/utils'
import type { SignOffReview, DeliveryOrder } from '@/types'

const appStore = useAppStore()

const signOffs = ref<SignOffReview[]>([])
const orders = ref<DeliveryOrder[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const showDetailModal = ref(false)
const selectedSignOff = ref<SignOffReview | null>(null)
const reviewComment = ref('')

const filters = ref({
  status: ''
})

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const loadSignOffs = async () => {
  loading.value = true
  try {
    const params: any = { page: page.value, pageSize: pageSize.value }
    if (filters.value.status) params.status = filters.value.status
    
    const response = await signOffReviewService.list(params)
    signOffs.value = response.data.items
    total.value = response.data.total
  } catch (error) {
    appStore.showNotification('error', '加载签收复核数据失败')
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
  loadSignOffs()
}

const resetFilters = () => {
  filters.value = { status: '' }
  page.value = 1
  loadSignOffs()
}

const openDetail = (signOff: SignOffReview) => {
  selectedSignOff.value = signOff
  reviewComment.value = signOff.comments || ''
  showDetailModal.value = true
}

const closeDetail = () => {
  showDetailModal.value = false
  selectedSignOff.value = null
  reviewComment.value = ''
}

const getOrderInfo = (orderId: string) => {
  return orders.value.find(o => o.id === orderId)
}

const approveSignOff = async () => {
  if (!selectedSignOff.value) return
  
  try {
    await signOffReviewService.approve(
      selectedSignOff.value.id,
      reviewComment.value
    )
    appStore.showNotification('success', '签收已通过')
    closeDetail()
    loadSignOffs()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

const rejectSignOff = async () => {
  if (!selectedSignOff.value) return
  if (!reviewComment.value.trim()) {
    appStore.showNotification('warning', '请填写复核意见')
    return
  }
  
  try {
    await signOffReviewService.reject(
      selectedSignOff.value.id,
      reviewComment.value
    )
    appStore.showNotification('success', '签收已拒收')
    closeDetail()
    loadSignOffs()
  } catch (error) {
    appStore.showNotification('error', '操作失败')
  }
}

onMounted(() => {
  loadSignOffs()
  loadOrders()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">签收复核</h1>
        <p class="page-subtitle">复核药品冷链配送签收记录</p>
      </div>
    </div>
    
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-title">总复核数</div>
        <div class="stat-value">{{ total }}</div>
        <div class="stat-trend">签收复核记录</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">待复核</div>
        <div class="stat-value">
          {{ signOffs.filter(s => s.status === 'pending').length }}
        </div>
        <div class="stat-trend stat-trend-down">需要处理</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-title">已通过</div>
        <div class="stat-value">
          {{ signOffs.filter(s => s.status === 'approved').length }}
        </div>
        <div class="stat-trend stat-trend-up">签收正常</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-body">
        <div class="filters">
          <div class="input-group">
            <label class="input-label">复核状态</label>
            <select v-model="filters.status" class="input-field" @change="search">
              <option value="">全部</option>
              <option value="pending">待复核</option>
              <option value="approved">已通过</option>
              <option value="rejected">已拒收</option>
              <option value="disputed">有争议</option>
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
      
      <div v-else-if="signOffs.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
        <div class="empty-state-title">暂无签收记录</div>
        <div class="empty-state-description">等待配送完成后进行签收复核</div>
      </div>
      
      <table v-else class="table">
        <thead>
          <tr>
            <th>配送单</th>
            <th>复核人</th>
            <th>创建时间</th>
            <th>温度异常</th>
            <th>包装完好</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="signOff in signOffs" :key="signOff.id">
            <td>
              {{ getOrderInfo(signOff.orderId)?.orderNo || signOff.orderId }}
            </td>
            <td>{{ signOff.reviewerName }}</td>
            <td>{{ formatDateTime(signOff.createTime) }}</td>
            <td>
              <span class="badge" :class="!signOff.temperatureExceptions ? 'badge-success' : 'badge-danger'">
                {{ !signOff.temperatureExceptions ? '无异常' : '有异常' }}
              </span>
            </td>
            <td>
              <span class="badge" :class="signOff.packagingIntact ? 'badge-success' : 'badge-danger'">
                {{ signOff.packagingIntact ? '完好' : '破损' }}
              </span>
            </td>
            <td>
              <span class="badge" :class="getSignOffStatusBadgeClass(signOff.status)">
                {{ getSignOffStatusLabel(signOff.status) }}
              </span>
            </td>
            <td>
              <button class="btn btn-sm btn-primary" @click="openDetail(signOff)">查看</button>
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
            @click="page = Math.max(1, page - 1); loadSignOffs()"
          >
            上一页
          </button>
          <button 
            v-for="p in Math.min(5, totalPages)" 
            :key="p"
            class="pagination-btn"
            :class="{ active: p === page }"
            @click="page = p; loadSignOffs()"
          >
            {{ p }}
          </button>
          <button 
            class="pagination-btn" 
            :disabled="page === totalPages"
            @click="page = Math.min(totalPages, page + 1); loadSignOffs()"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
    
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showDetailModal && selectedSignOff" class="modal-overlay" @click.self="closeDetail">
          <div class="modal-content">
            <div class="modal-header">
              <h3 class="modal-title">签收详情</h3>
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
                    {{ getOrderInfo(selectedSignOff.orderId)?.orderNo || selectedSignOff.orderId }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">复核人</span>
                  <span class="font-medium">{{ selectedSignOff.reviewerName }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">创建时间</span>
                  <span class="font-medium">{{ formatDateTime(selectedSignOff.createTime) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">更新时间</span>
                  <span class="font-medium">{{ formatDateTime(selectedSignOff.updateTime) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">温度异常</span>
                  <span class="badge" :class="!selectedSignOff.temperatureExceptions ? 'badge-success' : 'badge-danger'">
                    {{ !selectedSignOff.temperatureExceptions ? '无异常' : '有异常' }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">包装完好</span>
                  <span class="badge" :class="selectedSignOff.packagingIntact ? 'badge-success' : 'badge-danger'">
                    {{ selectedSignOff.packagingIntact ? '完好' : '破损' }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">文件完整</span>
                  <span class="badge" :class="selectedSignOff.documentationComplete ? 'badge-success' : 'badge-danger'">
                    {{ selectedSignOff.documentationComplete ? '完整' : '缺失' }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">状态</span>
                  <span class="badge" :class="getSignOffStatusBadgeClass(selectedSignOff.status)">
                    {{ getSignOffStatusLabel(selectedSignOff.status) }}
                  </span>
                </div>
                
                <div v-if="selectedSignOff.comments" class="pt-4 border-t">
                  <div class="text-sm text-gray-500 mb-1">复核意见</div>
                  <p class="text-gray-700">{{ selectedSignOff.comments }}</p>
                  <div class="flex justify-between mt-2">
                    <span class="text-gray-500">复核人</span>
                    <span class="font-medium">{{ selectedSignOff.reviewerName }}</span>
                  </div>
                  <div v-if="selectedSignOff.reviewTime" class="flex justify-between">
                    <span class="text-gray-500">复核时间</span>
                    <span class="font-medium">{{ formatDateTime(selectedSignOff.reviewTime) }}</span>
                  </div>
                </div>
                
                <div v-if="selectedSignOff.status === 'pending'" class="pt-4 border-t">
                  <div class="input-group">
                    <label class="input-label">复核意见</label>
                    <textarea 
                      v-model="reviewComment" 
                      class="input-field" 
                      rows="3"
                      placeholder="请输入复核意见（拒收时必填）..."
                    ></textarea>
                  </div>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" @click="closeDetail">关闭</button>
              <button 
                v-if="selectedSignOff.status === 'pending'" 
                class="btn btn-danger" 
                @click="rejectSignOff"
              >
                拒收
              </button>
              <button 
                v-if="selectedSignOff.status === 'pending'" 
                class="btn btn-success" 
                @click="approveSignOff"
              >
                通过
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
</style>
