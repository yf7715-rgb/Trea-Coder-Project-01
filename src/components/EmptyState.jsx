import React from 'react'
import { Inbox } from 'lucide-react'

export default function EmptyState({ message = '暂无数据' }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '60px 20px',
      color: '#999'
    }}>
      <Inbox size={48} style={{ marginBottom: '16px', opacity: 0.4 }} />
      <span>{message}</span>
    </div>
  )
}
