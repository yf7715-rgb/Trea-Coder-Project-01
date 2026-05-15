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
        <el-icon><Document /></el-icon>
        <p>暂无接种记录</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Document } from '@element-plus/icons-vue'
import { inoculationApi } from '../../api'

const loading = ref(false)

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
  } catch (error) {
    ElMessage.error('获取数据失败')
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
