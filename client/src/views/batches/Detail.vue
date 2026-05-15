<template>
  <div class="batch-detail">
    <div class="page-header">
      <h1 class="page-title">批次详情</h1>
      <el-button @click="$router.back()">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
    </div>
    
    <div class="detail-card" v-loading="loading">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="疫苗名称">{{ batch.vaccine_name }}</el-descriptions-item>
        <el-descriptions-item label="批次号">{{ batch.batch_no }}</el-descriptions-item>
        <el-descriptions-item label="生产厂家">{{ batch.manufacturer }}</el-descriptions-item>
        <el-descriptions-item label="规格">{{ batch.specification }}</el-descriptions-item>
        <el-descriptions-item label="生产日期">{{ batch.manufacture_date }}</el-descriptions-item>
        <el-descriptions-item label="有效期至">
          <el-tag :type="getExpiryStatusType(batch.expiry_status)">
            {{ batch.expiry_date }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="入库数量">{{ batch.quantity }} 支</el-descriptions-item>
        <el-descriptions-item label="入库时间">{{ batch.created_at }}</el-descriptions-item>
      </el-descriptions>
      
      <el-divider />
      
      <h3 style="margin-bottom: 16px">库存情况</h3>
      <el-row :gutter="20">
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-value" style="color: #409eff">{{ batch.total_quantity || 0 }}</div>
            <div class="stat-label">总数量</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-value" style="color: #e6a23c">{{ batch.reserved_quantity || 0 }}</div>
            <div class="stat-label">已预约</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-value" style="color: #67c23a">{{ batch.used_quantity || 0 }}</div>
            <div class="stat-label">已使用</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-value" style="color: #909399">{{ batch.damaged_quantity || 0 }}</div>
            <div class="stat-label">已报损</div>
          </div>
        </el-col>
      </el-row>
      
      <div style="text-align: center; margin-top: 20px; padding: 20px; background: #f5f7fa; border-radius: 8px">
        <div style="font-size: 24px; font-weight: 600; color: #67c23a; margin-bottom: 8px">
          可用库存: {{ batch.available_quantity || 0 }} 支
        </div>
        <el-progress 
          :percentage="Math.round(((batch.total_quantity - batch.available_quantity) / batch.total_quantity) * 100) || 0" 
          :stroke-width="20"
          status="success"
          style="width: 60%; margin: 0 auto"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { batchApi } from '../../api'

const route = useRoute()
const loading = ref(false)
const batch = ref({})

const getExpiryStatusType = (status) => {
  return status === 'normal' ? 'success' : status === 'warning' ? 'warning' : 'danger'
}

const fetchDetail = async () => {
  loading.value = true
  try {
    const res = await batchApi.getById(route.params.id)
    batch.value = res.data
  } catch (error) {
    ElMessage.error('获取详情失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchDetail()
})
</script>
