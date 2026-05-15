'use client';

import { useEffect, useState } from 'react';
import { Search, RefreshCw, X, Clock, Users, BookOpen, Plus } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Modal } from '@/components/Modal';

interface Reservation {
  id: number;
  book_id: number;
  reader_id: number;
  reserve_date: string;
  expire_date: string;
  status: string;
  queue_position: number;
  notified: boolean;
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

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [readers, setReaders] = useState<Reader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    bookId: '',
    readerId: '',
    days: 7,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [resRes, booksRes, readersRes] = await Promise.all([
        fetch('/api/reservations'),
        fetch('/api/books'),
        fetch('/api/readers'),
      ]);

      const resData = await resRes.json();
      const booksData = await booksRes.json();
      const readersData = await readersRes.json();

      if (resData.success) {
        setReservations(resData.data.reservations);
      }
      if (booksData.success) {
        setBooks(booksData.data.books.filter((b: Book) => b.available_copies === 0));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/reservations', {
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
        setFormData({ bookId: '', readerId: '', days: 7 });
        loadData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('创建预约失败');
    }
  };

  const handleCancel = async (id: number) => {
    if (!confirm('确定要取消此预约吗？')) return;
    try {
      const res = await fetch(`/api/reservations/${id}/cancel`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        loadData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert('取消预约失败');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning">排队中</span>;
      case 'fulfilled':
        return <span className="badge badge-success">已完成</span>;
      case 'cancelled':
        return <span className="badge badge-gray">已取消</span>;
      case 'expired':
        return <span className="badge badge-danger">已过期</span>;
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
  };

  const filteredReservations = reservations.filter((r) =>
    (r.book_title?.toLowerCase().includes(search.toLowerCase()) ||
    r.reader_name?.toLowerCase().includes(search.toLowerCase())) ?? false
  );

  if (error && reservations.length === 0) {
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">预约排队</h1>
          <p className="text-gray-500">管理图书预约队列，通知读者取书</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          新增预约
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {reservations.filter((r) => r.status === 'pending').length}
              </p>
              <p className="text-sm text-gray-500">排队中</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {reservations.filter((r) => r.status === 'fulfilled').length}
              </p>
              <p className="text-sm text-gray-500">已完成</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
              <X className="w-5 h-5 text-gray-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {reservations.filter((r) => r.status === 'cancelled').length}
              </p>
              <p className="text-sm text-gray-500">已取消</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <Users className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {reservations.filter((r) => r.status === 'expired').length}
              </p>
              <p className="text-sm text-gray-500">已过期</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="搜索图书或读者..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : filteredReservations.length === 0 ? (
        <EmptyState
          title="暂无预约记录"
          description="还没有任何预约记录，点击上方按钮创建第一条预约"
          icon={Clock}
          action={
            <button
              onClick={() => setShowModal(true)}
              className="btn btn-primary"
            >
              创建预约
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
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">排队位置</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">预约日期</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">过期日期</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">状态</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredReservations.map((reservation) => (
                  <tr key={reservation.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-900">{reservation.book_title}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-gray-700">{reservation.reader_name}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center justify-center w-8 h-8 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">
                        {reservation.queue_position}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{reservation.reserve_date}</td>
                    <td className="py-3 px-4 text-gray-600">{reservation.expire_date}</td>
                    <td className="py-3 px-4">{getStatusBadge(reservation.status)}</td>
                    <td className="py-3 px-4">
                      {reservation.status === 'pending' && (
                        <button
                          onClick={() => handleCancel(reservation.id)}
                          className="text-sm text-red-600 hover:text-red-800"
                        >
                          取消预约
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
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="新增预约"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">选择图书 *</label>
            <select
              required
              value={formData.bookId}
              onChange={(e) => setFormData({ ...formData, bookId: e.target.value })}
              className="input"
            >
              <option value="">请选择已借出的图书</option>
              {books.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.title}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">仅显示当前已全部借出的图书</p>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">保留期限（天）</label>
            <input
              type="number"
              min="1"
              max="30"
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
              确认预约
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
