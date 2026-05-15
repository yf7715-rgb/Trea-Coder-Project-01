import React from 'react'

export default function Loading() {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '60px 20px'
    }}>
      <div style={{
        width: '40px',
        height: '40px',
        border: '4px solid #e8e8e8',
        borderTopColor: '#1890ff',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite'
      }} />
      <span style={{ marginLeft: '12px', color: '#666' }}>加载中...</span>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
