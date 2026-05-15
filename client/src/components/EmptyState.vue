<template>
  <div class="empty-state" :class="type">
    <el-icon :size="60" class="empty-icon">
      <component :is="iconName" />
    </el-icon>
    <p class="empty-text">{{ text }}</p>
    <p v-if="description" class="empty-desc">{{ description }}</p>
    <slot />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { 
  Document, 
  Box, 
  Calendar, 
  User, 
  Delete, 
  Transfer, 
  Snowflake,
  WarningFilled
} from '@element-plus/icons-vue'

const props = defineProps({
  type: {
    type: String,
    default: 'default'
  },
  icon: String,
  text: {
    type: String,
    default: '暂无数据'
  },
  description: String
})

const iconMap = {
  document: Document,
  box: Box,
  calendar: Calendar,
  user: User,
  delete: Delete,
  transfer: Transfer,
  snowflake: Snowflake,
  warning: WarningFilled
}

const iconName = computed(() => {
  if (props.icon) return iconMap[props.icon] || Document
  switch (props.type) {
    case 'batch': return Box
    case 'appointment': return Calendar
    case 'inoculation': return User
    case 'damage': return Delete
    case 'transfer': return Transfer
    case 'coldchain': return Snowflake
    default: return Document
  }
})
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #909399;
}

.empty-icon {
  margin-bottom: 16px;
  opacity: 0.4;
}

.empty-text {
  font-size: 14px;
  margin: 0 0 8px;
}

.empty-desc {
  font-size: 12px;
  color: #c0c4cc;
  margin: 0;
}

.warning .empty-icon {
  color: #e6a23c;
  opacity: 0.8;
}
</style>
