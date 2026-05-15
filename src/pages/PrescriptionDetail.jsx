import React, { useState, useEffect } from 'react'
import { ArrowLeft, User, Pill, Check, X, Package, AlertTriangle, Clock, Activity } from 'lucide-react'
import { api } from '../services/api'
import Loading from '../components/Loading'
import WarningAlert from '../components/WarningAlert'
import StatusTag from '../components/StatusTag'

const { appConfig, fallbackTexts } = api

const statusIconMap = {
  pending: Clock,
  approved: Check,
  rejected: X,
  dispensed: Package
}

export default function PrescriptionDetail({ id, onBack, currentRole = 'pharmacist', onUpdate }) {
  const [prescription, setPrescription] = useState(null)
  const [patient, setPatient] = useState(null)
  const [doctor, setDoctor] = useState(null)
  const [medicines, setMedicines] = useState([])
  const [allMedicines, setAllMedicines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showAuditModal, setShowAuditModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectSuggestion, setRejectSuggestion] = useState('')
  const [processing, setProcessing] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editItems, setEditItems] = useState([])
  const [editDiagnosis, setEditDiagnosis] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const p = await api.getPrescription(id)
      setPrescription(p)
      setEditDiagnosis(p.diagnosis)
      setEditItems(p.items.map(item => ({ ...item })))

      const [pat, doc, medList, allMeds] = await Promise.all([
        api.getPatient(p.patientId),
        api.getDoctor(p.doctorId),
        Promise.all(p.items.map(item => api.getMedicine(item.medicineId))),
        api.getMedicines()
      ])

      setPatient(pat)
      setDoctor(doc)
      setMedicines(medList)
      setAllMedicines(allMeds)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    setProcessing(true)
    try {
      await api.approvePrescription(id, 'PH001')
      setSuccessMessage(appConfig.successApprove)
      setTimeout(() => setSuccessMessage(''), 3000)
      await loadData()
      setShowAuditModal(false)
      if (onUpdate) onUpdate()
    } catch (error) {
      setError(error.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setError(appConfig.pleaseEnterRejectReason)
      return
    }
    setProcessing(true)
    try {
      await api.rejectPrescription(id, 'PH001', rejectReason, rejectSuggestion)
      setSuccessMessage(appConfig.successReject)
      setTimeout(() => setSuccessMessage(''), 3000)
      await loadData()
      setShowRejectModal(false)
      setRejectReason('')
      setRejectSuggestion('')
      if (onUpdate) onUpdate()
    } catch (error) {
      setError(error.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleDispense = async () => {
    setProcessing(true)
    try {
      await api.dispensePrescription(id, 'PH001')
      setSuccessMessage(appConfig.successDispense)
      setTimeout(() => setSuccessMessage(''), 3000)
      await loadData()
      if (onUpdate) onUpdate()
    } catch (error) {
      setError(error.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleAddMedicine = () => {
    if (allMedicines.length > 0) {
      setEditItems([...editItems, { medicineId: allMedicines[0].id, quantity: 1, remark: '' }])
    }
  }

  const handleRemoveMedicine = (index) => {
    const newItems = [...editItems]
    newItems.splice(index, 1)
    setEditItems(newItems)
  }

  const handleUpdateMedicine = (index, field, value) => {
    const newItems = [...editItems]
    newItems[index] = { ...newItems[index], [field]: value }
    setEditItems(newItems)
  }

  const handleResubmit = async () => {
    if (editItems.length === 0) {
      setError(appConfig.pleaseAddMedicine)
      return
    }
    if (!editDiagnosis.trim()) {
      setError(appConfig.pleaseEnterDiagnosis)
      return
    }
    setProcessing(true)
    try {
      await api.resubmitPrescription(id, editItems, editDiagnosis, prescription.doctorId)
      setSuccessMessage(appConfig.successResubmit)
      setTimeout(() => setSuccessMessage(''), 3000)
      setIsEditing(false)
      await loadData()
      if (onUpdate) onUpdate()
    } catch (error) {
      setError(error.message)
    } finally {
      setProcessing(false)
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
  if (!prescription) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999' }}>
        <AlertTriangle size={48} style={{ marginBottom: '16px', opacity: 0.4 }} />
        <p>{appConfig.prescriptionNotFound}</p>
      </div>
    )
  }

  return (
    <div style={{ padding: '16px 0' }}>
      <button
        onClick={onBack}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          color: '#1890ff',
          fontSize: '14px',
          marginBottom: '20px',
          padding: 0
        }}
      >
        <ArrowLeft size={16} />
        {appConfig.backToList}
      </button>

      {successMessage && (
        <div style={{
          padding: '12px 16px',
          backgroundColor: '#f6ffed',
          border: '1px solid #b7eb8f',
          borderRadius: '6px',
          marginBottom: '16px',
          color: '#52c41a',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Check size={16} />
          {successMessage}
        </div>
      )}

      {error && !processing && (
        <div style={{
          padding: '12px 16px',
          backgroundColor: '#fff2f0',
          border: '1px solid #ffccc7',
          borderRadius: '6px',
          marginBottom: '16px',
          color: '#ff4d4f',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }} onClick={() => setError(null)}
        >
          <X size={16} />
          {error}
        </div>
      )}

      <div style={{
        backgroundColor: '#fff',
        borderRadius: '8px',
        padding: '20px',
        marginBottom: '16px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#333', margin: 0 }}>
                {appConfig.prescriptionId} {prescription.id}
              </h2>
              {prescription.version > 1 && (
                <span style={{
                  fontSize: '12px',
                  color: '#1890ff',
                  backgroundColor: '#e6f7ff',
                  padding: '2px 8px',
                  borderRadius: '4px'
                }}>
                  v{prescription.version}
                </span>
              )}
            </div>
            <StatusTag status={prescription.status} statusMap={api.statusMap} />
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#999', fontSize: '13px' }}>{prescription.createdAt}</div>
            {prescription.resubmitCount > 0 && (
              <div style={{ color: '#faad14', fontSize: '12px', marginTop: '4px' }}>
                {appConfig.resubmitCount.replace('{count}', prescription.resubmitCount)}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#e6f7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={18} color="#1890ff" />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#999' }}>{appConfig.patient}</div>
              <div style={{ fontWeight: 500, color: '#333' }}>{patient?.name}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>{patient?.gender}，{patient?.age}岁</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#f0f5ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={18} color="#2f54eb" />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#999' }}>{appConfig.doctor}</div>
              <div style={{ fontWeight: 500, color: '#333' }}>{doctor?.name}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>{doctor?.dept}</div>
            </div>
          </div>
        </div>

        {patient?.allergies?.length > 0 && (
          <div style={{
            padding: '12px 16px',
            backgroundColor: '#fff2f0',
            borderRadius: '6px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertTriangle size={16} color="#ff4d4f" />
            <span style={{ fontSize: '13px', color: '#cf1322' }}>
              患者过敏史：{patient.allergies.join('、')}
            </span>
          </div>
        )}

        {prescription.warnings?.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>用药警示</h4>
            {prescription.warnings.map((w, i) => (
              <WarningAlert key={i} warning={w} />
            ))}
          </div>
        )}

        {isEditing ? (
          <div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', color: '#666', marginBottom: '6px' }}>
                {appConfig.diagnosis} <span style={{ color: '#ff4d4f' }}>*</span>
              </label>
              <textarea
                value={editDiagnosis}
                onChange={e => setEditDiagnosis(e.target.value)}
                placeholder={appConfig.pleaseEnterDiagnosis}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  minHeight: '60px',
                  fontSize: '14px',
                  resize: 'vertical'
                }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', margin: 0 }}>{appConfig.medicines}</h4>
                <button
                  onClick={handleAddMedicine}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 12px',
                    backgroundColor: '#f0f5ff',
                    color: '#1890ff',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '13px'
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M8 3.33331V12.6666M3.33331 8H12.6666" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  {appConfig.addMedicine}
                </button>
              </div>

              {editItems.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999', backgroundColor: '#fafafa', borderRadius: '6px' }}>
                  {appConfig.noData}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {editItems.map((item, i) => {
                    const med = allMedicines.find(m => m.id === item.medicineId)
                    return (
                      <div key={i} style={{
                        padding: '16px',
                        backgroundColor: '#fafafa',
                        borderRadius: '6px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '12px',
                        alignItems: 'flex-start'
                      }}>
                        <div style={{ flex: 1, minWidth: '150px' }}>
                          <label style={{ fontSize: '12px', color: '#999', marginBottom: '4px', display: 'block' }}>{appConfig.medicines}</label>
                          <select
                            value={item.medicineId}
                            onChange={e => handleUpdateMedicine(i, 'medicineId', e.target.value)}
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              border: '1px solid #d9d9d9',
                              borderRadius: '4px',
                              fontSize: '14px'
                            }}
                          >
                            {allMedicines.map(m => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </select>
                        </div>
                        <div style={{ minWidth: '80px' }}>
                          <label style={{ fontSize: '12px', color: '#999', marginBottom: '4px', display: 'block' }}>{appConfig.quantity}</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={e => handleUpdateMedicine(i, 'quantity', parseInt(e.target.value) || 1)}
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              border: '1px solid #d9d9d9',
                              borderRadius: '4px',
                              fontSize: '14px'
                            }}
                          />
                        </div>
                        <div style={{ flex: 1, minWidth: '150px' }}>
                          <label style={{ fontSize: '12px', color: '#999', marginBottom: '4px', display: 'block' }}>{appConfig.remark}</label>
                          <input
                            type="text"
                            value={item.remark}
                            onChange={e => handleUpdateMedicine(i, 'remark', e.target.value)}
                            placeholder="选填"
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              border: '1px solid #d9d9d9',
                              borderRadius: '4px',
                              fontSize: '14px'
                            }}
                          />
                        </div>
                        <button
                          onClick={() => handleRemoveMedicine(i)}
                          style={{
                            padding: '8px 12px',
                            marginTop: '18px',
                            backgroundColor: '#fff1f0',
                            color: '#ff4d4f',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M2 4H14M12.6667 4L12 13.3333C12 13.7754 11.8244 14.1993 11.5216 14.5121C11.2188 14.8249 10.811 15 10.3997 15H5.60034C5.18903 15 4.7812 14.8249 4.47843 14.5121C4.17565 14.1993 4 13.7754 4 13.3333L3.33333 4H12.6667ZM6.33333 7.33333V11M9.66667 7.33333V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  setIsEditing(false)
                  setEditItems(prescription.items.map(item => ({ ...item })))
                  setEditDiagnosis(prescription.diagnosis)
                }}
                style={{
                  padding: '10px 20px',
                  borderRadius: '6px',
                  border: '1px solid #d9d9d9',
                  backgroundColor: '#fff',
                  color: '#666',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                {appConfig.cancel}
              </button>
              <button
                onClick={handleResubmit}
                disabled={processing}
                style={{
                  padding: '10px 24px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: processing ? '#d9d9d9' : '#1890ff',
                  color: '#fff',
                  cursor: processing ? 'not-allowed' : 'pointer',
                  fontSize: '14px'
                }}
              >
                {processing ? '提交中...' : appConfig.resubmit}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>{appConfig.diagnosis}</h4>
              <p style={{ color: '#666', margin: 0 }}>{prescription.diagnosis}</p>
            </div>

            <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>{appConfig.medicines}</h4>
            {medicines.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999', backgroundColor: '#fafafa', borderRadius: '6px' }}>
                {appConfig.noData}
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {medicines.map((med, i) => (
                  <div key={med.id} style={{
                    padding: '16px',
                    backgroundColor: '#fafafa',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    flexWrap: 'wrap'
                  }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: '#f6ffed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Pill size={18} color="#52c41a" />
                    </div>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <div style={{ fontWeight: 500, color: '#333' }}>{med.name}</div>
                      <div style={{ fontSize: '12px', color: '#666' }}>
                        {med.spec} | {med.dosage}
                      </div>
                      {prescription.items[i]?.remark && (
                        <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                          {appConfig.remark}：{prescription.items[i].remark}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: '14px', color: '#333', fontWeight: 500 }}>
                      x {prescription.items[i].quantity}盒
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {prescription.timeline && prescription.timeline.length > 0 && (
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={16} color="#1890ff" />
            {appConfig.timeline}
          </h4>
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute',
              left: '15px',
              top: '10px',
              bottom: '10px',
              width: '2px',
              backgroundColor: '#e8e8e8'
            }} />
            {prescription.timeline.map((item, i) => {
              const Icon = statusIconMap[item.status] || Clock
              const statusInfo = api.statusMap[item.status] || { color: '#999' }
              const isLast = i === prescription.timeline.length - 1
              return (
                <div key={i} style={{ display: 'flex', gap: '16px', marginBottom: isLast ? 0 : '20px', position: 'relative' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: `${statusInfo.color}15`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    zIndex: 1
                  }}>
                    <Icon size={16} color={statusInfo.color} />
                  </div>
                  <div style={{ flex: 1, paddingTop: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 500, color: '#333' }}>
                        {item.label || statusInfo.label || item.status}
                      </span>
                      <span style={{ fontSize: '12px', color: '#999' }}>{item.time}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#666' }}>
                      {api.getOperatorName(item.operator)}
                    </div>
                    {item.remark && (
                      <div style={{ fontSize: '13px', color: '#999', marginTop: '4px' }}>
                        {item.remark}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {currentRole === 'pharmacist' && prescription.status === 'pending' && (
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowRejectModal(true)}
            style={{
              padding: '10px 20px',
              borderRadius: '6px',
              border: '1px solid #ff4d4f',
              backgroundColor: '#fff',
              color: '#ff4d4f',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <X size={16} /> {appConfig.reject}
          </button>
          <button
            onClick={() => setShowAuditModal(true)}
            style={{
              padding: '10px 20px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: '#52c41a',
              color: '#fff',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Check size={16} /> {appConfig.approve}
          </button>
        </div>
      )}

      {currentRole === 'pharmacist' && prescription.status === 'approved' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={handleDispense}
            disabled={processing}
            style={{
              padding: '10px 24px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: processing ? '#d9d9d9' : '#1890ff',
              color: '#fff',
              cursor: processing ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Package size={16} /> {processing ? '确认中...' : appConfig.dispense}
          </button>
        </div>
      )}

      {currentRole === 'doctor' && prescription.status === 'rejected' && !isEditing && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={() => setIsEditing(true)}
            style={{
              padding: '10px 24px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: '#1890ff',
              color: '#fff',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M13.1956 2.80442C13.4559 2.54408 13.7653 2.34165 14.1061 2.20821C14.4469 2.07477 14.8114 2.0127 15.1783 2.02571C15.5452 2.03872 15.9054 2.12646 16.2338 2.28402C16.5622 2.44158 16.8519 2.66628 17.0835 2.94385C17.3151 3.22141 17.483 3.54481 17.5771 3.89074C17.6712 4.23668 17.6894 4.59717 17.6305 4.94791C17.5716 5.29865 17.4376 5.63076 17.2375 5.92157L10.618 12.541C10.4808 12.6782 10.3169 12.785 10.1358 12.8542C9.95473 12.9233 9.76066 12.9536 9.56556 12.943L6.20002 12.743L5.99999 9.37748C6.00029 9.18226 6.03042 8.98802 6.09939 8.80679C6.16836 8.62556 6.27491 8.46144 6.41199 8.32436L13.0315 1.70483C13.2918 1.44448 13.6012 1.24205 13.942 1.10861C14.2828 0.975172 14.6473 0.913106 15.0142 0.926118C15.3811 0.93913 15.7413 1.02687 16.0697 1.18443C16.3981 1.34199 16.6878 1.56669 16.9194 1.84425C17.151 2.12182 17.3189 2.44522 17.413 2.79115C17.5071 3.13709 17.5253 3.49758 17.4664 3.84832Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 15H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {appConfig.editAndResubmit}
          </button>
        </div>
      )}

      {showAuditModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }} onClick={() => setShowAuditModal(false)}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '8px',
            padding: '24px',
            width: '100%',
            maxWidth: '400px'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>{appConfig.approveConfirmTitle}</h3>
            <p style={{ color: '#666', marginBottom: '24px', fontSize: '14px' }}>
              {appConfig.approveConfirmContent}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                onClick={() => setShowAuditModal(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  border: '1px solid #d9d9d9',
                  backgroundColor: '#fff',
                  cursor: 'pointer'
                }}
              >
                {appConfig.cancel}
              </button>
              <button
                onClick={handleApprove}
                disabled={processing}
                style={{
                  padding: '8px 20px',
                  borderRadius: '4px',
                  border: 'none',
                  backgroundColor: processing ? '#d9d9d9' : '#52c41a',
                  color: '#fff',
                  cursor: processing ? 'not-allowed' : 'pointer'
                }}
              >
                {processing ? '处理中...' : '确认'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }} onClick={() => setShowRejectModal(false)}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '8px',
            padding: '24px',
            width: '100%',
            maxWidth: '460px'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>{appConfig.rejectTitle}</h3>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', color: '#666', marginBottom: '6px' }}>
                {appConfig.rejectReason} <span style={{ color: '#ff4d4f' }}>*</span>
              </label>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder={appConfig.pleaseEnterRejectReason}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  minHeight: '80px',
                  resize: 'vertical',
                  fontSize: '14px'
                }}
              />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '13px', color: '#666', marginBottom: '6px' }}>
                {appConfig.rejectSuggestion}
              </label>
              <textarea
                value={rejectSuggestion}
                onChange={e => setRejectSuggestion(e.target.value)}
                placeholder="请输入改进建议（选填）..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  minHeight: '60px',
                  resize: 'vertical',
                  fontSize: '14px'
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                onClick={() => setShowRejectModal(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  border: '1px solid #d9d9d9',
                  backgroundColor: '#fff',
                  cursor: 'pointer'
                }}
              >
                {appConfig.cancel}
              </button>
              <button
                onClick={handleReject}
                disabled={processing}
                style={{
                  padding: '8px 20px',
                  borderRadius: '4px',
                  border: 'none',
                  backgroundColor: processing ? '#d9d9d9' : '#ff4d4f',
                  color: '#fff',
                  cursor: processing ? 'not-allowed' : 'pointer'
                }}
              >
                {processing ? '处理中...' : '确认退回'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
