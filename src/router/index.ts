import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('@/views/Dashboard.vue')
  },
  {
    path: '/orders',
    name: 'Orders',
    component: () => import('@/views/Orders.vue')
  },
  {
    path: '/orders/:id',
    name: 'OrderDetail',
    component: () => import('@/views/OrderDetail.vue')
  },
  {
    path: '/batches',
    name: 'Batches',
    component: () => import('@/views/Batches.vue')
  },
  {
    path: '/temperature',
    name: 'Temperature',
    component: () => import('@/views/Temperature.vue')
  },
  {
    path: '/routes',
    name: 'Routes',
    component: () => import('@/views/Routes.vue')
  },
  {
    path: '/alarms',
    name: 'Alarms',
    component: () => import('@/views/Alarms.vue')
  },
  {
    path: '/signoff',
    name: 'SignOff',
    component: () => import('@/views/SignOff.vue')
  },
  {
    path: '/rejections',
    name: 'Rejections',
    component: () => import('@/views/Rejections.vue')
  },
  {
    path: '/quality',
    name: 'Quality',
    component: () => import('@/views/Quality.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

export default router
