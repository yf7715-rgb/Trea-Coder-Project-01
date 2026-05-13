<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { drugBatchService, deliveryOrderService } from '@/services'
import { useAppStore } from '@/stores/app'
import { formatDate } from '@/utils'
import type { DrugBatch, DeliveryOrder } from '@/types'

const appStore = useAppStore()

const batches = ref<DrugBatch[]>([])
const orders = ref<DeliveryOrder[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const showModal = ref(false)
const editingBatch = ref<Partial<DrugBatch> | null>(null)
const isNew = ref(true)

const filters = ref({
  keyword: '',
  orderId: ''
})

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const loadBatches = async () => {
  loading.value = true
  try {
    const response = await drugBatchService.list({
      ...filters.value,
      page: page.value,
      pageSize: pageSize.value
    })
    batches.value = response.data.items
    total.value = response.data.total
  } catch (error) {
    appStore.showNotification('error', '加载药品批次失败')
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
  loadBatches()
}

const resetFilters = () => {
  filters.value = { keyword: '', orderId: '' }
  page.value = 1
  loadBatches()
}

const openNewModal = () => {
  isNew.value = true
  editingBatch.value = {
    drugName: '',
    drugCode: '',
    genericName: '',
    manufacturer: '',
    specification: '',
    batchNumber: '',
    productionDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    quantity: 0,
    unit: '支',
    orderId: '',
    temperatureRange: { min: 2, max: 8 },
    storageCondition: '2-8℃冷藏保存'
  }
  showModal.value = true
}

const openEditModal = (batch: DrugBatch) => {
  isNew.value = false
  editingBatch.value = { ...batch }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingBatch.value = null
}

const saveBatch = async () => {
  if (!editingBatch.value) return
  
  try {
    if (isNew.value) {
      await drugBatchService.create(editingBatch.value)
      appStore.showNotification('success', '药品批次创建成功')
    } else {
      await drugBatchService.update(editingBatch.value.id!, editingBatch.value)
      appStore.showNotification('success', '药品批次更新成功')
    }
    closeModal()
    loadBatches()
  } catch (error) {
    appStore.showNotification('error', '保存失败')
  }
}

const deleteBatch = async (batch: DrugBatch) => {
  if (!confirm(`确定要删除药品批次 ${batch.batchNo} 吗？`)) return
  
  try {
    await drugBatchService.delete(batch.id)
    appStore.showNotification('success', '药品批次已删除')
    loadBatches()
  } catch (error) {
    appStore.showNotification('error', '删除失败')
  }
}

onMounted(() => {
  loadBatches()
  loadOrders()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">药品批次管理</h1>
        <p class="page-subtitle">管理冷链配送中的药品批次信息</p>
      </div>
      <button class="btn btn-primary" @click="openNewModal">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
        新建批次
      </button>
    </div>
    
    <div class="card">
      <div class="card-body">
        <div class="filters">
          <div class="input-group">
            <label class="input-label">关键词搜索</label>
            <input 
              v-model="filters.keyword"
              type="text" 
              class="input-field" 
              placeholder="药品名称、批次号、药品编码..."
              @keyup.enter="search"
            />
          </div>
          <div class="input-group">
            <label class="input-label">关联配送单</label>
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
              <button class="btn btn-primary" @click="search">搜索</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="card mt-4">
      <div v-if="loading" class="page-loading">
        <div class="loading-spinner"></div>
      </div>
      
      <div v-else-if="batches.length === 0" class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M12 4v16" />
          <path d="M3 10h18" />
          <path d="M3 16h18" />
        </svg>
        <div class="empty-state-title">暂无药品批次</div>
        <div class="empty-state-description">点击上方按钮创建新的药品批次</div>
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
            <th>温度要求</th>
            <th>有效期</th>
            <th>操作</th>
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
            <td>{{ batch.temperatureRange.min }}~{{ batch.temperatureRange.max }}℃</td>
            <td>{{ formatDate(batch.expiryDate) }}</td>
            <td>
              <div class="flex gap-1">
                <button class="btn btn-sm btn-secondary" @click="openEditModal(batch)">编辑</button>
                <button class="btn btn-sm btn-danger" @click="deleteBatch(batch)">删除</button>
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
            @click="page = Math.max(1, page - 1); loadBatches()"
          >
            上一页
          </button>
          <button 
            v-for="p in Math.min(5, totalPages)" 
            :key="p"
            class="pagination-btn"
            :class="{ active: p === page }"
            @click="page = p; loadBatches()"
          >
            {{ p }}
          </button>
          <button 
            class="pagination-btn" 
            :disabled="page === totalPages"
            @click="page = Math.min(totalPages, page + 1); loadBatches()"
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
              <h3 class="modal-title">{{ isNew ? '新建药品批次' : '编辑药品批次' }}</h3>
              <button class="btn btn-sm btn-secondary" @click="closeModal">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <div class="modal-body" v-if="editingBatch">
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">药品名称</label>
                  <input v-model="editingBatch.drugName" type="text" class="input-field" placeholder="请输入药品名称" />
                </div>
                <div class="input-group">
                  <label class="input-label">药品编码</label>
                  <input v-model="editingBatch.drugCode" type="text" class="input-field" placeholder="请输入药品编码" />
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">通用名</label>
                  <input v-model="editingBatch.genericName" type="text" class="input-field" placeholder="请输入通用名" />
                </div>
                <div class="input-group">
                  <label class="input-label">生产厂家</label>
                  <input v-model="editingBatch.manufacturer" type="text" class="input-field" placeholder="请输入生产厂家" />
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">规格</label>
                  <input v-model="editingBatch.specification" type="text" class="input-field" placeholder="请输入规格" />
                </div>
                <div class="input-group">
                  <label class="input-label">生产批号</label>
                  <input v-model="editingBatch.batchNumber" type="text" class="input-field" placeholder="请输入生产批号" />
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">生产日期</label>
                  <input v-model="editingBatch.productionDate" type="date" class="input-field" />
                </div>
                <div class="input-group">
                  <label class="input-label">有效期至</label>
                  <input v-model="editingBatch.expiryDate" type="date" class="input-field" />
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">数量</label>
                  <input v-model.number="editingBatch.quantity" type="number" class="input-field" min="0" />
                </div>
                <div class="input-group">
                  <label class="input-label">单位</label>
                  <select v-model="editingBatch.unit" class="input-field">
                    <option value="支">支</option>
                    <option value="瓶">瓶</option>
                    <option value="盒">盒</option>
                    <option value="袋">袋</option>
                  </select>
                </div>
              </div>
              
              <div class="form-row">
                <div class="input-group">
                  <label class="input-label">关联配送单</label>
                  <select v-model="editingBatch.orderId" class="input-field">
                    <option value="">请选择配送单</option>
                    <option v-for="order in orders" :key="order.id" :value="order.id">
                      {{ order.orderNo }} - {{ order.pharmacyName }}
                    </option>
                  </select>
                </div>
                <div class="input-group">
                  <label class="input-label">温度范围(℃)</label>
                  <div class="flex gap-2 items-center">
                    <input v-model.number="editingBatch.temperatureRange!.min" type="number" class="input-field w-20" />
                    <span>~</span>
                    <input v-model.number="editingBatch.temperatureRange!.max" type="number" class="input-field w-20" />
                    <span>℃</span>
                  </div>
                </div>
              </div>
              
              <div class="input-group">
                <label class="input-label">储存条件</label>
                <input v-model="editingBatch.storageCondition" type="text" class="input-field" placeholder="请输入储存条件" />
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" @click="closeModal">取消</button>
              <button class="btn btn-primary" @click="saveBatch">保存</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.mt-4 { margin-top: 1rem; }
.flex { display: flex; }
.gap-1 { gap: 0.25rem; }
.gap-2 { gap: 0.5rem; }
.items-center { align-items: center; }
.w-4 { width: 1rem; }
.h-4 { height: 1rem; }
.w-20 { width: 5rem; }
.font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
.text-sm { font-size: 0.875rem; }
.justify-content-end { justify-content: flex-end; }
</style>
