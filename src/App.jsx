import React, { useState, useEffect } from 'react'
import { Home, FileText, User, Menu, X } from 'lucide-react'
import { api } from './services/api'
import Dashboard from './pages/Dashboard'
import PrescriptionList from './pages/PrescriptionList'
import PrescriptionDetail from './pages/PrescriptionDetail'

const { appConfig } = api

export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [selectedPrescription, setSelectedPrescription] = useState(null)
  const [currentRole, setCurrentRole] = useState('pharmacist')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dataRefreshKey, setDataRefreshKey] = useState(0)

  useEffect(() => {
    if (selectedPrescription) {
      setCurrentPage('prescriptions')
    }
  }, [selectedPrescription])

  const navItems = [
    { key: 'dashboard', label: appConfig.dashboard, icon: Home },
    { key: 'prescriptions', label: appConfig.prescriptionList, icon: FileText }
  ]

  const roles = [
    { key: 'pharmacist', label: appConfig.pharmacistLabel },
    { key: 'doctor', label: appConfig.doctorLabel }
  ]

  const handleViewPrescription = (id) => {
    setSelectedPrescription(id)
    setCurrentPage('prescriptions')
    setMobileMenuOpen(false)
  }

  const handleBackToList = () => {
    setSelectedPrescription(null)
  }

  const handleNavClick = (key) => {
    setCurrentPage(key)
    setSelectedPrescription(null)
    setMobileMenuOpen(false)
  }

  const handlePrescriptionUpdate = () => {
    setDataRefreshKey(prev => prev + 1)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f5f7fa' }}>
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '56px',
        backgroundColor: '#fff',
        borderBottom: '1px solid #e8e8e8',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              borderRadius: '6px'
            }}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#1890ff', margin: 0 }}>
            {appConfig.appName}
          </h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {roles.map(role => (
            <button
              key={role.key}
              onClick={() => setCurrentRole(role.key)}
              style={{
                padding: '6px 12px',
                border: '1px solid',
                borderRadius: '4px',
                fontSize: '13px',
                cursor: 'pointer',
                backgroundColor: currentRole === role.key ? '#1890ff' : '#fff',
                color: currentRole === role.key ? '#fff' : '#666',
                borderColor: currentRole === role.key ? '#1890ff' : '#d9d9d9'
              }}
            >
              {role.label}
            </button>
          ))}
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          style={{
            position: 'fixed',
            top: '56px',
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
            zIndex: 99
          }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            style={{
              width: '240px',
              height: '100%',
              backgroundColor: '#fff',
              padding: '16px 0'
            }}
            onClick={e => e.stopPropagation()}
          >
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
                    color: isActive ? '#1890ff' : '#666'
                  }}
                >
                  <Icon size={18} />
                  <span style={{ fontSize: '14px' }}>{item.label}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div style={{
        width: '200px',
        backgroundColor: '#fff',
        borderRight: '1px solid #e8e8e8',
        padding: '20px 0',
        flexShrink: 0,
        display: 'none'
      }}>
        <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #f0f0f0', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1890ff', margin: 0 }}>
            {appConfig.appName}
          </h2>
          <p style={{ fontSize: '12px', color: '#999', margin: '4px 0 0' }}>
            {currentRole === 'pharmacist' ? appConfig.pharmacistStation : appConfig.doctorStation}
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

        <div style={{ marginTop: 'auto', padding: '16px 20px', borderTop: '1px solid #f0f0f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <User size={18} color="#666" />
            <span style={{ fontSize: '14px', color: '#333' }}>
              {appConfig.currentRole}：{currentRole === 'pharmacist' ? appConfig.pharmacistLabel : appConfig.doctorLabel}
            </span>
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', paddingTop: '56px' }}>
        <div style={{ padding: '16px', maxWidth: '1200px', margin: '0 auto' }}>
          {currentPage === 'dashboard' && (
            <Dashboard
              onViewPrescription={handleViewPrescription}
              refreshKey={dataRefreshKey}
            />
          )}

          {currentPage === 'prescriptions' && !selectedPrescription && (
            <PrescriptionList
              onView={handleViewPrescription}
              currentRole={currentRole}
              refreshKey={dataRefreshKey}
            />
          )}

          {currentPage === 'prescriptions' && selectedPrescription && (
            <PrescriptionDetail
              id={selectedPrescription}
              onBack={handleBackToList}
              currentRole={currentRole}
              onUpdate={handlePrescriptionUpdate}
            />
          )}
        </div>
      </div>
    </div>
  )
}
