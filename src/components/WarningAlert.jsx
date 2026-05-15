import React from 'react'
import { AlertTriangle, AlertCircle } from 'lucide-react'

export default function WarningAlert({ warning }) {
  const isDanger = warning.severity === 'danger'
  const color = isDanger ? '#ff4d4f' : '#faad14'
  const Icon = isDanger ? AlertCircle : AlertTriangle

  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      padding: '12px 16px',
      backgroundColor: `${color}15`,
      borderRadius: '6px',
      marginBottom: '8px',
      border: `1px solid ${color}30`
    }}>
      <Icon size={18} color={color} style={{ flexShrink: 0, marginTop: '2px' }} />
      <span style={{ marginLeft: '10px', color: isDanger ? '#cf1322' : '#d48806', fontSize: '14px' }}>
        {warning.message}
      </span>
    </div>
  )
}
