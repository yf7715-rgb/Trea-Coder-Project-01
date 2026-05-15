<template>
  <div class="cold-chain-list">
    <div class="page-header">
      <h1 class="page-title">冷链监控</h1>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        记录温度
      </el-button>
    </div>
    
    <div class="search-form">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="批次">
          <el-select v-model="searchForm.batch_id" placeholder="选择批次" clearable style="width: 200px" filterable>
            <el-option v-for="b in batchList" :key="b.id" :label="`${b.batch_no} - ${b.vaccine_name}`" :value="b.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchList">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </div>
    
    <div class="table-container">
      <el-table :data="tableData" v-loading="loading" style="width: 100%">
        <el-table-column prop="vaccine_name" label="疫苗名称" />
        <el-table-column prop="batch_no" label="批次号" width="140" />
        <el-table-column prop="temperature" label="温度(℃)" width="120" align="center">
          <template #default="{ row }">
            <span :style="{ color: getTemperatureColor(row.temperature) }" style="font-weight: 600">
              {{ row.temperature }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'normal' ? 'success' : 'danger'" size="small">
              {{ row.status === 'normal' ? '正常' : '异常' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="record_time" label="记录时间" width="160" align="center" />
        <el-table-column prop="recorder_name" label="记录人" width="100" align="center" />
        <el-table-column prop="remark" label="备注" />
      </el-table>
      
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="fetchList"
        @size-change="fetchList"
        style="margin-top: 20px; justify-content: flex-end"
      />
      
      <div v-if="tableData.length === 0 && !loading" class="empty-state">
        <el-icon><Snowflake /></el-icon>
        <p>暂无冷链记录</p>
      </div>
    </div>
    
    <el-dialog v-model="dialogVisible" title="记录温度" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="批次" prop="batch_id" :rules="[{ required: true }]">
          <el-select v-model="form.batch_id" placeholder="请选择批次" style="width: 100%" filterable>
            <el-option v-for="b in batchList" :key="b.id" :label="`${b.batch_no} - ${b.vaccine_name}`" :value="b.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="温度(℃)" prop="temperature" :rules="[{ required: true }]">
          <el-input-number v-model="form.temperature" :min="-80" :max="40" :step="0.5" style="width: 100%" />
          <div v-if="form.temperature" style="margin-top: 8px">
            <el-tag :type="getTemperatureType(form.temperature)">
              {{ form.temperature < 2 || form.temperature > 8 ? '温度异常，请确认' : '温度正常' }}
            </el-tag>
          </div>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio label="normal">正常</el-radio>
            <el-radio label="abnormal">异常</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="异常时请填写原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交记录</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Snowflake } from '@element-plus/icons-vue'
import { coldChainApi, batchApi } from '../../api'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)

const batchList = ref([])

const searchForm = reactive({
  batch_id: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  batch_id: null,
  temperature: 2,
  status: 'normal',
  remark: ''
})

const getTemperatureColor = (temp) => {
  if (temp < 2 || temp > 8) return '#f56c6c'
  return '#67c23a'
}

const getTemperatureType = (temp) => {
  if (temp < 2 || temp > 8) return 'danger'
  return 'success'
}

watch(() => form.temperature, (newVal) => {
  if (newVal < 2 || newVal > 8) {
    form.status = 'abnormal'
  } else {
    form.status = 'normal'
  }
})

const fetchBatchList = async () => {
  try {
    const res = await batchApi.getAll({ pageSize: 1000 })
    batchList.value = res.data.list
  } catch (error) {
    console.error('获取批次列表失败:', error)
  }
}

const fetchList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    if (searchForm.batch_id) params.batch_id = searchForm.batch_id
    
    const res = await coldChainApi.getAll(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (error) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.batch_id = ''
  pagination.page = 1
  fetchList()
}

const handleAdd = () => {
  form.batch_id = null
  form.temperature = 2
  form.status = 'normal'
  form.remark = ''
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.batch_id || form.temperature === undefined) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  submitLoading.value = true
  try {
    await coldChainApi.create(form)
    ElMessage.success('记录成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '记录失败')
  } finally {
    submitLoading.value = false
  }
}

onMounted(() => {
  fetchBatchList()
  fetchList()
})
</script>
