<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { userService } from '@/services'
import type { User } from '@/types'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()

const users = ref<User[]>([])
const showUserDropdown = ref(false)

const navItems = [
  { path: '/', label: '工作台', icon: 'dashboard' },
  { path: '/orders', label: '配送单', icon: 'orders' },
  { path: '/batches', label: '药品批次', icon: 'batches' },
  { path: '/temperature', label: '温度监控', icon: 'temperature' },
  { path: '/routes', label: '路线追踪', icon: 'routes' },
  { path: '/alarms', label: '超温告警', icon: 'alarms' },
  { path: '/signoff', label: '签收复核', icon: 'signoff' },
  { path: '/rejections', label: '拒收原因', icon: 'rejections' },
  { path: '/quality', label: '质控处理', icon: 'quality' }
]

const isActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const navigateTo = (path: string) => {
  router.push(path)
}

const toggleSidebar = () => {
  appStore.toggleSidebar()
}

const switchUser = async (userId: string) => {
  await appStore.switchUser(userId)
  showUserDropdown.value = false
}

const getRoleLabel = (role: User['role']) => {
  return appStore.roleLabels[role]
}

onMounted(async () => {
  await appStore.fetchCurrentUser()
  const usersResponse = await userService.list()
  users.value = usersResponse.data
})

const sidebarWidth = computed(() => 
  appStore.sidebarCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)'
)
</script>

<template>
  <div class="app-layout">
    <aside 
      class="sidebar"
      :style="{ width: sidebarWidth }"
    >
      <div class="sidebar-header">
        <div class="logo">
          <svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.5 20.4l-6.9-6.9c-.781-.781-.781-2.219 0-3l6.9-6.9c.781-.781 2.219-.781 3 0l6.9 6.9c.781.781.781 2.219 0 3l-6.9 6.9c-.781.781-2.219.781-3 0Z" />
            <path d="M8 12h8" />
            <path d="M12 8v8" />
          </svg>
          <span v-if="!appStore.sidebarCollapsed" class="logo-text">冷链追踪</span>
        </div>
      </div>
      
      <nav class="sidebar-nav">
        <button
          v-for="item in navItems"
          :key="item.path"
          class="nav-item"
          :class="{ active: isActive(item.path) }"
          @click="navigateTo(item.path)"
        >
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <template v-if="item.icon === 'dashboard'">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </template>
            <template v-else-if="item.icon === 'orders'">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <path d="M14 2v6h6" />
              <path d="M10 13H8" />
              <path d="M16 13H8" />
              <path d="M10 17H8" />
              <path d="M16 17H8" />
            </template>
            <template v-else-if="item.icon === 'batches'">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M12 4v16" />
              <path d="M3 10h18" />
              <path d="M3 16h18" />
            </template>
            <template v-else-if="item.icon === 'temperature'">
              <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
            </template>
            <template v-else-if="item.icon === 'routes'">
              <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 3.2c-.78-.42-1.77-.18-2.2.6-.42.78-.18 1.77.6 2.2L8 11l-3.5 3.5C3 16 2.5 18 3 19c1 .5 3 0 4.5-1.5L13 16l5.2 4.8c.78.42 1.77.18 2.2-.6.42-.78.18-1.77-.6-2.2z" />
            </template>
            <template v-else-if="item.icon === 'alarms'">
              <path d="M12 8v4" />
              <path d="M12 16h.01" />
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            </template>
            <template v-else-if="item.icon === 'signoff'">
              <path d="M20 6 9 17l-5-5" />
              <path d="M20 6 9 17l-5-5" />
            </template>
            <template v-else-if="item.icon === 'rejections'">
              <path d="m15 9-6 6" />
              <path d="m9 9 6 6" />
              <path d="M20.05 15a10 10 0 1 1 0-6" />
              <path d="M20 12v.01" />
            </template>
            <template v-else-if="item.icon === 'quality'">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
              <path d="m9 12 2 2 4-4" />
            </template>
          </svg>
          <span v-if="!appStore.sidebarCollapsed" class="nav-text">{{ item.label }}</span>
        </button>
      </nav>
    </aside>
    
    <main class="main-content" :style="{ marginLeft: sidebarWidth }">
      <header class="header">
        <div class="header-left">
          <button class="sidebar-toggle" @click="toggleSidebar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18" />
              <path d="M3 12h18" />
              <path d="M3 18h18" />
            </svg>
          </button>
        </div>
        
        <div class="header-right">
          <div class="user-menu" @click="showUserDropdown = !showUserDropdown">
            <div class="user-avatar">
              {{ appStore.currentUserName.charAt(0) }}
            </div>
            <div class="user-info">
              <div class="user-name">{{ appStore.currentUserName }}</div>
              <div class="user-role">{{ appStore.currentUserRoleLabel }}</div>
            </div>
            <svg class="dropdown-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m6 9 6 6 6-6" />
            </svg>
            
            <div v-if="showUserDropdown" class="dropdown-menu">
              <div class="dropdown-title">切换角色</div>
              <button
                v-for="user in users"
                :key="user.id"
                class="dropdown-item"
                :class="{ active: user.id === appStore.currentUser?.id }"
                @click.stop="switchUser(user.id)"
              >
                <div class="dropdown-avatar">{{ user.name.charAt(0) }}</div>
                <div class="dropdown-info">
                  <div class="dropdown-name">{{ user.name }}</div>
                  <div class="dropdown-role">{{ getRoleLabel(user.role) }}</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </header>
      
      <div class="content-wrapper">
        <slot />
      </div>
    </main>
    
    <Transition name="fade">
      <div v-if="appStore.notification" class="notification" :class="'notification-' + appStore.notification.type">
        <svg class="notification-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <template v-if="appStore.notification.type === 'success'">
            <path d="M20 6 9 17l-5-5" />
          </template>
          <template v-else-if="appStore.notification.type === 'error'">
            <path d="m15 9-6 6" />
            <path d="m9 9 6 6" />
          </template>
          <template v-else-if="appStore.notification.type === 'warning'">
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          </template>
          <template v-else>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </template>
        </svg>
        <span>{{ appStore.notification.message }}</span>
      </div>
    </Transition>
    
    <Transition name="fade">
      <div v-if="appStore.loading" class="global-loading">
        <div class="loading-spinner"></div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  background: var(--color-bg-primary);
}

