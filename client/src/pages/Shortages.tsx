import React, { useEffect, useState } from 'react';
import { ShortageRecord, ShortageStatus } from '../types';
import { shortageApi } from '../api';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';
import { useApp } from '../context/AppContext';

const Shortages: React.FC = () => {
  const [shortages, setShortages] = useState<ShortageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedShortage, setSelectedShortage] = useState<ShortageRecord | null>(null);
  const [solution, setSolution] = useState('');
  const [remark, setRemark] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const { currentUser } = useApp();

  useEffect(() => {
    fetchShortages();
  }, [filterStatus]);

  const fetchShortages = async () => {
    try {
      const params = filterStatus ? { status: filterStatus } : undefined;
      const response = await shortageApi.getShortages(params);
      if (response.success && response.data) {
        setShortages(response.data);
      }
    } catch (error) {
      console.error('获取缺货记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveShortage = async () => {
    if (!selectedShortage || !currentUser) return;
    
    try {
      const response = await shortageApi.resolveShortage(selectedShortage.id, {
        solution,
        handlerId: currentUser.id,
        handlerName: currentUser.name,
        remark,
      });
      if (response.success) {
        setShowResolveModal(false);
        setSelectedShortage(null);
        setSolution('');
        setRemark('');
        fetchShortages();
      }
    } catch (error) {
      console.error('处理缺货失败:', error);
    }
  };

  const openResolveModal = (shortage: ShortageRecord) => {
    setSelectedShortage(shortage);
    setShowResolveModal(true);
  };

  if (loading) {
    return <Loading text="加载缺货记录中..." />;
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">缺货处理</h1>
          <p className="mt-1 text-sm text-gray-500">查看和处理缺货记录</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          >
            <option value="">全部状态</option>
            <option value="reported">已上报</option>
            <option value="resolved">已处理</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {shortages.length === 0 ? (
          <EmptyState
            title="暂无缺货记录"
            description="系统中还没有缺货记录"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">库位</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">数量</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">上报人</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">处理人</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {shortages.map((shortage) => (
                  <tr key={shortage.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{shortage.skuName}</p>
                        <p className="text-xs text-gray-500">{shortage.sku}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{shortage.location}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <span className="text-gray-600">应发: </span>
                        <span className="font-medium text-gray-900">{shortage.requiredQuantity}</span>
                        <span className="text-gray-600 ml-3">实发: </span>
                        <span className="font-medium text-gray-900">{shortage.actualQuantity}</span>
                        <span className="text-red-600 ml-3">缺: {shortage.shortageQuantity}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{shortage.reporterName}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">{shortage.handlerName || '-'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={shortage.status} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(shortage.createdAt).toLocaleString('zh-CN')}
                    </td>
                    <td className="px-6 py-4">
                      {shortage.status === ShortageStatus.REPORTED && (
                        <button
                          onClick={() => openResolveModal(shortage)}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          处理
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showResolveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">处理缺货</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  处理商品 <span className="font-medium">{selectedShortage?.skuName}</span> 的缺货
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">解决方案</label>
                <select
                  value={solution}
                  onChange={(e) => setSolution(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">请选择解决方案</option>
                  <option value="补货">补货</option>
                  <option value="换货">换货</option>
                  <option value="取消订单">取消订单</option>
                  <option value="部分发货">部分发货</option>
                  <option value="其他">其他</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
                <textarea
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="请输入处理备注"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowResolveModal(false);
                    setSelectedShortage(null);
                    setSolution('');
                    setRemark('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleResolveShortage}
                  disabled={!solution}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  确认处理
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Shortages;
