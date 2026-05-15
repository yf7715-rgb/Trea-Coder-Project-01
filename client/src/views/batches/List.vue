<template>
  <div class="batch-list">
    <div class="page-header">
      <h1 class="page-title">批次管理</h1>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        疫苗入库
      </el-button>
    </div>
    
    <div class="search-form">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="疫苗">
          <el-select v-model="searchForm.vaccine_id" placeholder="选择疫苗" clearable style="width: 200px">
            <el-option v-for="v in vaccineList" :key="v.id" :label="v.name" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.expiry_warning" placeholder="有效期状态" clearable style="width: 150px">
            <el-option label="近效期预警" value="true" />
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
          <el-table-column prop="vaccine_name" label="疫苗名称" />
          <el-table-column prop="batch_no" label="批次号" width="160" />
          <el-table-column prop="manufacture_date" label="生产日期" width="120" align="center" />
          <el-table-column prop="expiry_date" label="有效期至" width="120" align="center">
            <template #default="{ row }">
              <span :style="{ color: row.expiry_status === 'critical' ? '#f56c6c' : row.expiry_status === 'warning' ? '#e6a23c' : '' }">
                {{ row.expiry_date }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="total_quantity" label="总数量" width="100" align="center" />
          <el-table-column prop="reserved_quantity" label="已预约" width="100" align="center" />
          <el-table-column prop="used_quantity" label="已使用" width="100" align="center" />
          <el-table-column prop="available_quantity" label="可用库存" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.available_quantity === 0 ? 'danger' : 'success'" size="small">
                {{ row.available_quantity }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="效期状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.expiry_status === 'normal' ? 'success' : row.expiry_status === 'warning' ? 'warning' : 'danger'" size="small">
                {{ row.expiry_status === 'normal' ? '正常' : row.expiry_status === 'warning' ? '近效期' : '已过期' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="220" align="center">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="goToDetail(row.id)">详情</el-button>
              <el-button link type="success" size="small" @click="handleInoculate(row)">接种</el-button>
              <el-button link type="danger" size="small" @click="handleDamage(row)">报损</el-button>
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
          type="batch"
          text="暂无批次数据"
          description="您可以点击上方按钮进行疫苗入库"
        >
          <el-button type="primary" size="small" @click="handleAdd" style="margin-top: 16px">
            <el-icon><Plus /></el-icon>
            疫苗入库
          </el-button>
        </EmptyState>
      </template>
    </div>
    
    <el-dialog v-model="dialogVisible" title="疫苗入库" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="疫苗" prop="vaccine_id" :rules="[{ required: true }]">
          <el-select v-model="form.vaccine_id" placeholder="请选择疫苗" style="width: 100%">
            <el-option v-for="v in vaccineList" :key="v.id" :label="v.name" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="批次号" prop="batch_no" :rules="[{ required: true }]">
          <el-input v-model="form.batch_no" placeholder="请输入批次号" />
        </el-form-item>
        <el-form-item label="生产日期" prop="manufacture_date" :rules="[{ required: true }]">
          <el-date-picker v-model="form.manufacture_date" type="date" style="width: 100%" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="有效期至" prop="expiry_date" :rules="[{ required: true }]">
          <el-date-picker v-model="form.expiry_date" type="date" style="width: 100%" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="入库数量" prop="quantity" :rules="[{ required: true }]">
          <el-input-number v-model="form.quantity" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="储存温度" prop="storage_temp">
          <el-input-number v-model="form.storage_temp" :min="-80" :max="30" :step="0.5" style="width: 100%" placeholder="℃" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确认入库</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="inoculateDialogVisible" title="接种登记" width="600px">
      <el-form :model="inoculateForm" label-width="100px">
        <el-form-item label="疫苗">
          <el-input :value="currentBatch?.vaccine_name" disabled />
        </el-form-item>
        <el-form-item label="批次号">
          <el-input :value="currentBatch?.batch_no" disabled />
        </el-form-item>
        <el-form-item label="患者姓名" prop="patient_name" :rules="[{ required: true }]">
          <el-input v-model="inoculateForm.patient_name" placeholder="请输入患者姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="patient_phone" :rules="[{ required: true }]">
          <el-input v-model="inoculateForm.patient_phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="接种部位" prop="inoculation_site">
          <el-select v-model="inoculateForm.inoculation_site" placeholder="请选择接种部位" style="width: 100%">
            <el-option label="左上臂" value="左上臂" />
            <el-option label="右上臂" value="右上臂" />
            <el-option label="左大腿" value="左大腿" />
            <el-option label="右大腿" value="右大腿" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="inoculateForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="inoculateDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleInoculateSubmit">确认接种</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="damageDialogVisible" title="报损登记" width="600px">
      <el-form :model="damageForm" label-width="100px">
        <el-form-item label="疫苗">
          <el-input :value="currentBatch?.vaccine_name" disabled />
        </el-form-item>
        <el-form-item label="批次号">
          <el-input :value="currentBatch?.batch_no" disabled />
        </el-form-item>
        <el-form-item label="可用库存">
          <el-input :value="currentBatch?.available_quantity" disabled />
        </el-form-item>
        <el-form-item label="报损数量" prop="quantity" :rules="[{ required: true }]">
          <el-input-number v-model="damageForm.quantity" :min="1" :max="currentBatch?.available_quantity || 0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="报损原因" prop="reason" :rules="[{ required: true }]">
          <el-select v-model="damageForm.reason" placeholder="请选择报损原因" style="width: 100%">
            <el-option label="过期" value="过期" />
            <el-option label="破损" value="破损" />
            <el-option label="污染" value="污染" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="报损日期" prop="damage_date" :rules="[{ required: true }]">
          <el-date-picker v-model="damageForm.damage_date" type="date" style="width: 100%" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="damageForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="damageDialogVisible = false">取消</el-button>
        <el-button type="danger" :loading="submitLoading" @click="handleDamageSubmit">确认报损</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { batchApi, vaccineApi, inoculationApi, damageApi } from '../../api'
import EmptyState from '../../components/EmptyState.vue'

const router = useRouter()
const route = useRoute()
const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const inoculateDialogVisible = ref(false)
const damageDialogVisible = ref(false)
const error = ref(null)

const vaccineList = ref([])
const currentBatch = ref(null)

const searchForm = reactive({
  vaccine_id: route.query.vaccine_id || '',
  expiry_warning: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  vaccine_id: null,
  batch_no: '',
  manufacture_date: '',
  expiry_date: '',
  quantity: 100,
  storage_temp: 2,
  remark: ''
})

const inoculateForm = reactive({
  patient_name: '',
  patient_phone: '',
  vaccine_id: null,
  batch_id: null,
  inoculation_site: '',
  remark: ''
})

const damageForm = reactive({
  batch_id: null,
  quantity: 1,
  reason: '',
  damage_date: '',
  remark: ''
})

const fetchVaccineList = async () => {
  try {
    const res = await vaccineApi.getAll({ pageSize: 1000 })
    vaccineList.value = res.data.list
  } catch (error) {
    console.error('获取疫苗列表失败:', error)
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
    if (searchForm.vaccine_id) params.vaccine_id = searchForm.vaccine_id
    if (searchForm.expiry_warning) params.expiry_warning = searchForm.expiry_warning
    
    const res = await batchApi.getAll(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (err) {
    const status = err.response?.status
    if (status === 403) {
      error.value = { title: '访问受限', type: 'warning', desc: '您没有权限查看批次数据，请联系管理员' }
    } else {
      error.value = { title: '获取数据失败', type: 'error', desc: err.response?.data?.error || '服务器繁忙，请稍后重试' }
    }
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.vaccine_id = ''
  searchForm.expiry_warning = ''
  pagination.page = 1
  fetchList()
}

const handleAdd = () => {
  Object.keys(form).forEach(key => {
    form[key] = key === 'quantity' ? 100 : key === 'storage_temp' ? 2 : ''
  })
  form.vaccine_id = null
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.vaccine_id || !form.batch_no || !form.manufacture_date || !form.expiry_date || !form.quantity) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  submitLoading.value = true
  try {
    await batchApi.create(form)
    ElMessage.success('入库成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '入库失败')
  } finally {
    submitLoading.value = false
  }
}

const handleInoculate = (row) => {
  if (row.available_quantity <= 0) {
    ElMessage.warning('该批次库存不足')
    return
  }
  currentBatch.value = row
  inoculateForm.vaccine_id = row.vaccine_id
  inoculateForm.batch_id = row.id
  inoculateForm.patient_name = ''
  inoculateForm.patient_phone = ''
  inoculateForm.inoculation_site = ''
  inoculateForm.remark = ''
  inoculateDialogVisible.value = true
}

const handleInoculateSubmit = async () => {
  if (!inoculateForm.patient_name || !inoculateForm.patient_phone) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  submitLoading.value = true
  try {
    await inoculationApi.create(inoculateForm)
    ElMessage.success('接种登记成功')
    inoculateDialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '登记失败')
  } finally {
    submitLoading.value = false
  }
}

const handleDamage = (row) => {
  if (row.available_quantity <= 0) {
    ElMessage.warning('该批次无可用库存')
    return
  }
  currentBatch.value = row
  damageForm.batch_id = row.id
  damageForm.quantity = 1
  damageForm.reason = ''
  damageForm.damage_date = new Date().toISOString().split('T')[0]
  damageForm.remark = ''
  damageDialogVisible.value = true
}

const handleDamageSubmit = async () => {
  if (!damageForm.quantity || !damageForm.reason || !damageForm.damage_date) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  submitLoading.value = true
  try {
    await damageApi.create(damageForm)
    ElMessage.success('报损登记成功')
    damageDialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '登记失败')
  } finally {
    submitLoading.value = false
  }
}

const goToDetail = (id) => {
  router.push(`/batches/${id}`)
}

onMounted(() => {
  fetchVaccineList()
  fetchList()
})
</script>
