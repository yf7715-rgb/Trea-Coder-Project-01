import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@/types'
import { userService } from '@/services'

export const useAppStore = defineStore('app', () => {
  const loading = ref(false)
  const currentUser = ref<User | null>(null)
  const sidebarCollapsed = ref(false)
  const notification = ref<{
    show: boolean
    type: 'success' | 'error' | 'warning' | 'info'
    message: string
  } | null>(null)

  const roleLabels: Record<User['role'], string> = {
    dispatcher: '药房调度员',
    driver: '冷链司机',
    pharmacist: '收货药师',
    quality_control: '质控负责人'
  }

  const currentUserRole = computed(() => currentUser.value?.role || null)
  const currentUserName = computed(() => currentUser.value?.name || '')
  const currentUserRoleLabel = computed(() =>
    currentUser.value ? roleLabels[currentUser.value.role] : ''
  )

  async function fetchCurrentUser() {
    loading.value = true
    try {
      const response = await userService.get('user-001')
      if (response.data) {
        currentUser.value = response.data
      }
    } catch (error) {
      console.error('Failed to fetch user:', error)
    } finally {
      loading.value = false
    }
  }

  async function switchUser(userId: string) {
    loading.value = true
    try {
      const response = await userService.get(userId)
      if (response.data) {
        currentUser.value = response.data
        showNotification('success', `已切换用户：${response.data.name}`)
      }
    } catch (error) {
      console.error('Failed to switch user:', error)
    } finally {
      loading.value = false
    }
  }

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function showNotification(type: 'success' | 'error' | 'warning' | 'info', message: string) {
    notification.value = { show: true, type, message }
    setTimeout(() => {
      notification.value = null
    }, 3000)
  }

  function setLoading(value: boolean) {
    loading.value = value
  }

  return {
    loading,
    currentUser,
    sidebarCollapsed,
    notification,
    roleLabels,
    currentUserRole,
    currentUserName,
    currentUserRoleLabel,
    fetchCurrentUser,
    switchUser,
    toggleSidebar,
    showNotification,
    setLoading
  }
})
