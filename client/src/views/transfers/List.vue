<template>
  <div class="transfer-list">
    <div class="page-header">
      <h1 class="page-title">调拨管理</h1>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        申请调拨
      </el-button>
    </div>
    
    <div class="search-form">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="审批状态" clearable style="width: 150px">
            <el-option label="待审批" value="pending" />
            <el-option label="已通过" value="approved" />
            <el-option label="已驳回" value="rejected" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchList">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </div>
    
    <div class="table-container">
      <el-alert
        v-if="error"
        :title="error.title"
        :type="error.type"
        :description="error.desc"
        show-icon
        :closable="false"
        style="margin-bottom: 20px"
      >
        <el-button link type="primary" size="small" @click="fetchList" style="margin-left: 10px">重试</el-button>
      </el-alert>
      
      <template v-if="!error">
        <el-table :data="tableData" v-loading="loading" style="width: 100%">
          <el-table-column prop="transfer_no" label="调拨单号" width="160" />
          <el-table-column prop="from_clinic" label="调出门诊" width="150" />
          <el-table-column prop="to_clinic" label="调入门诊" width="150" />
          <el-table-column prop="vaccine_name" label="疫苗名称" />
          <el-table-column prop="batch_no" label="批次号" width="140" />
          <el-table-column prop="quantity" label="调拨数量" width="100" align="center" />
          <el-table-column prop="applicant_name" label="申请人" width="100" align="center" />
          <el-table-column prop="approver_name" label="审批人" width="100" align="center">
            <template #default="{ row }">
              <span v-if="row.approver_name">{{ row.approver_name }}</span>
              <span v-else class="text-gray">-</span>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 'pending' ? 'warning' : row.status === 'approved' ? 'success' : 'danger'" size="small">
                {{ row.status === 'pending' ? '待审批' : row.status === 'approved' ? '已通过' : '已驳回' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" align="center">
            <template #default="{ row }">
              <el-button link type="success" size="small" v-if="row.status === 'pending'" @click="handleApprove(row.id, 'approved')">通过</el-button>
              <el-button link type="danger" size="small" v-if="row.status === 'pending'" @click="handleApprove(row.id, 'rejected')">驳回</el-button>
            </template>
          </el-table-column>
        </el-table>
        
        <el-pagination
          v-if="tableData.length > 0"
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @current-change="fetchList"
          @size-change="fetchList"
          style="margin-top: 20px; justify-content: flex-end"
        />
        
        <EmptyState
          v-if="tableData.length === 0 && !loading"
          type="transfer"
          text="暂无调拨记录"
          description="您可以点击上方按钮申请调拨"
        >
          <el-button type="primary" size="small" @click="handleAdd" style="margin-top: 16px">
            <el-icon><Plus /></el-icon>
            申请调拨
          </el-button>
        </EmptyState>
      </template>
    </div>
    
    <el-dialog v-model="dialogVisible" title="申请调拨" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="调出门诊" prop="from_clinic" :rules="[{ required: true }]">
          <el-input v-model="form.from_clinic" placeholder="请输入调出门诊名称" />
        </el-form-item>
        <el-form-item label="调入门诊" prop="to_clinic" :rules="[{ required: true }]">
          <el-input v-model="form.to_clinic" placeholder="请输入调入门诊名称" />
        </el-form-item>
        <el-form-item label="疫苗" prop="vaccine_id" :rules="[{ required: true }]">
          <el-select v-model="form.vaccine_id" placeholder="请选择疫苗" style="width: 100%" filterable @change="onVaccineChange">
            <el-option v-for="v in vaccineList" :key="v.id" :label="v.name" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="批次" prop="batch_id" :rules="[{ required: true }]">
          <el-select v-model="form.batch_id" placeholder="请选择批次" style="width: 100%" :disabled="!form.vaccine_id">
            <el-option v-for="b in batchList" :key="b.id" :label="`${b.batch_no} (库存: ${b.available_quantity})`" :value="b.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="调拨数量" prop="quantity" :rules="[{ required: true }]">
          <el-input-number v-model="form.quantity" :min="1" :max="maxQuantity" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交申请</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { transferApi, vaccineApi, batchApi } from '../../api'
import EmptyState from '../../components/EmptyState.vue'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const error = ref(null)

const vaccineList = ref([])
const batchList = ref([])

const searchForm = reactive({
  status: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  from_clinic: '',
  to_clinic: '',
  vaccine_id: null,
  batch_id: null,
  quantity: 1,
  remark: ''
})

const maxQuantity = computed(() => {
  if (!form.batch_id) return 1
  const batch = batchList.value.find(b => b.id === form.batch_id)
  return batch?.available_quantity || 1
})

const fetchVaccineList = async () => {
  try {
    const res = await vaccineApi.getAll({ pageSize: 1000 })
    vaccineList.value = res.data.list
  } catch (error) {
    console.error('获取疫苗列表失败:', error)
  }
}

const onVaccineChange = async (vaccineId) => {
  form.batch_id = null
  if (!vaccineId) {
    batchList.value = []
    return
  }
  try {
    const res = await batchApi.getAll({ vaccine_id: vaccineId, pageSize: 1000 })
    batchList.value = res.data.list.filter(b => b.available_quantity > 0)
  } catch (error) {
    console.error('获取批次列表失败:', error)
  }
}

const fetchList = async () => {
  loading.value = true
  error.value = null
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    if (searchForm.status) params.status = searchForm.status
    
    const res = await transferApi.getAll(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (err) {
    const status = err.response?.status
    if (status === 403) {
      error.value = { title: '访问受限', type: 'warning', desc: '您没有权限查看调拨数据，请联系管理员' }
    } else {
      error.value = { title: '获取数据失败', type: 'error', desc: err.response?.data?.error || '服务器繁忙，请稍后重试' }
    }
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.status = ''
  pagination.page = 1
  fetchList()
}

const handleAdd = () => {
  Object.keys(form).forEach(key => {
    form[key] = key === 'quantity' ? 1 : key === 'vaccine_id' || key === 'batch_id' ? null : ''
  })
  batchList.value = []
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.from_clinic || !form.to_clinic || !form.vaccine_id || !form.batch_id || !form.quantity) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  submitLoading.value = true
  try {
    await transferApi.create(form)
    ElMessage.success('申请提交成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '申请失败')
  } finally {
    submitLoading.value = false
  }
}

const handleApprove = async (id, status) => {
  const actionText = status === 'approved' ? '通过' : '驳回'
  try {
    await ElMessageBox.confirm(`确定要${actionText}该调拨申请吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: status === 'approved' ? 'success' : 'warning'
    })
    await transferApi.approve(id, { status })
    ElMessage.success(`已${actionText}`)
    fetchList()
  } catch {
  }
}

onMounted(() => {
  fetchVaccineList()
  fetchList()
})
</script>
