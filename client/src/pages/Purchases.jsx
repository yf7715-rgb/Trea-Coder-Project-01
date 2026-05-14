import { useState, useEffect } from 'react';
import dayjs from 'dayjs';
import {
  Search,
  Filter,
  Plus,
  Trash2,
  RefreshCw,
  ShoppingCart,
  DollarSign,
  Users,
  BookOpen,
  X,
  Save,
  AlertCircle
} from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageHeader from '../components/Layout/PageHeader';
import PageLoading from '../components/Layout/PageLoading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import { purchaseApi, memberApi, bookApi } from '../lib/api';

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    search: '',
    memberId: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [members, setMembers] = useState([]);
  const [books, setBooks] = useState([]);
  const [formData, setFormData] = useState({
    memberId: '',
    bookId: '',
    quantity: '1',
    price: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    loadPurchases();
    loadMembers();
    loadBooks();
  }, [page, filters]);

  const loadPurchases = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filters.search) params.search = filters.search;
      if (filters.memberId) params.memberId = filters.memberId;

      const result = await purchaseApi.list(params);
      setPurchases(result.data.items);
      setTotalPages(result.data.totalPages);
    } catch (err) {
      setError(err.message || '加载购书记录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const loadMembers = async () => {
    try {
      const result = await memberApi.list({ limit: 100 });
      setMembers(result.data.items);
    } catch (err) {
      console.error('加载会员列表失败:', err.message);
    }
  };

  const loadBooks = async () => {
    try {
      const result = await bookApi.list({ limit: 100 });
      setBooks(result.data.items);
    } catch (err) {
      console.error('加载书籍列表失败:', err.message);
    }
  };

  const openCreateForm = () => {
    setFormData({
      memberId: '',
      bookId: '',
      quantity: '1',
      price: '',
    });
    setFormError('');
    setShowCreateForm(true);
  };

  const handleBookChange = (bookId) => {
    const book = books.find(b => b.id === bookId);
    setFormData({
      ...formData,
      bookId,
      price: book?.price?.toString() || '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setFormError('');

    try {
      const result = await purchaseApi.create({
        memberId: formData.memberId,
        bookId: formData.bookId,
        quantity: parseInt(formData.quantity) || 1,
        price: formData.price ? parseFloat(formData.price) : null,
      });

      if (result.data && result.data.pointsAwarded > 0) {
        setSuccess(
          `购书记录已创建，积分 +${result.data.pointsAwarded}（${result.data.oldPoints || 0} → ${result.data.newPoints || 0}）`
        );
      } else {
        setSuccess('购书记录已创建');
      }

      setShowCreateForm(false);
      loadPurchases();
    } catch (err) {
      let errorMsg = err.message || '创建购书记录失败';
      if (err.message?.includes('库存不足')) {
        errorMsg = err.message;
      } else if (err.message?.includes('不存在')) {
        errorMsg = err.message;
      }
      setFormError(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({ search: '', memberId: '' });
    setPage(1);
  };

  if (loading && !purchases.length) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  const hasError = error && !loading && purchases.length === 0;

  return (
    <Layout>
      <PageHeader
        title="购书记录"
        description="记录会员的购书情况，支持积分奖励"
        action={
          !hasError && (
            <Button onClick={openCreateForm}>
              <Plus className="w-4 h-4" />
              新增记录
            </Button>
          )
        }
      />

      {!hasError && success && <Alert variant="success" className="mb-4">{success}</Alert>}
      {!hasError && error && <Alert variant="error" className="mb-4">{error}</Alert>}

      {hasError ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-lg font-medium text-stone-900 mb-2">加载失败</h3>
            <p className="text-sm text-stone-500 max-w-sm mb-6">{error}</p>
            <Button onClick={loadPurchases} loading={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              重新加载
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <Card className="mb-6">
            <div className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                      type="text"
                      placeholder="搜索会员姓名或书名..."
                      value={filters.search}
                      onChange={(e) => {
                        setFilters({ ...filters, search: e.target.value });
                        setPage(1);
                      }}
                      className="w-full pl-10 pr-4 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-500"
                    />
                  </div>
                </div>
                <Button
                  variant={showFilters ? 'primary' : 'secondary'}
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className="w-4 h-4" />
                  筛选
                </Button>
                <Button variant="ghost" onClick={loadPurchases} disabled={loading}>
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  刷新
                </Button>
              </div>

              {showFilters && (
                <div className="mt-4 pt-4 border-t border-stone-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="选择会员"
                    value={filters.memberId}
                    onChange={(e) => {
                      setFilters({ ...filters, memberId: e.target.value });
                      setPage(1);
                    }}
                    options={[
                      { value: '', label: '全部会员' },
                      ...members.map(m => ({ value: m.id, label: `${m.name} (${m.phone || m.email})` })),
                    ]}
                  />
                  <div className="flex items-end">
                    <Button variant="ghost" onClick={clearFilters}>
                      清除筛选
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {purchases.length === 0 ? (
            <Card>
              <EmptyState
                type="purchases"
                title="暂无购书记录"
                description={
                  filters.search || filters.memberId
                    ? '没有符合条件的购书记录，请尝试调整筛选条件'
                    : '还没有任何购书记录'
                }
                action={
                  <Button onClick={openCreateForm}>
                    <Plus className="w-4 h-4" />
                    添加第一条记录
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              <Card>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-stone-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">
                          购买时间
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">
                          会员
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">
                          书籍
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">
                          数量
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">
                          金额
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">
                          积分奖励
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {purchases.map((purchase) => (
                        <tr key={purchase.id} className="hover:bg-stone-50">
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-stone-500">
                            {dayjs(purchase.purchase_date).format('YYYY-MM-DD HH:mm')}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-stone-400" />
                              <span className="text-sm text-stone-900">
                                {purchase.member_name || '未知会员'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-stone-400" />
                              <span className="text-sm text-stone-900">
                                {purchase.first_book_title || (purchase.books && purchase.books[0]?.book_title) || '未知书籍'}
                              </span>
                              {purchase.books && purchase.books.length > 1 && (
                                <span className="text-xs text-stone-400">等 {purchase.books.length} 本</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className="text-sm text-stone-900">{purchase.total_quantity || 1} 本</span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <DollarSign className="w-4 h-4 text-green-500" />
                              <span className="text-sm font-medium text-green-700">
                                ¥{typeof purchase.total_amount === 'number' ? purchase.total_amount.toFixed(2) : (purchase.total_amount || '0.00')}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <Badge className="bg-amber-100 text-amber-800">
                              +{purchase.points_awarded || 0} 积分
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="px-4 py-3 border-t border-stone-100">
                    <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
                  </div>
                )}
              </Card>
            </>
          )}
        </>
      )}

      <Modal
        isOpen={showCreateForm}
        onClose={() => setShowCreateForm(false)}
        title="新增购书记录"
        size="md"
      >
        {formError && <Alert variant="error" className="mb-4">{formError}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="选择会员"
            value={formData.memberId}
            onChange={(e) => setFormData({ ...formData, memberId: e.target.value })}
            options={[
              { value: '', label: '请选择会员' },
              ...members.map(m => ({ value: m.id, label: `${m.name} (${m.phone || m.email})` })),
            ]}
            required
          />
          <Select
            label="选择书籍"
            value={formData.bookId}
            onChange={(e) => handleBookChange(e.target.value)}
            options={[
              { value: '', label: '请选择书籍' },
              ...books.map(b => ({ value: b.id, label: `${b.title} - ${b.author}` })),
            ]}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="购买数量"
              type="number"
              min="1"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              required
            />
            <Input
              label="单价 (元)"
              type="number"
              step="0.01"
              min="0"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              placeholder="自动填充"
            />
          </div>

          <div className="bg-stone-50 rounded-lg p-3 mt-2">
            <p className="text-xs text-stone-500">
              💡 提示：购书金额将自动为会员发放积分奖励（每消费 1 元获得 1 积分）
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="secondary" onClick={() => setShowCreateForm(false)}>
              <X className="w-4 h-4" />
              取消
            </Button>
            <Button type="submit" loading={actionLoading}>
              <Save className="w-4 h-4" />
              保存记录
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
