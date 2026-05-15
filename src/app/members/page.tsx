'use client'

import { useState, useEffect } from 'react'
import { Plus, Phone, Mail, Calendar, Edit, Trash2, UserPlus } from 'lucide-react'
import Link from 'next/link'
import DataTable from '@/components/DataTable'
import Badge from '@/components/Badge'
import { formatDate, getStatusColor, getStatusText } from '@/lib/utils'
import Modal from '@/components/Modal'

interface Member {
  id: string
  memberNumber: string
  name: string
  phone: string
  email: string | null
  gender: string
  membershipType: string
  membershipEnd: Date
  status: string
  remainingClasses: number
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingMember, setEditingMember] = useState<Member | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    gender: '男',
    birthDate: '',
    membershipType: '月卡',
    membershipStart: new Date().toISOString().split('T')[0],
    membershipEnd: '',
    totalClasses: 10,
    usedClasses: 0,
    address: '',
    emergencyContact: '',
    emergencyPhone: ''
  })

  useEffect(() => {
    fetchMembers()
  }, [])

  const fetchMembers = async () => {
    try {
      const res = await fetch('/api/members')
      const data = await res.json()
      setMembers(data)
    } catch (error) {
      console.error('Failed to fetch members:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingMember ? `/api/members/${editingMember.id}` : '/api/members'
      const method = editingMember ? 'PUT' : 'POST'
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (res.ok) {
        fetchMembers()
        setShowModal(false)
        setEditingMember(null)
        resetForm()
      }
    } catch (error) {
      console.error('Failed to save member:', error)
    }
  }

  const handleEdit = (member: Member) => {
    setEditingMember(member)
    setFormData({
      name: member.name,
      phone: member.phone,
      email: member.email || '',
      gender: member.gender,
      birthDate: '',
      membershipType: member.membershipType,
      membershipStart: new Date().toISOString().split('T')[0],
      membershipEnd: member.membershipEnd.toISOString().split('T')[0],
      totalClasses: 10,
      usedClasses: 0,
      address: '',
      emergencyContact: '',
      emergencyPhone: ''
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除该会员吗？')) {
      try {
        await fetch(`/api/members/${id}`, { method: 'DELETE' })
        fetchMembers()
      } catch (error) {
        console.error('Failed to delete member:', error)
      }
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      gender: '男',
      birthDate: '',
      membershipType: '月卡',
      membershipStart: new Date().toISOString().split('T')[0],
      membershipEnd: '',
      totalClasses: 10,
      usedClasses: 0,
      address: '',
      emergencyContact: '',
      emergencyPhone: ''
    })
  }

  const columns = [
    {
      key: 'memberNumber',
      header: '会员编号',
      render: (member: Member) => (
        <span className="font-mono text-sm text-gray-600">{member.memberNumber}</span>
      )
    },
    {
      key: 'name',
      header: '姓名',
      render: (member: Member) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 font-medium text-sm">{member.name[0]}</span>
          </div>
          <div>
            <p className="font-medium text-gray-900">{member.name}</p>
            <p className="text-xs text-gray-500">{member.gender}</p>
          </div>
        </div>
      )
    },
    { key: 'phone', header: '手机号' },
    {
      key: 'membershipType',
      header: '卡类型',
      render: (member: Member) => (
        <Badge variant="info">{member.membershipType}</Badge>
      )
    },
    {
      key: 'membershipEnd',
      header: '到期时间',
      render: (member: Member) => formatDate(member.membershipEnd)
    },
    {
      key: 'remainingClasses',
      header: '剩余课时',
      render: (member: Member) => (
        <span className="font-semibold text-primary-600">{member.remainingClasses}</span>
      )
    },
    {
      key: 'status',
      header: '状态',
      render: (member: Member) => (
        <span className={`badge ${getStatusColor(member.status)}`}>
          {getStatusText(member.status)}
        </span>
      )
    },
    {
      key: 'actions',
      header: '操作',
      render: (member: Member) => (
        <div className="flex items-center gap-2">
          <Link
            href={`/members/${member.id}`}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-gray-900"
          >
            <Edit size={16} />
          </Link>
          <button
            onClick={() => handleDelete(member.id)}
            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 hover:text-red-700"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">会员管理</h1>
          <p className="text-gray-500 mt-1">共 {members.length} 位会员</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setEditingMember(null)
            setShowModal(true)
          }}
          className="btn btn-primary flex items-center gap-2"
        >
          <UserPlus size={18} />
          新增会员
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <DataTable
          data={members}
          columns={columns}
          searchKeys={['name', 'phone', 'memberNumber']}
          pageSize={10}
          onRowClick={(member) => (window.location.href = `/members/${member.id}`)}
        />
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingMember(null)
          resetForm()
        }}
        title={editingMember ? '编辑会员' : '新增会员'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">姓名 *</label>
              <input
                type="text"
                required
                className="input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">手机号 *</label>
              <input
                type="tel"
                required
                className="input"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">邮箱</label>
              <input
                type="email"
                className="input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">性别</label>
              <select
                className="input"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              >
                <option value="男">男</option>
                <option value="女">女</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">卡类型</label>
              <select
                className="input"
                value={formData.membershipType}
                onChange={(e) => setFormData({ ...formData, membershipType: e.target.value })}
              >
                <option value="次卡">次卡</option>
                <option value="月卡">月卡</option>
                <option value="季卡">季卡</option>
                <option value="年卡">年卡</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">到期时间 *</label>
              <input
                type="date"
                required
                className="input"
                value={formData.membershipEnd}
                onChange={(e) => setFormData({ ...formData, membershipEnd: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">总课时</label>
              <input
                type="number"
                className="input"
                value={formData.totalClasses}
                onChange={(e) => setFormData({ ...formData, totalClasses: parseInt(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => {
                setShowModal(false)
                setEditingMember(null)
                resetForm()
              }}
              className="btn btn-secondary"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              {editingMember ? '保存修改' : '添加会员'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
