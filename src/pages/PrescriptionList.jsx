import React, { useState, useEffect } from 'react'
import { FileText, Eye, AlertTriangle } from 'lucide-react'
import { api } from '../services/api'
import Loading from '../components/Loading'
import EmptyState from '../components/EmptyState'
import StatusTag from '../components/StatusTag'

const { appConfig, fallbackTexts } = api

export default function PrescriptionList({ onView, currentRole = 'pharmacist', refreshKey = 0 }) {
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    loadData()
  }, [activeTab, refreshKey])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getPrescriptions(activeTab === 'all' ? null : activeTab)
      const dataWithDetails = await Promise.all(
        data.map(async (p) => {
          const patient = await api.getPatient(p.patientId)
          const doctor = await api.getDoctor(p.doctorId)
          return { ...p, patient, doctor }
        })
      )
      setPrescriptions(dataWithDetails)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待审核' },
    { key: 'approved', label: '已审核' },
    { key: 'rejected', label: '已退回' },
    { key: 'dispensed', label: '已发药' }
  ]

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

  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{
        display: 'flex',
        gap: '8px',
        marginBottom: '20px',
        flexWrap: 'wrap',
        overflowX: 'auto',
        paddingBottom: '4px'
      }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              backgroundColor: activeTab === tab.key ? '#1890ff' : '#fff',
              color: activeTab === tab.key ? '#fff' : '#666',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              whiteSpace: 'nowrap',
              fontSize: '14px'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {prescriptions.length === 0 ? (
        <EmptyState message={appConfig.emptyPrescriptions} />
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {prescriptions.map(p => (
            <div
              key={p.id}
              onClick={() => onView(p.id)}
              style={{
                backgroundColor: '#fff',
                borderRadius: '8px',
                padding: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                cursor: 'pointer',
                transition: 'box-shadow 0.2s'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
                marginBottom: '12px',
                flexWrap: 'wrap'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '8px',
                    backgroundColor: '#e6f7ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <FileText size={20} color="#1890ff" />
                  </div>
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '4px',
                      flexWrap: 'wrap'
                    }}>
                      <span style={{ fontWeight: 500, color: '#333', fontSize: '14px' }}>{p.id}</span>
                      <StatusTag status={p.status} statusMap={api.statusMap} />
                    </div>
                    <div style={{ fontSize: '13px', color: '#666' }}>
                      {p.patient?.name} | {p.patient?.gender} | {p.patient?.age}岁
                    </div>
                  </div>
                </div>
                <Eye size={18} color="#999" style={{ flexShrink: 0 }} />
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px'
              }}>
                <div style={{ fontSize: '12px', color: '#999' }}>
                  {p.diagnosis}
                </div>
                <div style={{ fontSize: '12px', color: '#999' }}>
                  {p.createdAt}
                </div>
              </div>
              {currentRole === 'doctor' && p.status === 'rejected' && (
                <div style={{
                  marginTop: '12px',
                  padding: '8px 12px',
                  backgroundColor: '#fff2f0',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: '#cf1322'
                }}>
                  ⚠️ {p.rejectReason || fallbackTexts.defaultRejectReason}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
