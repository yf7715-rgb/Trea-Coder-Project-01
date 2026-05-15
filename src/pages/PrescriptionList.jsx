import React, { useState, useEffect } from 'react'
import { FileText, Eye } from 'lucide-react'
import { api } from '../services/api'
import Loading from '../components/Loading'
import EmptyState from '../components/EmptyState'
import StatusTag from '../components/StatusTag'

export default function PrescriptionList({ onView }) {
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    loadData()
  }, [activeTab])

  const loadData = async () => {
    setLoading(true)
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
      console.error(error)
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

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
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
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {prescriptions.length === 0 ? (
        <EmptyState message="暂无处方数据" />
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {prescriptions.map(p => (
            <div
              key={p.id}
              style={{
                backgroundColor: '#fff',
                borderRadius: '8px',
                padding: '16px 20px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                transition: 'box-shadow 0.2s',
                ':hover': {
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }
              }}
              onClick={() => onView(p.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '8px',
                  backgroundColor: '#e6f7ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FileText size={22} color="#1890ff" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 500, color: '#333' }}>{p.id}</span>
                    <StatusTag status={p.status} statusMap={api.statusMap} />
                  </div>
                  <div style={{ fontSize: '13px', color: '#666' }}>
                    {p.patient?.name} | {p.diagnosis} | {p.doctor?.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
                    {p.createdAt}
                  </div>
                </div>
              </div>
              <Eye size={18} color="#999" style={{ marginLeft: '16px' }} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
