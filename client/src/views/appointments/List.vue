<template>
  <div class="appointment-list">
    <div class="page-header">
      <h1 class="page-title">预约管理</h1>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        新增预约
      </el-button>
    </div>
    
    <div class="search-form">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="预约状态" clearable style="width: 150px">
            <el-option label="待接种" value="pending" />
            <el-option label="已完成" value="completed" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期">
          <el-date-picker v-model="searchForm.date" type="date" placeholder="预约日期" style="width: 180px" value-format="YYYY-MM-DD" />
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
        <template #default>
          <span>{{ error.desc }}</span>
          <el-button link type="primary" size="small" @click="fetchList" style="margin-left: 10px">重试</el-button>
        </template>
      </el-alert>
      
      <template v-if="!error">
        <el-table :data="tableData" v-loading="loading" style="width: 100%">
          <el-table-column prop="appointment_no" label="预约单号" width="160" />
          <el-table-column prop="patient_name" label="患者姓名" width="120" />
          <el-table-column prop="patient_phone" label="联系电话" width="130" />
          <el-table-column prop="vaccine_name" label="疫苗名称" />
          <el-table-column prop="batch_no" label="批次号" width="140" />
          <el-table-column prop="appointment_date" label="预约日期" width="120" align="center" />
          <el-table-column prop="appointment_time" label="预约时间" width="100" align="center" />
          <el-table-column prop="creator_name" label="创建人" width="100" align="center" />
          <el-table-column prop="status" label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 'pending' ? 'warning' : row.status === 'completed' ? 'success' : 'danger'" size="small">
                {{ row.status === 'pending' ? '待接种' : row.status === 'completed' ? '已完成' : '已取消' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" align="center">
            <template #default="{ row }">
              <el-button link type="success" size="small" v-if="row.status === 'pending'" @click="handleComplete(row)">完成接种</el-button>
              <el-button link type="danger" size="small" v-if="row.status === 'pending'" @click="handleCancel(row)">取消预约</el-button>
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
          type="appointment"
          text="暂无预约数据"
          description="您可以点击上方按钮创建新的预约"
        >
          <el-button type="primary" size="small" @click="handleAdd" style="margin-top: 16px">
            <el-icon><Plus /></el-icon>
            新增预约
          </el-button>
        </EmptyState>
      </template>
    </div>
    
    <el-dialog v-model="dialogVisible" title="新增预约" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="患者姓名" prop="patient_name" :rules="[{ required: true }]">
          <el-input v-model="form.patient_name" placeholder="请输入患者姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="patient_phone" :rules="[{ required: true }]">
          <el-input v-model="form.patient_phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="身份证号" prop="patient_idcard">
          <el-input v-model="form.patient_idcard" placeholder="请输入身份证号" />
        </el-form-item>
        <el-form-item label="疫苗" prop="vaccine_id" :rules="[{ required: true }]">
          <el-select v-model="form.vaccine_id" placeholder="请选择疫苗" style="width: 100%" filterable>
            <el-option v-for="v in vaccineList" :key="v.id" :label="v.name" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="预约日期" prop="appointment_date" :rules="[{ required: true }]">
          <el-date-picker v-model="form.appointment_date" type="date" style="width: 100%" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="预约时间" prop="appointment_time" :rules="[{ required: true }]">
          <el-select v-model="form.appointment_time" placeholder="请选择时间段" style="width: 100%">
            <el-option label="08:00-09:00" value="08:00-09:00" />
            <el-option label="09:00-10:00" value="09:00-10:00" />
            <el-option label="10:00-11:00" value="10:00-11:00" />
            <el-option label="14:00-15:00" value="14:00-15:00" />
            <el-option label="15:00-16:00" value="15:00-16:00" />
            <el-option label="16:00-17:00" value="16:00-17:00" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确认预约</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="completeDialogVisible" title="完成接种" width="600px">
      <el-form :model="completeForm" label-width="100px">
        <el-form-item label="患者姓名">
          <el-input :value="currentAppointment?.patient_name" disabled />
        </el-form-item>
        <el-form-item label="疫苗">
          <el-input :value="currentAppointment?.vaccine_name" disabled />
        </el-form-item>
        <el-form-item label="批次号">
          <el-input :value="currentAppointment?.batch_no" disabled />
        </el-form-item>
        <el-form-item label="接种部位" prop="inoculation_site">
          <el-select v-model="completeForm.inoculation_site" placeholder="请选择接种部位" style="width: 100%">
            <el-option label="左上臂" value="左上臂" />
            <el-option label="右上臂" value="右上臂" />
            <el-option label="左大腿" value="左大腿" />
            <el-option label="右大腿" value="右大腿" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="completeForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="completeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleCompleteSubmit">确认完成</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { appointmentApi, vaccineApi, inoculationApi } from '../../api'
import EmptyState from '../../components/EmptyState.vue'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const completeDialogVisible = ref(false)
const error = ref(null)

const vaccineList = ref([])
const currentAppointment = ref(null)

const searchForm = reactive({
  status: '',
  date: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  patient_name: '',
  patient_phone: '',
  patient_idcard: '',
  vaccine_id: null,
  appointment_date: '',
  appointment_time: '',
  remark: ''
})

const completeForm = reactive({
  appointment_id: null,
  patient_name: '',
  patient_phone: '',
  vaccine_id: null,
  batch_id: null,
  inoculation_site: '',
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
    if (searchForm.status) params.status = searchForm.status
    if (searchForm.date) params.date = searchForm.date
    
    const res = await appointmentApi.getAll(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (err) {
    const status = err.response?.status
    if (status === 403) {
      error.value = { title: '访问受限', type: 'warning', desc: '您没有权限查看预约数据，请联系管理员' }
    } else {
      error.value = { title: '获取数据失败', type: 'error', desc: err.response?.data?.error || '服务器繁忙，请稍后重试' }
    }
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.status = ''
  searchForm.date = ''
  pagination.page = 1
  fetchList()
}

const handleAdd = () => {
  Object.keys(form).forEach(key => {
    form[key] = key === 'vaccine_id' ? null : ''
  })
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.patient_name || !form.patient_phone || !form.vaccine_id || !form.appointment_date || !form.appointment_time) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  submitLoading.value = true
  try {
    await appointmentApi.create(form)
    ElMessage.success('预约成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '预约失败')
  } finally {
    submitLoading.value = false
  }
}

const handleComplete = (row) => {
  currentAppointment.value = row
  completeForm.appointment_id = row.id
  completeForm.patient_name = row.patient_name
  completeForm.patient_phone = row.patient_phone
  completeForm.vaccine_id = row.vaccine_id
  completeForm.batch_id = row.batch_id
  completeForm.inoculation_site = ''
  completeForm.remark = ''
  completeDialogVisible.value = true
}

const handleCompleteSubmit = async () => {
  submitLoading.value = true
  try {
    await inoculationApi.create(completeForm)
    ElMessage.success('接种完成')
    completeDialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '操作失败')
  } finally {
    submitLoading.value = false
  }
}

const handleCancel = async (row) => {
  try {
    await ElMessageBox.confirm('确定要取消该预约吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await appointmentApi.cancel(row.id)
    ElMessage.success('取消成功')
    fetchList()
  } catch {
  }
}

onMounted(() => {
  fetchVaccineList()
  fetchList()
})
</script>
