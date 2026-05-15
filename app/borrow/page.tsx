'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, ArrowRight, BookCopy, Clock, Plus, Eye, AlertCircle } from 'lucide-react';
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

interface Book {
  id: number;
  title: string;
  available_copies: number;
}

interface Reader {
  id: number;
  name: string;
  card_number: string;
}

export default function BorrowPage() {
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [readers, setReaders] = useState<Reader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<BorrowRecord | null>(null);
  const [formData, setFormData] = useState({
    bookId: '',
    readerId: '',
    days: 30,
  });
  const [returnForm, setReturnForm] = useState({
    hasDamage: false,
    damageType: '',
    damageDescription: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [recordsRes, booksRes, readersRes] = await Promise.all([
        fetch('/api/borrow'),
        fetch('/api/books'),
        fetch('/api/readers'),
      ]);

      const recordsData = await recordsRes.json();
      const booksData = await booksRes.json();
      const readersData = await readersRes.json();

      if (recordsData.success) {
        setRecords(recordsData.data.records);
      }
      if (booksData.success) {
        setBooks(booksData.data.books.filter((b: Book) => b.available_copies > 0));
      }
      if (readersData.success) {
        setReaders(readersData.data.readers);
      }
    } catch (e) {
      setError('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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
        loadData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('借阅失败');
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    try {
      const res = await fetch(`/api/borrow/${selectedRecord.id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          damageType: returnForm.hasDamage ? returnForm.damageType : undefined,
          damageDescription: returnForm.hasDamage ? returnForm.damageDescription : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowReturnModal(false);
        setSelectedRecord(null);
        setReturnForm({ hasDamage: false, damageType: '', damageDescription: '' });
        loadData();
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
        loadData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('续借失败');
    }
  };

  const openReturnModal = (record: BorrowRecord) => {
    setSelectedRecord(record);
    setReturnForm({ hasDamage: false, damageType: '', damageDescription: '' });
    setShowReturnModal(true);
  };

  const openDetailModal = (record: BorrowRecord) => {
    setSelectedRecord(record);
    setShowDetailModal(true);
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
        <ErrorState title="加载失败" description={error} retry={loadData} />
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
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openDetailModal(record)}
                          className="p-1 text-gray-400 hover:text-gray-600"
                          title="查看详情"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {record.status === 'borrowed' && (
                          <>
                            <button
                              onClick={() => openReturnModal(record)}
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
                          </>
                        )}
                      </div>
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
      >
        <form onSubmit={handleBorrow} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">选择图书 *</label>
            <select
              required
              value={formData.bookId}
              onChange={(e) => setFormData({ ...formData, bookId: e.target.value })}
              className="input"
            >
              <option value="">请选择图书</option>
              {books.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.title} (可借: {book.available_copies})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">选择读者 *</label>
            <select
              required
              value={formData.readerId}
              onChange={(e) => setFormData({ ...formData, readerId: e.target.value })}
              className="input"
            >
              <option value="">请选择读者</option>
              {readers.map((reader) => (
                <option key={reader.id} value={reader.id}>
                  {reader.name} ({reader.card_number})
                </option>
              ))}
            </select>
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

      <Modal
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedRecord(null);
        }}
        title="借阅详情"
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-500">图书名称</label>
                <p className="font-medium text-gray-900">{selectedRecord.book_title}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">读者姓名</label>
                <p className="font-medium text-gray-900">{selectedRecord.reader_name}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">借阅日期</label>
                <p className="font-medium text-gray-900">{selectedRecord.borrow_date}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">应还日期</label>
                <p className="font-medium text-gray-900">{selectedRecord.due_date}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">归还日期</label>
                <p className="font-medium text-gray-900">{selectedRecord.return_date || '-'}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500">续借次数</label>
                <p className="font-medium text-gray-900">{selectedRecord.renew_count}/2</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-500">当前状态：</label>
              {getStatusBadge(selectedRecord.status)}
            </div>
            <div className="pt-4 border-t border-gray-100">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedRecord(null);
                }}
                className="btn btn-secondary w-full"
              >
                关闭
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showReturnModal}
        onClose={() => {
          setShowReturnModal(false);
          setSelectedRecord(null);
        }}
        title="归还图书"
      >
        {selectedRecord && (
          <form onSubmit={handleReturn} className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <h4 className="font-medium text-gray-900 mb-2">借阅信息</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-500">图书：</span>
                  <span className="text-gray-900">{selectedRecord.book_title}</span>
                </div>
                <div>
                  <span className="text-gray-500">读者：</span>
                  <span className="text-gray-900">{selectedRecord.reader_name}</span>
                </div>
                <div>
                  <span className="text-gray-500">借阅日期：</span>
                  <span className="text-gray-900">{selectedRecord.borrow_date}</span>
                </div>
                <div>
                  <span className="text-gray-500">应还日期：</span>
                  <span className="text-gray-900">{selectedRecord.due_date}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="hasDamage"
                checked={returnForm.hasDamage}
                onChange={(e) => setReturnForm({ ...returnForm, hasDamage: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <label htmlFor="hasDamage" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <AlertCircle className="w-4 h-4 text-yellow-500" />
                图书有损坏
              </label>
            </div>

            {returnForm.hasDamage && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">损坏类型 *</label>
                  <select
                    required
                    value={returnForm.damageType}
                    onChange={(e) => setReturnForm({ ...returnForm, damageType: e.target.value })}
                    className="input"
                  >
                    <option value="">请选择损坏类型</option>
                    <option value="封面破损">封面破损</option>
                    <option value="页面缺失">页面缺失</option>
                    <option value="污渍">污渍</option>
                    <option value="水浸">水浸</option>
                    <option value="涂鸦">涂鸦</option>
                    <option value="装订脱落">装订脱落</option>
                    <option value="其他">其他</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">损坏描述</label>
                  <textarea
                    value={returnForm.damageDescription}
                    onChange={(e) => setReturnForm({ ...returnForm, damageDescription: e.target.value })}
                    className="input min-h-[80px]"
                    placeholder="请详细描述图书的损坏情况..."
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowReturnModal(false);
                  setSelectedRecord(null);
                }}
                className="btn btn-secondary flex-1"
              >
                取消
              </button>
              <button type="submit" className="btn btn-primary flex-1">
                确认归还
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
