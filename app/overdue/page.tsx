'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Phone, RefreshCw, Eye, Calendar, User, BookOpen, Clock, CheckCircle, Mail } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Modal } from '@/components/Modal';
import dayjs from 'dayjs';

interface OverdueRecord {
  id: number;
  book_id: number;
  reader_id: number;
  borrow_date: string;
  due_date: string;
  book_title?: string;
  reader_name?: string;
  phone?: string;
  email?: string;
  renew_count?: number;
}

interface ReminderRecord {
  id: number;
  borrow_id: number;
  reminder_type: string;
  reminder_date: string;
  note?: string;
}

export default function OverduePage() {
  const [records, setRecords] = useState<OverdueRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<OverdueRecord | null>(null);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [reminderForm, setReminderForm] = useState({
    type: 'phone',
    note: '',
  });

  const loadRecords = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/overdue');
      const data = await res.json();
      if (data.success) {
        setRecords(data.data);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载逾期记录失败');
    } finally {
      setLoading(false);
    }
  };

  const loadReminders = async (borrowId: number) => {
    try {
      const res = await fetch(`/api/overdue/${borrowId}/reminders`);
      const data = await res.json();
      if (data.success) {
        setReminders(data.data);
      }
    } catch (e) {
      console.error('加载提醒记录失败');
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleView = async (record: OverdueRecord) => {
    setSelectedRecord(record);
    await loadReminders(record.id);
    setShowDetailModal(true);
  };

  const handleReminder = (record: OverdueRecord) => {
    setSelectedRecord(record);
    let defaultType = 'message';
    if (record.phone && record.email) {
      defaultType = 'phone';
    } else if (record.email) {
      defaultType = 'email';
    } else if (record.phone) {
      defaultType = 'phone';
    }
    setReminderForm({ type: defaultType, note: '' });
    setShowReminderModal(true);
  };

  const handleSubmitReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;

    try {
      const res = await fetch(`/api/overdue/${selectedRecord.id}/remind`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reminderForm),
      });
      const data = await res.json();
      if (data.success) {
        setShowReminderModal(false);
        await loadReminders(selectedRecord.id);
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('记录提醒失败');
    }
  };

  const handleReturn = async (id: number) => {
    if (!confirm('确认已归还该图书？')) return;

    try {
      const res = await fetch(`/api/borrow/${id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        loadRecords();
        setShowDetailModal(false);
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('归还失败');
    }
  };

  const getOverdueDays = (dueDate: string) => {
    return dayjs().diff(dayjs(dueDate), 'day');
  };

  if (error && records.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState title="加载失败" description={error} retry={loadRecords} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">逾期处理</h1>
        <p className="text-gray-500">管理逾期未还的图书，提醒读者归还</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-red-600" />
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          title="暂无逾期记录"
          description="太棒了！目前没有逾期未还的图书"
          icon={AlertTriangle}
        />
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <div key={record.id} className="card border-l-4 border-l-red-500">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{record.book_title}</h3>
                      <span className="badge badge-danger">
                        逾期 {getOverdueDays(record.due_date)} 天
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mb-2">读者: {record.reader_name}</p>
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <div className="flex items-center gap-1 text-gray-600">
                        <Calendar className="w-4 h-4" />
                        借阅: {record.borrow_date}
                      </div>
                      <div className="flex items-center gap-1 text-red-600 font-medium">
                        <Clock className="w-4 h-4" />
                        应还: {record.due_date}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => handleView(record)}
                    className="btn btn-secondary flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    详情
                  </button>
                  {(record.phone || record.email) && (
                    <button
                      onClick={() => handleReminder(record)}
                      className="btn btn-secondary flex items-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      提醒
                    </button>
                  )}
                  <button
                    onClick={() => handleReturn(record.id)}
                    className="btn btn-success flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    确认归还
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedRecord(null);
        }}
        title="逾期详情"
        size="lg"
      >
        {selectedRecord && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  图书信息
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">图书名称</span>
                    <span className="font-medium text-gray-900">{selectedRecord.book_title}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">借阅日期</span>
                    <span className="text-gray-900">{selectedRecord.borrow_date}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">应还日期</span>
                    <span className="text-red-600 font-medium">{selectedRecord.due_date}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">续借次数</span>
                    <span className="text-gray-900">{selectedRecord.renew_count || 0} 次</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500">逾期天数</span>
                    <span className="text-red-600 font-bold">
                      {getOverdueDays(selectedRecord.due_date)} 天
                    </span>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-green-600" />
                  读者信息
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">读者姓名</span>
                    <span className="font-medium text-gray-900">{selectedRecord.reader_name}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">联系电话</span>
                    <span className="text-gray-900">{selectedRecord.phone || '-'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">电子邮箱</span>
                    <span className="text-gray-900">{selectedRecord.email || '-'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <Phone className="w-5 h-5 text-orange-600" />
                提醒记录
              </h3>
              {reminders.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">暂无提醒记录</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {reminders.map((reminder) => (
                    <div
                      key={reminder.id}
                      className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        reminder.reminder_type === 'phone' ? 'bg-orange-100' :
                        reminder.reminder_type === 'email' ? 'bg-green-100' : 'bg-blue-100'
                      }`}>
                        {reminder.reminder_type === 'phone' ? (
                          <Phone className="w-4 h-4 text-orange-600" />
                        ) : reminder.reminder_type === 'email' ? (
                          <Mail className="w-4 h-4 text-green-600" />
                        ) : (
                          <CheckCircle className="w-4 h-4 text-blue-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">
                            {reminder.reminder_type === 'phone' ? '电话提醒' :
                             reminder.reminder_type === 'email' ? '邮件提醒' : '消息提醒'}
                          </span>
                          <span className="text-xs text-gray-500">{reminder.reminder_date}</span>
                        </div>
                        {reminder.note && (
                          <p className="text-sm text-gray-600 mt-1">{reminder.note}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  handleReminder(selectedRecord);
                }}
                className="btn btn-secondary flex items-center gap-2"
              >
                <Phone className="w-4 h-4" />
                记录提醒
              </button>
              <button
                onClick={() => handleReturn(selectedRecord.id)}
                className="btn btn-success flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                确认归还
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showReminderModal}
        onClose={() => {
          setShowReminderModal(false);
          setSelectedRecord(null);
        }}
        title="记录提醒"
        size="sm"
      >
        <form onSubmit={handleSubmitReminder} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">提醒方式</label>
            <select
              value={reminderForm.type}
              onChange={(e) => setReminderForm({ ...reminderForm, type: e.target.value })}
              className="input"
            >
              <option value="phone" disabled={!selectedRecord?.phone}>电话提醒 {!selectedRecord?.phone && '(无电话)'}</option>
              <option value="message">消息提醒</option>
              <option value="email" disabled={!selectedRecord?.email}>邮件提醒 {!selectedRecord?.email && '(无邮箱)'}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注信息</label>
            <textarea
              value={reminderForm.note}
              onChange={(e) => setReminderForm({ ...reminderForm, note: e.target.value })}
              className="input min-h-[80px]"
              placeholder="记录提醒内容或沟通结果..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowReminderModal(false);
                setSelectedRecord(null);
              }}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              保存记录
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
