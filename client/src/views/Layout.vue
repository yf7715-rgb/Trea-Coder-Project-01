<template>
  <el-container class="layout-container">
    <el-aside width="240px" class="sidebar">
      <div class="logo">
        <el-icon :size="24" color="#409eff"><MedicineBox /></el-icon>
        <span>{{ systemName }}</span>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        router
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409eff"
      >
        <el-menu-item v-for="item in menuItems" :key="item.key" :index="item.path">
          <component :is="getIconComponent(item.icon)" />
          <span>{{ item.name }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    
    <el-container>
      <el-header class="header">
        <div class="header-left">
          <h2>门诊疫苗库存管理系统</h2>
        </div>
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <span class="user-info">
              <el-icon><Avatar /></el-icon>
              {{ userStore.userName }} ({{ userStore.userRoleName }})
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      
      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MedicineBox, DataBoard, Medicine, Box, Calendar, User, Delete, Transfer, Snowflake, Avatar, ArrowDown } from '@element-plus/icons-vue'
import { useUserStore } from '../stores/user'
import { systemApi } from '../api'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)
const menuItems = ref([])
const systemName = ref('疫苗管理系统')

const iconMap = {
  DataBoard, Medicine, Box, Calendar, User, Delete, Transfer, Snowflake
}

const getIconComponent = (iconName) => {
  return iconMap[iconName] || DataBoard
}

const loadMenu = async () => {
  try {
    const res = await systemApi.getUserMenu()
    menuItems.value = res.data.menu
  } catch (e) {
    console.error('加载菜单失败:', e)
    menuItems.value = [
      { key: 'dashboard', name: '仪表盘', icon: 'DataBoard', path: '/dashboard' },
      { key: 'vaccines', name: '疫苗信息', icon: 'Medicine', path: '/vaccines' },
      { key: 'batches', name: '批次管理', icon: 'Box', path: '/batches' },
      { key: 'appointments', name: '预约管理', icon: 'Calendar', path: '/appointments' },
      { key: 'inoculations', name: '接种记录', icon: 'User', path: '/inoculations' },
      { key: 'damages', name: '报损管理', icon: 'Delete', path: '/damages' },
      { key: 'transfers', name: '调拨管理', icon: 'Transfer', path: '/transfers' },
      { key: 'cold-chain', name: '冷链监控', icon: 'Snowflake', path: '/cold-chain' }
    ]
  }
}

onMounted(() => {
  loadMenu()
})

const handleCommand = async (command) => {
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await userStore.logout()
      ElMessage.success('已退出登录')
      router.push('/login')
    } catch {
    }
  }
}
</script>

<style scoped>
.layout-container {
  height: 100%;
}

.sidebar {
  background-color: #304156;
  display: flex;
  flex-direction: column;
}

.logo {
  display: flex;
  align-items: center;
  padding: 20px;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  border-bottom: 1px solid #1f2d3d;
}

.logo span {
  margin-left: 10px;
}

.header {
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.header-left h2 {
  font-size: 18px;
  color: #303133;
  margin: 0;
}

.header-right .user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #606266;
}

.header-right .user-info:hover {
  color: #409eff;
}

.main-content {
  background: #f0f2f5;
  padding: 20px;
}
</style>
