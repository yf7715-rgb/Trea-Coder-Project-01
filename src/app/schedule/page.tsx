'use client'

import { useState, useEffect } from 'react'
import { Plus, Clock, User, Calendar as CalendarIcon, Trash2 } from 'lucide-react'
import DataTable from '@/components/DataTable'
import Badge from '@/components/Badge'
import Modal from '@/components/Modal'
import { formatDate, getStatusColor, getStatusText } from '@/lib/utils'

interface Course {
  id: string
  name: string
  color: string
}

interface Trainer {
  id: string
  name: string
}

interface Schedule {
  id: string
  date: Date
  startTime: string
  endTime: string
  capacity: number
  bookedCount: number
  status: string
  course: Course
  trainer: Trainer
}

export default function SchedulePage() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [trainers, setTrainers] = useState<Trainer[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showCourseModal, setShowCourseModal] = useState(false)

  const [formData, setFormData] = useState({
    courseId: '',
    trainerId: '',
    date: '',
    startTime: '09:00',
    endTime: '10:00',
    capacity: 20
  })

  const [courseFormData, setCourseFormData] = useState({
    name: '',
    description: '',
    duration: 60,
    capacity: 20,
    type: '团课',
    color: '#3b82f6'
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [schedulesRes, coursesRes, trainersRes] = await Promise.all([
        fetch('/api/schedules'),
        fetch('/api/courses'),
        fetch('/api/trainers')
      ])
      const schedulesData = await schedulesRes.json()
      const coursesData = await coursesRes.json()
      const trainersData = await trainersRes.json()
      setSchedules(schedulesData)
      setCourses(coursesData)
      setTrainers(trainersData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      if (res.ok) {
        fetchData()
        setShowModal(false)
      }
    } catch (error) {
      console.error('Failed to create schedule:', error)
    }
  }

  const handleCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(courseFormData)
      })
      if (res.ok) {
        fetchData()
        setShowCourseModal(false)
      }
    } catch (error) {
      console.error('Failed to create course:', error)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除该排期吗？')) {
      try {
        await fetch(`/api/schedules/${id}`, { method: 'DELETE' })
        fetchData()
      } catch (error) {
        console.error('Failed to delete schedule:', error)
      }
    }
  }

  const columns = [
    {
      key: 'course',
      header: '课程',
      render: (schedule: Schedule) => (
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: schedule.course.color }}
          />
          <span className="font-medium">{schedule.course.name}</span>
        </div>
      )
    },
    {
      key: 'trainer',
      header: '教练',
      render: (schedule: Schedule) => (
        <div className="flex items-center gap-2">
          <User size={16} className="text-gray-400" />
          {schedule.trainer.name}
        </div>
      )
    },
    {
      key: 'date',
      header: '日期',
      render: (schedule: Schedule) => formatDate(schedule.date)
    },
    {
      key: 'time',
      header: '时间',
      render: (schedule: Schedule) => (
        <div className="flex items-center gap-1">
          <Clock size={14} className="text-gray-400" />
          <span>{schedule.startTime} - {schedule.endTime}</span>
        </div>
      )
    },
    {
      key: 'capacity',
      header: '预约情况',
      render: (schedule: Schedule) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              {schedule.bookedCount}/{schedule.capacity}
            </span>
          </div>
          <div className="w-24 h-1.5 bg-gray-200 rounded-full mt-1">
            <div
              className="h-full bg-primary-500 rounded-full"
              style={{ width: `${(schedule.bookedCount / schedule.capacity) * 100}%` }}
            />
          </div>
        </div>
      )
    },
    {
      key: 'status',
      header: '状态',
      render: (schedule: Schedule) => (
        <span className={`badge ${getStatusColor(schedule.status)}`}>
          {getStatusText(schedule.status)}
        </span>
      )
    },
    {
      key: 'actions',
      header: '操作',
      render: (schedule: Schedule) => (
        <button
          onClick={() => handleDelete(schedule.id)}
          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 hover:text-red-700"
        >
          <Trash2 size={16} />
        </button>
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
          <h1 className="text-2xl font-bold text-gray-900">课程排期</h1>
          <p className="text-gray-500 mt-1">共 {schedules.length} 个排期</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowCourseModal(true)}
            className="btn btn-secondary flex items-center gap-2"
          >
            <Plus size={18} />
            新增课程
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <CalendarIcon size={18} />
            新增排期
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <DataTable
          data={schedules}
          columns={columns}
          searchKeys={['course.name', 'trainer.name'] as const}
          pageSize={10}
        />
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="新增排期"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">课程 *</label>
            <select
              required
              className="input"
              value={formData.courseId}
              onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
            >
              <option value="">选择课程</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">教练 *</label>
            <select
              required
              className="input"
              value={formData.trainerId}
              onChange={(e) => setFormData({ ...formData, trainerId: e.target.value })}
            >
              <option value="">选择教练</option>
              {trainers.map((trainer) => (
                <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">日期 *</label>
            <input
              type="date"
              required
              className="input"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开始时间 *</label>
              <input
                type="time"
                required
                className="input"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">结束时间 *</label>
              <input
                type="time"
                required
                className="input"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">容量 *</label>
            <input
              type="number"
              required
              className="input"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn btn-secondary"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              创建排期
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showCourseModal}
        onClose={() => setShowCourseModal(false)}
        title="新增课程"
      >
        <form onSubmit={handleCourseSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">课程名称 *</label>
            <input
              type="text"
              required
              className="input"
              value={courseFormData.name}
              onChange={(e) => setCourseFormData({ ...courseFormData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              className="input"
              rows={3}
              value={courseFormData.description}
              onChange={(e) => setCourseFormData({ ...courseFormData, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">时长（分钟）</label>
              <input
                type="number"
                className="input"
                value={courseFormData.duration}
                onChange={(e) => setCourseFormData({ ...courseFormData, duration: parseInt(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">容量</label>
              <input
                type="number"
                className="input"
                value={courseFormData.capacity}
                onChange={(e) => setCourseFormData({ ...courseFormData, capacity: parseInt(e.target.value) })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">类型</label>
              <select
                className="input"
                value={courseFormData.type}
                onChange={(e) => setCourseFormData({ ...courseFormData, type: e.target.value })}
              >
                <option value="团课">团课</option>
                <option value="私教">私教</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">颜色</label>
              <input
                type="color"
                className="input h-10 p-1"
                value={courseFormData.color}
                onChange={(e) => setCourseFormData({ ...courseFormData, color: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setShowCourseModal(false)}
              className="btn btn-secondary"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              创建课程
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
