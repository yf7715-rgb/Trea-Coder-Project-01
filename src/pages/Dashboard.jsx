import React, { useState, useEffect } from 'react'
import { FileText, Clock, CheckCircle, XCircle, Package, Activity, ArrowRight } from 'lucide-react'
import { api } from '../services/api'
import Loading from '../components/Loading'

export default function Dashboard({ onViewPrescription }) {
  const [stats, setStats] = useState(null)
  const [recentPrescriptions, setRecentPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [statsData, prescriptionsData] = await Promise.all([
        api.getStats(),
        api.getPrescriptions()
      ])
      setStats(statsData)
      setRecentPrescriptions(prescriptionsData.slice(0, 4))
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading />

  const statCards = [
    { label: '待审核', value: stats.pending, icon: Clock, color: '#faad14', bgColor: '#fff7e6' },
    { label: '已审核', value: stats.approved, icon: CheckCircle, color: '#52c41a', bgColor: '#f6ffed' },
    { label: '已退回', value: stats.rejected, icon: XCircle, color: '#ff4d4f', bgColor: '#fff2f0' },
    { label: '已发药', value: stats.dispensed, icon: Package, color: '#1890ff', bgColor: '#e6f7ff' }
  ]

  return (
    <div style={{ padding: '24px 0' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#333', marginBottom: '6px' }}>
          门诊处方审核系统
        </h1>
        <p style={{ color: '#999', fontSize: '14px' }}>
          欢迎使用，今日共处理处方 {stats.total} 张
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '28px'
      }}>
        {statCards.map((card, i) => {
          const Icon = card.icon
          return (
            <div
              key={i}
              style={{
                backgroundColor: '#fff',
                borderRadius: '8px',
                padding: '20px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '8px',
                  backgroundColor: card.bgColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Icon size={22} color={card.color} />
                </div>
                <span style={{ fontSize: '14px', color: '#666' }}>{card.label}</span>
              </div>
              <div style={{ fontSize: '32px', fontWeight: 600, color: '#333' }}>{card.value}</div>
            </div>
          )
        })}
      </div>

      <div style={{
        backgroundColor: '#fff',
        borderRadius: '8px',
        padding: '20px 24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#333', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="#1890ff" />
            最近处方
          </h3>
        </div>

        <div style={{ display: 'grid', gap: '12px' }}>
          {recentPrescriptions.map(p => (
            <div
              key={p.id}
              style={{
                padding: '14px 16px',
                backgroundColor: '#fafafa',
                borderRadius: '6px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer'
              }}
              onClick={() => onViewPrescription(p.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '6px',
                  backgroundColor: '#e6f7ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FileText size={16} color="#1890ff" />
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 500, color: '#333' }}>{p.id}</div>
                  <div style={{ fontSize: '12px', color: '#999' }}>{p.diagnosis}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '12px', color: '#999' }}>{p.createdAt}</span>
                <ArrowRight size={16} color="#999" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '16px',
        marginTop: '24px'
      }}>
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '16px' }}>
            系统使用说明
          </h4>
          <ul style={{ margin: 0, paddingLeft: '20px', color: '#666', fontSize: '13px', lineHeight: 2 }}>
            <li>点击"处方列表"查看所有处方</li>
            <li>选择待审核处方进行审核操作</li>
            <li>系统自动检测过敏史和用药禁忌</li>
            <li>审核通过后可确认发药</li>
            <li>问题处方可退回医生修改</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
