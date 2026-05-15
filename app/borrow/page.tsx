'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, ArrowRight, BookCopy, Clock, Plus } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Modal } from '@/components/Modal';

interface BorrowRecord {
  id: number;
  book_id: number;
  reader_id: number;
  borrow_date: string;
  due_date: string;
  return_date?: string;
  status: string;
  renew_count: number;
  book_title?: string;
  reader_name?: string;
}

export default function BorrowPage() {
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    bookId: '',
    readerId: '',
    days: 30,
  });

  const loadRecords = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/borrow');
      const data = await res.json();
      if (data.success) {
        setRecords(data.data.records);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载借阅记录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleBorrow = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/borrow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: parseInt(formData.bookId),
          readerId: parseInt(formData.readerId),
          days: formData.days,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowModal(false);
        setFormData({ bookId: '', readerId: '', days: 30 });
        loadRecords();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('借阅失败');
    }
  };

  const handleReturn = async (id: number, hasDamage: boolean = false) => {
    try {
      const res = await fetch(`/api/borrow/${id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          damageType: hasDamage ? '封面破损' : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        loadRecords();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('归还失败');
    }
  };

  const handleRenew = async (id: number) => {
    try {
      const res = await fetch(`/api/borrow/${id}/renew`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: 30 }),
      });
      const data = await res.json();
      if (data.success) {
        loadRecords();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('续借失败');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'borrowed':
        return <span className="badge badge-info">借阅中</span>;
      case 'returned':
        return <span className="badge badge-success">已归还</span>;
      case 'overdue':
        return <span className="badge badge-danger">已逾期</span>;
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">借阅管理</h1>
          <p className="text-gray-500">管理图书的借阅、归还和续借</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          新增借阅
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          title="暂无借阅记录"
          description="还没有任何借阅记录，点击上方按钮添加第一条借阅记录"
          icon={BookCopy}
          action={
            <button
              onClick={() => setShowModal(true)}
              className="btn btn-primary"
            >
              新增借阅
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">图书</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">读者</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">借阅日期</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">应还日期</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">归还日期</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">状态</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-900">{record.book_title}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-gray-700">{record.reader_name}</div>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{record.borrow_date}</td>
                    <td className="py-3 px-4 text-gray-600">{record.due_date}</td>
                    <td className="py-3 px-4 text-gray-600">{record.return_date || '-'}</td>
                    <td className="py-3 px-4">{getStatusBadge(record.status)}</td>
                    <td className="py-3 px-4">
                      {record.status === 'borrowed' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReturn(record.id)}
                            className="text-sm text-green-600 hover:text-green-800"
                          >
                            归还
                          </button>
                          <ArrowRight className="w-4 h-4 text-gray-300" />
                          <button
                            onClick={() => handleRenew(record.id)}
                            className="text-sm text-blue-600 hover:text-blue-800"
                          >
                            续借 ({record.renew_count}/2)
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="新增借阅"
        size="sm"
      >
        <form onSubmit={handleBorrow} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">图书ID *</label>
            <input
              type="number"
              required
              value={formData.bookId}
              onChange={(e) => setFormData({ ...formData, bookId: e.target.value })}
              className="input"
              placeholder="输入图书ID"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">读者ID *</label>
            <input
              type="number"
              required
              value={formData.readerId}
              onChange={(e) => setFormData({ ...formData, readerId: e.target.value })}
              className="input"
              placeholder="输入读者ID"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">借阅天数</label>
            <input
              type="number"
              min="1"
              max="60"
              value={formData.days}
              onChange={(e) => setFormData({ ...formData, days: parseInt(e.target.value) })}
              className="input"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              确认借阅
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
