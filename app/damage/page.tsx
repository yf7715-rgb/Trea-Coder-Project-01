'use client';

import { useEffect, useState } from 'react';
import { Search, RefreshCw, AlertTriangle, DollarSign, CheckCircle, X } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Modal } from '@/components/Modal';

interface DamageRecord {
  id: number;
  borrow_id: number;
  book_id: number;
  reader_id: number;
  damage_type: string;
  description?: string;
  compensation_amount?: number;
  compensation_status: string;
  compensation_date?: string;
  created_at: string;
  book_title?: string;
  reader_name?: string;
}

export default function DamagePage() {
  const [records, setRecords] = useState<DamageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<DamageRecord | null>(null);
  const [compensationForm, setCompensationForm] = useState({
    amount: '',
    status: 'paid' as 'paid' | 'waived',
  });

  const loadRecords = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/damage');
      const data = await res.json();
      if (data.success) {
        setRecords(data.data.records);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载损坏记录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    try {
      const res = await fetch(`/api/damage/${selectedRecord.id}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(compensationForm.amount),
          status: compensationForm.status,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowProcessModal(false);
        setSelectedRecord(null);
        setCompensationForm({ amount: '', status: 'paid' });
        loadRecords();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('处理损坏赔付失败');
    }
  };

  const openProcessModal = (record: DamageRecord) => {
    setSelectedRecord(record);
    setCompensationForm({
      amount: record.compensation_amount?.toString() || '',
      status: 'paid',
    });
    setShowProcessModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning">待处理</span>;
      case 'paid':
        return <span className="badge badge-success">已赔付</span>;
      case 'waived':
        return <span className="badge badge-info">已豁免</span>;
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
  };

  const filteredRecords = records.filter((r) =>
    (r.book_title?.toLowerCase().includes(search.toLowerCase()) ||
    r.reader_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.damage_type.toLowerCase().includes(search.toLowerCase())) ?? false
  );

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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">损坏赔付</h1>
        <p className="text-gray-500">管理图书损坏记录，处理赔付事宜</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {records.filter((r) => r.compensation_status === 'pending').length}
              </p>
              <p className="text-sm text-gray-500">待处理</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {records.filter((r) => r.compensation_status === 'paid').length}
              </p>
              <p className="text-sm text-gray-500">已赔付</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {records.filter((r) => r.compensation_status === 'waived').length}
              </p>
              <p className="text-sm text-gray-500">已豁免</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="搜索图书、读者或损坏类型..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-red-600" />
        </div>
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          title="暂无损坏记录"
          description="目前还没有图书损坏记录"
          icon={AlertTriangle}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">图书</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">读者</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">损坏类型</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">描述</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">赔付金额</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">状态</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">记录日期</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-900">{record.book_title}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-gray-700">{record.reader_name}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-gray-600">{record.damage_type}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-gray-600">{record.description || '-'}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm font-medium text-gray-900">
                        {record.compensation_amount ? `¥${record.compensation_amount}` : '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(record.compensation_status)}</td>
                    <td className="py-3 px-4 text-gray-600 text-sm">{record.created_at}</td>
                    <td className="py-3 px-4">
                      {record.compensation_status === 'pending' && (
                        <button
                          onClick={() => openProcessModal(record)}
                          className="text-sm text-blue-600 hover:text-blue-800"
                        >
                          处理赔付
                        </button>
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
        isOpen={showProcessModal}
        onClose={() => {
          setShowProcessModal(false);
          setSelectedRecord(null);
        }}
        title="处理损坏赔付"
      >
        <form onSubmit={handleProcess} className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <h4 className="font-medium text-gray-900 mb-2">损坏记录详情</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">图书：</span>
                <span className="text-gray-900">{selectedRecord?.book_title}</span>
              </div>
              <div>
                <span className="text-gray-500">读者：</span>
                <span className="text-gray-900">{selectedRecord?.reader_name}</span>
              </div>
              <div>
                <span className="text-gray-500">损坏类型：</span>
                <span className="text-gray-900">{selectedRecord?.damage_type}</span>
              </div>
              <div>
                <span className="text-gray-500">描述：</span>
                <span className="text-gray-900">{selectedRecord?.description || '-'}</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">赔付金额（元）</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={compensationForm.amount}
              onChange={(e) => setCompensationForm({ ...compensationForm, amount: e.target.value })}
              className="input"
              placeholder="请输入赔付金额"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">处理方式</label>
            <select
              value={compensationForm.status}
              onChange={(e) => setCompensationForm({ ...compensationForm, status: e.target.value as 'paid' | 'waived' })}
              className="input"
            >
              <option value="paid">已赔付</option>
              <option value="waived">豁免赔付</option>
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowProcessModal(false);
                setSelectedRecord(null);
              }}
              className="btn btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              确认处理
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
