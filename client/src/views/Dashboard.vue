<template>
  <div class="dashboard">
    <div class="page-header">
      <h1 class="page-title">仪表盘</h1>
    </div>
    
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-value">{{ statistics.total_count || 0 }}</div>
          <div class="stat-label">总接种人次</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-value" style="color: #67c23a">{{ statistics.today_count || 0 }}</div>
          <div class="stat-label">今日接种</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-value" style="color: #e6a23c">{{ vaccineCount }}</div>
          <div class="stat-label">疫苗种类</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-value" style="color: #f56c6c">{{ expiryWarningList.length }}</div>
          <div class="stat-label">近效期预警</div>
        </div>
      </el-col>
    </el-row>
    
    <div v-if="expiryWarningList.length > 0" class="warning-card">
      <div class="warning-title">
        <el-icon><Warning /></el-icon>
        近效期疫苗预警
      </div>
      <div v-for="item in expiryWarningList" :key="item.id" class="warning-item">
        {{ item.vaccine_name }} - 批次号: {{ item.batch_no }} - 剩余 {{ item.available_quantity }} 支 - 
        有效期至: {{ item.expiry_date }} - {{ item.warning_level }}
      </div>
    </div>
    
    <el-row :gutter="20" class="content-row">
      <el-col :span="12">
        <div class="table-container">
          <h3 style="margin-bottom: 16px; color: #303133">疫苗接种统计 Top5</h3>
          <el-table :data="statistics.vaccine_stats || []" style="width: 100%">
            <el-table-column prop="name" label="疫苗名称" />
            <el-table-column prop="count" label="接种人次" width="120" align="center" />
          </el-table>
          <div v-if="!statistics.vaccine_stats || statistics.vaccine_stats.length === 0" class="empty-state">
            <el-icon><DataLine /></el-icon>
            <p>暂无接种数据</p>
          </div>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="table-container">
          <h3 style="margin-bottom: 16px; color: #303133">快捷操作</h3>
          <el-row :gutter="16">
            <el-col :span="12" style="margin-bottom: 16px">
              <el-button type="primary" size="large" style="width: 100%" @click="$router.push('/batches')">
                <el-icon><Plus /></el-icon>
                疫苗入库
              </el-button>
            </el-col>
            <el-col :span="12" style="margin-bottom: 16px">
              <el-button type="success" size="large" style="width: 100%" @click="$router.push('/appointments')">
                <el-icon><Calendar /></el-icon>
                预约登记
              </el-button>
            </el-col>
            <el-col :span="12">
              <el-button type="warning" size="large" style="width: 100%" @click="$router.push('/inoculations')">
                <el-icon><User /></el-icon>
                接种登记
              </el-button>
            </el-col>
            <el-col :span="12">
              <el-button type="danger" size="large" style="width: 100%" @click="$router.push('/damages')">
                <el-icon><Delete /></el-icon>
                报损登记
              </el-button>
            </el-col>
          </el-row>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Warning, DataLine, Plus, Calendar, User, Delete } from '@element-plus/icons-vue'
import { inoculationApi, batchApi, vaccineApi } from '../api'

const statistics = ref({})
const expiryWarningList = ref([])
const vaccineCount = ref(0)

const fetchStatistics = async () => {
  try {
    const res = await inoculationApi.getStatistics()
    statistics.value = res.data
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

const fetchExpiryWarning = async () => {
  try {
    const res = await batchApi.getExpiryWarning()
    expiryWarningList.value = res.data
  } catch (error) {
    console.error('获取预警数据失败:', error)
  }
}

const fetchVaccineCount = async () => {
  try {
    const res = await vaccineApi.getAll({ pageSize: 1000 })
    vaccineCount.value = res.data.total
  } catch (error) {
    console.error('获取疫苗数量失败:', error)
  }
}

onMounted(() => {
  fetchStatistics()
  fetchExpiryWarning()
  fetchVaccineCount()
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.stats-row {
  margin-bottom: 20px;
}

.content-row {
  margin-top: 20px;
}
</style>
