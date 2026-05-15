<template>
  <div class="vaccine-list">
    <div class="page-header">
      <h1 class="page-title">疫苗信息</h1>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        新增疫苗
      </el-button>
    </div>
    
    <div class="search-form">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="疫苗名称/编码/厂家" clearable style="width: 240px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchList">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </div>
    
    <div class="table-container">
      <el-table :data="tableData" v-loading="loading" style="width: 100%">
        <el-table-column prop="code" label="疫苗编码" width="140" />
        <el-table-column prop="name" label="疫苗名称" />
        <el-table-column prop="manufacturer" label="生产厂家" width="180" />
        <el-table-column prop="specification" label="规格" width="140" />
        <el-table-column prop="dosage" label="剂量(ml)" width="100" align="center" />
        <el-table-column prop="storage_condition" label="储存条件" width="140" />
        <el-table-column label="操作" width="180" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="success" size="small" @click="goToBatches(row.id)">查看批次</el-button>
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
        <el-icon><Box /></el-icon>
        <p>暂无疫苗数据</p>
      </div>
    </div>
    
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑疫苗' : '新增疫苗'" width="600px">
      <el-form :model="form" label-width="100px" ref="formRef">
        <el-form-item label="疫苗编码" prop="code" :rules="[{ required: true, message: '请输入疫苗编码' }]">
          <el-input v-model="form.code" placeholder="请输入疫苗编码" />
        </el-form-item>
        <el-form-item label="疫苗名称" prop="name" :rules="[{ required: true, message: '请输入疫苗名称' }]">
          <el-input v-model="form.name" placeholder="请输入疫苗名称" />
        </el-form-item>
        <el-form-item label="生产厂家" prop="manufacturer">
          <el-input v-model="form.manufacturer" placeholder="请输入生产厂家" />
        </el-form-item>
        <el-form-item label="规格" prop="specification">
          <el-input v-model="form.specification" placeholder="如：0.5ml/支" />
        </el-form-item>
        <el-form-item label="剂量(ml)" prop="dosage">
          <el-input-number v-model="form.dosage" :min="0" :step="0.1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="储存条件" prop="storage_condition">
          <el-input v-model="form.storage_condition" placeholder="如：2-8℃冷藏" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElForm } from 'element-plus'
import { Plus, Box } from '@element-plus/icons-vue'
import { vaccineApi } from '../../api'

const router = useRouter()
const formRef = ref()
const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)

const searchForm = reactive({
  keyword: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  id: null,
  code: '',
  name: '',
  manufacturer: '',
  specification: '',
  dosage: 0.5,
  unit: '支',
  storage_condition: '',
  description: ''
})

const fetchList = async () => {
  loading.value = true
  try {
    const res = await vaccineApi.getAll({
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: searchForm.keyword
    })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } catch (error) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.keyword = ''
  pagination.page = 1
  fetchList()
}

const handleAdd = () => {
  isEdit.value = false
  Object.keys(form).forEach(key => {
    form[key] = key === 'dosage' ? 0.5 : key === 'unit' ? '支' : ''
  })
  form.id = null
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.keys(form).forEach(key => {
    form[key] = row[key]
  })
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.code || !form.name) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  submitLoading.value = true
  try {
    if (isEdit.value) {
      await vaccineApi.update(form.id, form)
      ElMessage.success('更新成功')
    } else {
      await vaccineApi.create(form)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '操作失败')
  } finally {
    submitLoading.value = false
  }
}

const goToBatches = (vaccineId) => {
  router.push(`/batches?vaccine_id=${vaccineId}`)
}

onMounted(() => {
  fetchList()
})
</script>
