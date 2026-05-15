import React, { useState } from 'react'
import { Home, FileText } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import PrescriptionList from './pages/PrescriptionList'
import PrescriptionDetail from './pages/PrescriptionDetail'

export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [selectedPrescription, setSelectedPrescription] = useState(null)

  const navItems = [
    { key: 'dashboard', label: '首页', icon: Home },
    { key: 'prescriptions', label: '处方列表', icon: FileText }
  ]

  const handleViewPrescription = (id) => {
    setSelectedPrescription(id)
  }

  const handleBackToList = () => {
    setSelectedPrescription(null)
  }

  const handleNavClick = (key) => {
    setCurrentPage(key)
    setSelectedPrescription(null)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f5f7fa' }}>
      <div style={{
        width: '200px',
        backgroundColor: '#fff',
        borderRight: '1px solid #e8e8e8',
        padding: '20px 0',
        flexShrink: 0
      }}>
        <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #f0f0f0', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1890ff', margin: 0 }}>
            处方审核
          </h2>
          <p style={{ fontSize: '12px', color: '#999', margin: '4px 0 0' }}>
            药师工作站
          </p>
        </div>

        <div>
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = currentPage === item.key
            return (
              <div
                key={item.key}
                onClick={() => handleNavClick(item.key)}
                style={{
                  padding: '12px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  backgroundColor: isActive ? '#e6f7ff' : 'transparent',
                  color: isActive ? '#1890ff' : '#666',
                  borderRight: isActive ? '3px solid #1890ff' : 'none',
                  transition: 'all 0.2s'
                }}
              >
                <Icon size={18} />
                <span style={{ fontSize: '14px' }}>{item.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <div style={{ padding: '0 24px', maxWidth: '1200px', margin: '0 auto' }}>
          {currentPage === 'dashboard' && (
            <Dashboard onViewPrescription={handleViewPrescription} />
          )}

          {currentPage === 'prescriptions' && !selectedPrescription && (
            <PrescriptionList onView={handleViewPrescription} />
          )}

          {currentPage === 'prescriptions' && selectedPrescription && (
            <PrescriptionDetail id={selectedPrescription} onBack={handleBackToList} />
          )}
        </div>
      </div>
    </div>
  )
}
