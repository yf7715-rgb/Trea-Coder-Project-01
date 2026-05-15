<template>
  <div class="inoculation-list">
    <div class="page-header">
      <h1 class="page-title">接种记录</h1>
    </div>
    
    <div class="search-form">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="开始日期">
          <el-date-picker v-model="searchForm.start_date" type="date" placeholder="开始日期" style="width: 180px" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="结束日期">
          <el-date-picker v-model="searchForm.end_date" type="date" placeholder="结束日期" style="width: 180px" value-format="YYYY-MM-DD" />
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
          <el-table-column prop="patient_name" label="患者姓名" width="120" />
          <el-table-column prop="patient_phone" label="联系电话" width="130" />
          <el-table-column prop="vaccine_name" label="疫苗名称" />
          <el-table-column prop="batch_no" label="批次号" width="140" />
          <el-table-column prop="inoculation_site" label="接种部位" width="100" align="center" />
          <el-table-column prop="nurse_name" label="接种护士" width="100" align="center" />
          <el-table-column prop="inoculation_date" label="接种时间" width="160" align="center" />
          <el-table-column prop="appointment_no" label="关联预约" width="140">
            <template #default="{ row }">
              <el-tag v-if="row.appointment_no" type="info" size="small">{{ row.appointment_no }}</el-tag>
              <span v-else class="text-gray">-</span>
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
          type="inoculation"
          text="暂无接种记录"
          description="完成接种后将显示记录"
        />
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { inoculationApi } from '../../api'
import EmptyState from '../../components/EmptyState.vue'

const loading = ref(false)
const error = ref(null)

const searchForm = reactive({
  start_date: '',
  end_date: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])

const fetchList = async () => {
  loading.value = true
  error.value = null
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    if (searchForm.start_date) params.start_date = searchForm.start_date
    if (searchForm.end_date) params.end_date = searchForm.end_date
    
    const res = await inoculationApi.getAll(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (err) {
    const status = err.response?.status
    if (status === 403) {
      error.value = { title: '访问受限', type: 'warning', desc: '您没有权限查看接种记录，请联系管理员' }
    } else {
      error.value = { title: '获取数据失败', type: 'error', desc: err.response?.data?.error || '服务器繁忙，请稍后重试' }
    }
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.start_date = ''
  searchForm.end_date = ''
  pagination.page = 1
  fetchList()
}

onMounted(() => {
  fetchList()
})
</script>
