import React, { useState, useEffect } from 'react'
import { ArrowLeft, User, Stethoscope, Pill, Check, X, Package, AlertTriangle, FileText, Edit2, Plus, Trash2 } from 'lucide-react'
import { api } from '../services/api'
import Loading from '../components/Loading'
import WarningAlert from '../components/WarningAlert'
import StatusTag from '../components/StatusTag'

export default function PrescriptionDetail({ id, onBack, currentRole = 'pharmacist', onUpdate }) {
  const [prescription, setPrescription] = useState(null)
  const [patient, setPatient] = useState(null)
  const [doctor, setDoctor] = useState(null)
  const [medicines, setMedicines] = useState([])
  const [allMedicines, setAllMedicines] = useState([])
  const [auditor, setAuditor] = useState(null)
  const [dispenser, setDispenser] = useState(null)
  const [interventions, setInterventions] = useState([])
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

      const [pat, doc, medList, inters, allMeds] = await Promise.all([
        api.getPatient(p.patientId),
        api.getDoctor(p.doctorId),
        Promise.all(p.items.map(item => api.getMedicine(item.medicineId))),
        api.getInterventions(id),
        api.getMedicines()
      ])

      setPatient(pat)
      setDoctor(doc)
      setMedicines(medList)
      setInterventions(inters)
      setAllMedicines(allMeds)

      if (p.auditorId) {
        setAuditor(await api.getPharmacist(p.auditorId))
      }
      if (p.dispenserId) {
        setDispenser(await api.getPharmacist(p.dispenserId))
      }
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
      setSuccessMessage('处方审核通过')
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
      setError('请输入退回原因')
      return
    }
    setProcessing(true)
    try {
      await api.rejectPrescription(id, 'PH001', rejectReason, rejectSuggestion)
      setSuccessMessage('处方已退回')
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
      setSuccessMessage('发药确认成功')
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
      setError('请至少添加一种药品')
      return
    }
    if (!editDiagnosis.trim()) {
      setError('请输入诊断信息')
      return
    }
    setProcessing(true)
    try {
      await api.resubmitPrescription(id, editItems, editDiagnosis)
      setSuccessMessage('处方已重新提交审核')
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
          重试
        </button>
      </div>
    )
  }
  if (!prescription) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999' }}>
        <FileText size={48} style={{ marginBottom: '16px', opacity: 0.4 }} />
        <p>处方不存在</p>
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
        返回列表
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
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#333', marginBottom: '8px' }}>
              处方 {prescription.id}
            </h2>
            <StatusTag status={prescription.status} statusMap={api.statusMap} />
          </div>
          <span style={{ color: '#999', fontSize: '13px' }}>{prescription.createdAt}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#e6f7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={18} color="#1890ff" />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#999' }}>患者</div>
              <div style={{ fontWeight: 500, color: '#333' }}>{patient?.name}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>{patient?.gender}，{patient?.age}岁</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#f0f5ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Stethoscope size={18} color="#2f54eb" />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#999' }}>开方医生</div>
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
                诊断 <span style={{ color: '#ff4d4f' }}>*</span>
              </label>
              <textarea
                value={editDiagnosis}
                onChange={e => setEditDiagnosis(e.target.value)}
                placeholder="请输入诊断信息"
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
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', margin: 0 }}>处方药品</h4>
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
                  <Plus size={14} />添加药品
                </button>
              </div>

              {editItems.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999', backgroundColor: '#fafafa', borderRadius: '6px' }}>
                  暂无药品，请点击上方按钮添加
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
                          <label style={{ fontSize: '12px', color: '#999', marginBottom: '4px', display: 'block' }}>药品</label>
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
                          <label style={{ fontSize: '12px', color: '#999', marginBottom: '4px', display: 'block' }}>数量</label>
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
                          <label style={{ fontSize: '12px', color: '#999', marginBottom: '4px', display: 'block' }}>备注</label>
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
                          <Trash2 size={14} />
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
                取消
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
                {processing ? '提交中...' : '重新提交审核'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>诊断</h4>
              <p style={{ color: '#666', margin: 0 }}>{prescription.diagnosis}</p>
            </div>

            <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>处方药品</h4>
            {medicines.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999', backgroundColor: '#fafafa', borderRadius: '6px' }}>
                暂无药品信息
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
                          备注：{prescription.items[i].remark}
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

      {prescription.status === 'rejected' && (
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          borderLeft: '4px solid #ff4d4f'
        }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#ff4d4f', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} />
            退回原因
          </h4>
          <p style={{ color: '#666', margin: '0 0 8px 0' }}>{prescription.rejectReason}</p>
          {auditor && (
            <p style={{ fontSize: '12px', color: '#999', margin: 0 }}>
              退回药师：{auditor.name} | {prescription.rejectedAt}
            </p>
          )}
          {interventions.length > 0 && interventions[0].suggestion && (
            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #f0f0f0' }}>
              <p style={{ fontSize: '13px', color: '#52c41a', margin: 0 }}>
                改进建议：{interventions[0].suggestion}
              </p>
            </div>
          )}
        </div>
      )}

      {auditor && prescription.status !== 'rejected' && (
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '16px 20px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}>
          <div style={{ fontSize: '13px', color: '#999', marginBottom: '8px' }}>审核信息</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#f6ffed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={16} color="#52c41a" />
            </div>
            <div>
              <div style={{ fontWeight: 500, color: '#333' }}>{auditor.name}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>
                {auditor.title} | {prescription.approvedAt}
              </div>
            </div>
          </div>
        </div>
      )}

      {dispenser && (
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '16px 20px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}>
          <div style={{ fontSize: '13px', color: '#999', marginBottom: '8px' }}>发药信息</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#e6f7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={16} color="#1890ff" />
            </div>
            <div>
              <div style={{ fontWeight: 500, color: '#333' }}>{dispenser.name}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>
                {dispenser.title} | {prescription.dispensedAt}
              </div>
            </div>
          </div>
        </div>
      )}

      {interventions.length > 0 && prescription.status !== 'rejected' && (
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '16px 20px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>干预记录</h4>
          {interventions.map(inter => (
            <div key={inter.id} style={{ padding: '12px', backgroundColor: '#fafafa', borderRadius: '6px', marginBottom: '8px' }}>
              <div style={{ fontSize: '12px', color: '#999', marginBottom: '6px' }}>{inter.createdAt}</div>
              <div style={{ fontSize: '13px', color: '#333', marginBottom: '4px' }}>原因：{inter.reason}</div>
              {inter.suggestion && <div style={{ fontSize: '13px', color: '#52c41a' }}>建议：{inter.suggestion}</div>}
            </div>
          ))}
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
            <X size={16} /> 退回修改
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
            <Check size={16} /> 审核通过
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
            <Package size={16} /> {processing ? '确认中...' : '确认发药'}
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
            <Edit2 size={16} /> 修改处方并重新提交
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
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>确认审核通过？</h3>
            <p style={{ color: '#666', marginBottom: '24px', fontSize: '14px' }}>
              审核通过后处方将进入发药环节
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
                取消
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
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>退回处方</h3>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', color: '#666', marginBottom: '6px' }}>
                退回原因 <span style={{ color: '#ff4d4f' }}>*</span>
              </label>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="请输入退回原因..."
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
                改进建议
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
                取消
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
