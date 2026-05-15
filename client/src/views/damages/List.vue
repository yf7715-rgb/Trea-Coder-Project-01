<template>
  <div class="damage-list">
    <div class="page-header">
      <h1 class="page-title">报损记录</h1>
    </div>
    
    <div class="table-container">
      <el-table :data="tableData" v-loading="loading" style="width: 100%">
        <el-table-column prop="vaccine_name" label="疫苗名称" />
        <el-table-column prop="batch_no" label="批次号" width="140" />
        <el-table-column prop="quantity" label="报损数量" width="100" align="center" />
        <el-table-column prop="reason" label="报损原因" width="120" align="center" />
        <el-table-column prop="damage_date" label="报损日期" width="120" align="center" />
        <el-table-column prop="reporter_name" label="上报人" width="100" align="center" />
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
        <el-icon><Delete /></el-icon>
        <p>暂无报损记录</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import { damageApi } from '../../api'

const loading = ref(false)

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])

const fetchList = async () => {
  loading.value = true
  try {
    const res = await damageApi.getAll({
      page: pagination.page,
      pageSize: pagination.pageSize
    })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (error) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchList()
})
</script>
