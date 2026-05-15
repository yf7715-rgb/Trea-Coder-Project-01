'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Phone, RefreshCw } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';

interface OverdueRecord {
  id: number;
  book_id: number;
  reader_id: number;
  borrow_date: string;
  due_date: string;
  book_title?: string;
  reader_name?: string;
  phone?: string;
}

export default function OverduePage() {
  const [records, setRecords] = useState<OverdueRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    loadRecords();
  }, []);

  const handleReturn = async (id: number) => {
    try {
      const res = await fetch(`/api/borrow/${id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{record.book_title}</h3>
                    <p className="text-sm text-gray-500">读者: {record.reader_name}</p>
                    <div className="mt-2 flex items-center gap-4 text-sm">
                      <span className="text-gray-600">借阅日期: {record.borrow_date}</span>
                      <span className="text-red-600 font-medium">应还日期: {record.due_date}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {record.phone && (
                    <button className="btn btn-secondary flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      电话提醒
                    </button>
                  )}
                  <button
                    onClick={() => handleReturn(record.id)}
                    className="btn btn-success"
                  >
                    确认归还
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
