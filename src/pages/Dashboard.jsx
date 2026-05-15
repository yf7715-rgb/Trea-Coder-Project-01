import React, { useState, useEffect } from 'react'
import { FileText, Clock, CheckCircle, XCircle, Package, Activity, ArrowRight, AlertTriangle } from 'lucide-react'
import { api } from '../services/api'
import Loading from '../components/Loading'

const { appConfig, fallbackTexts, statusMap } = api

export default function Dashboard({ onViewPrescription, refreshKey = 0 }) {
  const [stats, setStats] = useState(null)
  const [recentPrescriptions, setRecentPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadData()
  }, [refreshKey])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [statsData, prescriptionsData] = await Promise.all([
        api.getStats(),
        api.getPrescriptions()
      ])
      setStats(statsData)
      setRecentPrescriptions(prescriptionsData.slice(0, 4))
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading />
  if (error) {
    return (
      <div style={{
        padding: '40px 20px',
        textAlign: 'center',
        color: '#ff4d4f'
      }}>
        <AlertTriangle size={48} style={{ marginBottom: '16px' }} />
        <p>{error}</p>
        <button
          onClick={loadData}
          style={{
            marginTop: '16px',
            padding: '8px 20px',
            backgroundColor: '#1890ff',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          {appConfig.retry}
        </button>
      </div>
    )
  }

  const statCards = [
    { label: statusMap.pending.label, value: stats.pending, icon: Clock, color: statusMap.pending.color, bgColor: '#fff7e6' },
    { label: statusMap.approved.label, value: stats.approved, icon: CheckCircle, color: statusMap.approved.color, bgColor: '#f6ffed' },
    { label: statusMap.rejected.label, value: stats.rejected, icon: XCircle, color: statusMap.rejected.color, bgColor: '#fff2f0' },
    { label: statusMap.dispensed.label, value: stats.dispensed, icon: Package, color: statusMap.dispensed.color, bgColor: '#e6f7ff' }
  ]

  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#333', marginBottom: '6px' }}>
          {appConfig.appName}
        </h1>
        <p style={{ color: '#999', fontSize: '13px', margin: 0 }}>
          {appConfig.todayStat.replace('{total}', stats.total)}
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '12px',
        marginBottom: '24px'
      }}>
        {statCards.map((card, i) => {
          const Icon = card.icon
          return (
            <div
              key={i}
              style={{
                backgroundColor: '#fff',
                borderRadius: '8px',
                padding: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  backgroundColor: card.bgColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Icon size={18} color={card.color} />
                </div>
                <span style={{ fontSize: '13px', color: '#666' }}>{card.label}</span>
              </div>
              <div style={{ fontSize: '28px', fontWeight: 600, color: '#333' }}>{card.value}</div>
            </div>
          )
        })}
      </div>

      <div style={{
        backgroundColor: '#fff',
        borderRadius: '8px',
        padding: '16px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#333', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={16} color="#1890ff" />
            {appConfig.recentActivity}
          </h3>
        </div>

        {recentPrescriptions.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999' }}>
            {appConfig.noRecentActivity}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '10px' }}>
            {recentPrescriptions.map(p => (
              <div
                key={p.id}
                onClick={() => onViewPrescription(p.id)}
                style={{
                  padding: '12px 14px',
                  backgroundColor: '#fafafa',
                  borderRadius: '6px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '6px',
                    backgroundColor: '#e6f7ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <FileText size={14} color="#1890ff" />
                  </div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: '#333' }}>{p.id}</div>
                    <div style={{ fontSize: '11px', color: '#999' }}>{p.diagnosis}</div>
                  </div>
                </div>
                <ArrowRight size={14} color="#999" />
              </div>
            ))}
          </div>
        )}
      </div>


    </div>
  )
}