.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
  color: white;
  z-index: 100;
  display: flex;
  flex-direction: column;
  transition: width var(--transition-slow);
  overflow: hidden;
}

.sidebar-header {
  padding: var(--spacing-lg);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.logo-icon {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  color: var(--color-primary-light);
}

.logo-text {
  font-size: var(--font-size-lg);
  font-weight: 700;
  white-space: nowrap;
}

.sidebar-nav {
  flex: 1;
  padding: var(--spacing-md);
  overflow-y: auto;
}

.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--radius-md);
  color: rgba(255, 255, 255, 0.7);
  transition: all var(--transition-fast);
  margin-bottom: var(--spacing-xs);
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-item.active {
  background: var(--color-primary);
  color: white;
}

.nav-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.nav-text {
  font-size: var(--font-size-sm);
  font-weight: 500;
  white-space: nowrap;
}

.main-content {
  min-height: 100vh;
  transition: margin-left var(--transition-slow);
}

.header {
  position: sticky;
  top: 0;
  height: var(--header-height);
  background: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--spacing-xl);
  z-index: 50;
}

.header-left {
  display: flex;
  align-items: center;
}

.sidebar-toggle {
  padding: var(--spacing-sm);
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  transition: all var(--transition-fast);
}

.sidebar-toggle:hover {
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

.sidebar-toggle svg {
  width: 20px;
  height: 20px;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-menu {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.user-menu:hover {
  background: var(--color-bg-tertiary);
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-full);
  background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: var(--font-size-sm);
}

.user-info {
  display: flex;
  flex-direction: column;
}

.user-name {
  font-weight: 600;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.user-role {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.dropdown-icon {
  width: 16px;
  height: 16px;
  color: var(--color-text-muted);
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + var(--spacing-sm));
  right: 0;
  width: 240px;
  background: var(--color-bg-secondary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  border: 1px solid var(--color-border);
  padding: var(--spacing-sm);
  z-index: 200;
}

.dropdown-title {
  padding: var(--spacing-sm) var(--spacing-md);
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
}

.dropdown-item:hover {
  background: var(--color-bg-tertiary);
}

.dropdown-item.active {
  background: var(--color-primary);
  color: white;
}

.dropdown-item.active .dropdown-name {
  color: white;
}

.dropdown-item.active .dropdown-role {
  color: rgba(255, 255, 255, 0.8);
}

.dropdown-avatar {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: var(--font-size-sm);
}

.dropdown-info {
  text-align: left;
}

.dropdown-name {
  font-weight: 500;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.dropdown-role {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.content-wrapper {
  min-height: calc(100vh - var(--header-height));
}

.global-loading {
  position: fixed;
  inset: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
}

.global-loading .loading-spinner {
  width: 48px;
  height: 48px;
  border-width: 3px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--transition-normal);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .sidebar {
    transform: translateX(-100%);
    width: var(--sidebar-width) !important;
  }
  
  .sidebar.collapsed {
    transform: translateX(-100%);
  }
  
  .main-content {
    margin-left: 0 !important;
  }
  
  .header {
    padding: 0 var(--spacing-md);
  }
  
  .user-info {
    display: none;
  }
}
</style>
