<template>
  <div class="forbidden-container">
    <div class="forbidden-content">
      <el-icon :size="80" color="#f56c6c">
        <Lock />
      </el-icon>
      <h1>403</h1>
      <h2>访问被拒绝</h2>
      <p>您没有权限访问此页面，请联系管理员</p>
      <el-button type="primary" @click="goBack">返回首页</el-button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { Lock } from '@element-plus/icons-vue'

const router = useRouter()

const goBack = () => {
  router.push('/dashboard')
}
</script>

<style scoped>
.forbidden-container {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
}

.forbidden-content {
  text-align: center;
  padding: 60px;
}

.forbidden-content h1 {
  font-size: 80px;
  color: #f56c6c;
  margin: 20px 0 10px;
}

.forbidden-content h2 {
  font-size: 24px;
  color: #303133;
  margin: 0 0 15px;
}

.forbidden-content p {
  font-size: 14px;
  color: #909399;
  margin: 0 0 30px;
}
</style>
