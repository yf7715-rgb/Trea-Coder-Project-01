import { useState, useEffect } from 'react';
import Layout from '../components/Layout/Layout';
import PageHeader from '../components/Layout/PageHeader';
import PageLoading from '../components/Layout/PageLoading';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { statsApi } from '../lib/api';
import { 
  Users, 
  Calendar, 
  CheckCircle, 
  BookOpen,
  TrendingUp,
  Star,
  ShoppingCart
} from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, subValue, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <Card hover>
      <CardBody className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-2xl font-bold text-stone-900">{value}</p>
          <p className="text-sm text-stone-500">{label}</p>
          {subValue && <p className="text-xs text-stone-400 mt-1">{subValue}</p>}
        </div>
      </CardBody>
    </Card>
  );
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const result = await statsApi.dashboard();
      setStats(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHeader
        title="工作台"
        description="查看活动和会员运营的关键数据"
      />

      {error && (
        <Card className="mb-6 p-4 bg-red-50 border-red-200">
          <p className="text-red-700">{error}</p>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Users}
          label="会员总数"
          value={stats?.members?.total || 0}
          subValue={`活跃会员: ${stats?.members?.active || 0}`}
          color="blue"
        />
        <StatCard
          icon={Calendar}
          label="活动总数"
          value={stats?.events?.total || 0}
          subValue={`即将开始: ${stats?.events?.upcoming || 0}`}
          color="green"
        />
        <StatCard
          icon={CheckCircle}
          label="签到记录"
          value={stats?.registrations?.checkedIn || 0}
          subValue={`总报名: ${stats?.registrations?.total || 0}`}
          color="purple"
        />
        <StatCard
          icon={Star}
          label="活动评分"
          value={stats?.feedback?.avgRating || '-'}
          subValue={`反馈数: ${stats?.feedback?.total || 0}`}
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="px-6 py-4 border-b border-stone-100">
            <h3 className="font-semibold text-stone-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-stone-500" />
              会员等级分布
            </h3>
          </div>
          <div className="p-6">
            {stats?.members?.byLevel?.length ? (
              <div className="space-y-4">
                {stats.members.byLevel.map((level, idx) => {
                  const max = Math.max(...stats.members.byLevel.map(l => l.count));
                  const percent = (level.count / max) * 100;
                  return (
                    <div key={idx}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-stone-700 font-medium">{level.level}</span>
                        <span className="text-stone-500">{level.count} 人</span>
                      </div>
                      <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-stone-600 rounded-full transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-stone-400 text-center py-8">暂无会员数据</p>
            )}
          </div>
        </Card>

        <Card>
          <div className="px-6 py-4 border-b border-stone-100">
            <h3 className="font-semibold text-stone-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-stone-500" />
              活动状态分布
            </h3>
          </div>
          <div className="p-6">
            {stats?.events?.byStatus?.length ? (
              <div className="grid grid-cols-2 gap-4">
                {stats.events.byStatus.map((status, idx) => (
                  <div key={idx} className="p-4 bg-stone-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className={
                        status.status === 'published' ? 'bg-blue-100 text-blue-800' :
                        status.status === 'ongoing' ? 'bg-green-100 text-green-800' :
                        status.status === 'ended' ? 'bg-gray-100 text-gray-600' :
                        status.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }>
                        {status.status === 'draft' ? '草稿' :
                         status.status === 'published' ? '已发布' :
                         status.status === 'ongoing' ? '进行中' :
                         status.status === 'ended' ? '已结束' :
                         '已取消'}
                      </Badge>
                    </div>
                    <p className="text-2xl font-bold text-stone-900">{status.count}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-stone-400 text-center py-8">暂无活动数据</p>
            )}
          </div>
        </Card>

        <Card>
          <div className="px-6 py-4 border-b border-stone-100">
            <h3 className="font-semibold text-stone-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-stone-500" />
              报名状态统计
            </h3>
          </div>
          <div className="p-6">
            {stats?.registrations?.byStatus?.length ? (
              <div className="space-y-3">
                {stats.registrations.byStatus.map((reg, idx) => {
                  const total = stats.registrations.total;
                  const percent = total ? Math.round((reg.count / total) * 100) : 0;
                  return (
                    <div key={idx} className="flex items-center justify-between">
                      <span className="text-stone-600 text-sm">
                        {reg.status === 'registered' ? '已报名' :
                         reg.status === 'waitlisted' ? '候补' :
                         reg.status === 'confirmed' ? '已确认' :
                         reg.status === 'checked_in' ? '已签到' :
                         reg.status === 'cancelled' ? '已取消' :
                         reg.status}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-stone-900 font-medium">{reg.count}</span>
                        <span className="text-stone-400 text-sm">{percent}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-stone-400 text-center py-8">暂无报名数据</p>
            )}
          </div>
        </Card>

        <Card>
          <div className="px-6 py-4 border-b border-stone-100">
            <h3 className="font-semibold text-stone-900 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-stone-500" />
              书籍概览
            </h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-700">{stats?.books?.total || 0}</p>
                <p className="text-sm text-blue-600">书籍种类</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-700">{stats?.books?.totalStock || 0}</p>
                <p className="text-sm text-green-600">总库存</p>
              </div>
            </div>
            {stats?.books?.byCategory?.length ? (
              <div>
                <p className="text-sm text-stone-500 mb-2">分类分布</p>
                <div className="flex flex-wrap gap-2">
                  {stats.books.byCategory.map((cat, idx) => (
                    <Badge key={idx} className="bg-stone-100 text-stone-700">
                      {cat.category} ({cat.count})
                    </Badge>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-stone-400 text-center">暂无书籍分类数据</p>
            )}
          </div>
        </Card>
      </div>
    </Layout>
  );
}
