import { defineStore } from 'pinia'
import { authApi } from '../api'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: JSON.parse(localStorage.getItem('user') || 'null')
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    userName: (state) => state.user?.name || '',
    userRole: (state) => state.user?.role || '',
    userRoleName: (state) => state.user?.roleName || ''
  },

  actions: {
    async login(username, password) {
      const response = await authApi.login({ username, password })
      this.token = response.data.token
      this.user = response.data.user
      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
      return response.data
    },

    async logout() {
      try {
        await authApi.logout()
      } finally {
        this.token = ''
        this.user = null
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
    },

    async fetchCurrentUser() {
      const response = await authApi.getCurrentUser()
      this.user = response.data.user
      localStorage.setItem('user', JSON.stringify(response.data.user))
      return response.data
    }
  }
})
