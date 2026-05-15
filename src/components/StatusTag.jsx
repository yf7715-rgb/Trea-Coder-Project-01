import React from 'react'

export default function StatusTag({ status, statusMap }) {
  const info = statusMap[status] || { label: '未知', color: '#999' }
  
  return (
    <span style={{
      display: 'inline-block',
      padding: '4px 12px',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: 500,
      color: info.color,
      backgroundColor: `${info.color}15`
    }}>
      {info.label}
    </span>
  )
}
