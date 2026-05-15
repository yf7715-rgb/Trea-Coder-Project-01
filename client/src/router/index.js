import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'

const ROUTE_PERMISSIONS = {
  '/dashboard': 'dashboard',
  '/vaccines': 'vaccines',
  '/batches': 'batches',
  '/appointments': 'appointments',
  '/inoculations': 'inoculations',
  '/damages': 'damages',
  '/transfers': 'transfers',
  '/cold-chain': 'cold-chain'
}

const ROLE_PERMISSIONS = {
  nurse: ['dashboard', 'vaccines', 'batches', 'appointments', 'inoculations'],
  keeper: ['dashboard', 'vaccines', 'batches', 'damages', 'cold-chain'],
  director: ['dashboard', 'vaccines', 'batches', 'appointments', 'inoculations', 'damages', 'transfers', 'cold-chain'],
  service: ['dashboard', 'vaccines', 'batches', 'appointments']
}

function hasPermission(role, path) {
  const module = ROUTE_PERMISSIONS[path]
  if (!module) return true
  return ROLE_PERMISSIONS[role]?.includes(module) ?? false
}

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { requiresGuest: true }
  },
  {
    path: '/forbidden',
    name: 'Forbidden',
    component: () => import('../views/Forbidden.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('../views/Layout.vue'),
    meta: { requiresAuth: true },
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue')
      },
      {
        path: 'vaccines',
        name: 'Vaccines',
        component: () => import('../views/vaccines/List.vue')
      },
      {
        path: 'batches',
        name: 'Batches',
        component: () => import('../views/batches/List.vue')
      },
      {
        path: 'batches/:id',
        name: 'BatchDetail',
        component: () => import('../views/batches/Detail.vue')
      },
      {
        path: 'appointments',
        name: 'Appointments',
        component: () => import('../views/appointments/List.vue')
      },
      {
        path: 'inoculations',
        name: 'Inoculations',
        component: () => import('../views/inoculations/List.vue')
      },
      {
        path: 'damages',
        name: 'Damages',
        component: () => import('../views/damages/List.vue')
      },
      {
        path: 'transfers',
        name: 'Transfers',
        component: () => import('../views/transfers/List.vue')
      },
      {
        path: 'cold-chain',
        name: 'ColdChain',
        component: () => import('../views/coldChain/List.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next('/login')
  } else if (to.meta.requiresGuest && userStore.isLoggedIn) {
    next('/')
  } else if (to.meta.requiresAuth && !hasPermission(userStore.userRole, to.path)) {
    next('/forbidden')
  } else {
    next()
  }
})

export default router
