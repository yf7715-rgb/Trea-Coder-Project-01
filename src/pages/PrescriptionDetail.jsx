import React, { useState, useEffect } from 'react'
import { ArrowLeft, User, Stethoscope, Pill, Check, X, Package, AlertTriangle, FileText } from 'lucide-react'
import { api } from '../services/api'
import Loading from '../components/Loading'
import WarningAlert from '../components/WarningAlert'
import StatusTag from '../components/StatusTag'

export default function PrescriptionDetail({ id, onBack }) {
  const [prescription, setPrescription] = useState(null)
  const [patient, setPatient] = useState(null)
  const [doctor, setDoctor] = useState(null)
  const [medicines, setMedicines] = useState([])
  const [auditor, setAuditor] = useState(null)
  const [dispenser, setDispenser] = useState(null)
  const [interventions, setInterventions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAuditModal, setShowAuditModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectSuggestion, setRejectSuggestion] = useState('')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    setLoading(true)
    try {
      const p = await api.getPrescription(id)
      setPrescription(p)

      const [pat, doc, medList, inters] = await Promise.all([
        api.getPatient(p.patientId),
        api.getDoctor(p.doctorId),
        Promise.all(p.items.map(item => api.getMedicine(item.medicineId))),
        api.getInterventions(id)
      ])

      setPatient(pat)
      setDoctor(doc)
      setMedicines(medList)

      if (p.auditorId) {
        setAuditor(await api.getPharmacist(p.auditorId))
      }
      if (p.dispenserId) {
        setDispenser(await api.getPharmacist(p.dispenserId))
      }
      setInterventions(inters)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    setProcessing(true)
    try {
      await api.approvePrescription(id, 'PH001')
      await loadData()
      setShowAuditModal(false)
    } catch (error) {
      alert('审核失败')
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('请输入退回原因')
      return
    }
    setProcessing(true)
    try {
      await api.rejectPrescription(id, 'PH001', rejectReason, rejectSuggestion)
      await loadData()
      setShowRejectModal(false)
      setRejectReason('')
      setRejectSuggestion('')
    } catch (error) {
      alert('退回失败')
    } finally {
      setProcessing(false)
    }
  }

  const handleDispense = async () => {
    setProcessing(true)
    try {
      await api.dispensePrescription(id, 'PH001')
      await loadData()
    } catch (error) {
      alert('发药失败')
    } finally {
      setProcessing(false)
    }
  }

  if (loading) return <Loading />
  if (!prescription) return null

  return (
    <div style={{ padding: '24px 0' }}>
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

      <div style={{
        backgroundColor: '#fff',
        borderRadius: '8px',
        padding: '24px',
        marginBottom: '16px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#333', marginBottom: '8px' }}>
              处方 {prescription.id}
            </h2>
            <StatusTag status={prescription.status} statusMap={api.statusMap} />
          </div>
          <span style={{ color: '#999', fontSize: '13px' }}>{prescription.createdAt}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '24px' }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#fff7e6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={18} color="#fa8c16" />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#999' }}>诊断</div>
              <div style={{ fontWeight: 500, color: '#333' }}>{prescription.diagnosis}</div>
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

        <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>处方药品</h4>
        <div style={{ display: 'grid', gap: '12px' }}>
          {medicines.map((med, i) => (
            <div key={med.id} style={{
              padding: '16px',
              backgroundColor: '#fafafa',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: '#f6ffed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Pill size={18} color="#52c41a" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, color: '#333' }}>{med.name}</div>
                <div style={{ fontSize: '12px', color: '#666' }}>
                  {med.spec} | {med.dosage}
                </div>
                <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                  数量：{prescription.items[i].quantity}盒
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {auditor && (
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '16px 20px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}>
          <div style={{ fontSize: '13px', color: '#999', marginBottom: '8px' }}>
            {prescription.status === 'rejected' ? '退回信息' : '审核信息'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#f6ffed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={16} color="#52c41a" />
            </div>
            <div>
              <div style={{ fontWeight: 500, color: '#333' }}>{auditor.name}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>
                {auditor.title} | {prescription.status === 'rejected' ? prescription.rejectedAt : prescription.approvedAt}
              </div>
            </div>
          </div>
          {prescription.rejectReason && (
            <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#fff2f0', borderRadius: '4px', fontSize: '13px', color: '#cf1322' }}>
              退回原因：{prescription.rejectReason}
            </div>
          )}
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

      {interventions.length > 0 && (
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

      {prescription.status === 'pending' && (
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={() => setShowRejectModal(true)}
            style={{
              padding: '10px 24px',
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
              padding: '10px 24px',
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

      {prescription.status === 'approved' && (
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
            <Package size={16} /> 确认发药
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
          zIndex: 1000
        }} onClick={() => setShowAuditModal(false)}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '8px',
            padding: '24px',
            width: '400px',
            maxWidth: '90%'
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
          zIndex: 1000
        }} onClick={() => setShowRejectModal(false)}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '8px',
            padding: '24px',
            width: '460px',
            maxWidth: '90%'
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
