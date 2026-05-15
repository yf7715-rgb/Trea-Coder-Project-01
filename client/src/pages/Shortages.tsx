import React, { useEffect, useState } from 'react';
import { ShortageRecord, ShortageStatus, User } from '../types';
import { shortageApi, userApi } from '../api';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';

const Shortages: React.FC = () => {
  const [shortages, setShortages] = useState<ShortageRecord[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedShortage, setSelectedShortage] = useState<ShortageRecord | null>(null);
  const [solution, setSolution] = useState('');
  const [handlerId, setHandlerId] = useState('');
  const [resolveRemark, setResolveRemark] = useState('');

  useEffect(() => {
    fetchShortages();
    fetchUsers();
  }, []);

  const fetchShortages = async () => {
    try {
      const response = await shortageApi.getList(filterStatus || undefined);
      if (response.success && response.data) {
        setShortages(response.data);
      }
    } catch (error) {
      console.error('获取缺货记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await userApi.getList('supervisor');
      if (response.success && response.data) {
        setUsers(response.data);
      }
    } catch (error) {
      console.error('获取用户失败:', error);
    }
  };

  const openResolveModal = (shortage: ShortageRecord) => {
    setSelectedShortage(shortage);
    setShowResolveModal(true);
  };

  const handleResolveShortage = async () => {
    if (!selectedShortage || !solution || !handlerId) return;
    
    try {
      const response = await shortageApi.resolve(selectedShortage.id, {
        solution,
        handlerId,
        remark: resolveRemark
      });
      
      if (response.success) {
        setShowResolveModal(false);
        setSelectedShortage(null);
        setSolution('');
        setHandlerId('');
        setResolveRemark('');
        fetchShortages();
      }
    } catch (error) {
      console.error('处理缺货失败:', error);
    }
  };

  if (loading) {
    return <Loading text="加载缺货记录中..." />;
  }

  const openShortages = shortages.filter(s => s.status === ShortageStatus.REPORTED);
  const resolvedShortages = shortages.filter(s => s.status === ShortageStatus.RESOLVED);

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">缺货处理</h1>
          <p className="mt-1 text-sm text-gray-500">管理和处理拣货中的缺货问题</p>
        </div>
        <div className="flex space-x-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">全部状态</option>
            <option value="reported">待处理</option>
            <option value="resolved">已解决</option>
          </select>
          <button
            onClick={fetchShortages}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            刷新
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-gray-900">{shortages.length}</p>
              <p className="text-sm text-gray-500">总记录数</p>
            </div>
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-red-600">{openShortages.length}</p>
              <p className="text-sm text-gray-500">待处理</p>
            </div>
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-green-600">{resolvedShortages.length}</p>
              <p className="text-sm text-gray-500">已解决</p>
            </div>
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">缺货数量</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">上报人</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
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
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {shortage.location}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-red-600 font-medium">{shortage.shortageQuantity}</span>
                      <span className="text-xs text-gray-500 ml-1">/ {shortage.requiredQuantity}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{shortage.orderNo}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">{shortage.reporterName}</span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={shortage.status} />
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

      {showResolveModal && selectedShortage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">处理缺货</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm text-yellow-800">
                  处理缺货：<span className="font-medium">{selectedShortage.skuName}</span>
                </p>
                <p className="text-xs text-yellow-600 mt-1">
                  缺货数量：{selectedShortage.shortageQuantity} / {selectedShortage.requiredQuantity}
                </p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">处理方案 *</label>
                  <select
                    value={solution}
                    onChange={(e) => setSolution(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">请选择处理方案</option>
                    <option value="adjust">调整订单 - 从订单中移除该商品</option>
                    <option value="transfer">调货 - 从其他仓库调货</option>
                    <option value="wait">等待 - 等待补货后继续拣货</option>
                    <option value="replace">替换 - 使用替代商品</option>
                    <option value="other">其他</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">处理人 *</label>
                  <select
                    value={handlerId}
                    onChange={(e) => setHandlerId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">请选择处理人</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">备注说明</label>
                  <textarea
                    value={resolveRemark}
                    onChange={(e) => setResolveRemark(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    rows={3}
                    placeholder="请描述处理详情..."
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowResolveModal(false);
                    setSelectedShortage(null);
                    setSolution('');
                    setHandlerId('');
                    setResolveRemark('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleResolveShortage}
                  disabled={!solution || !handlerId}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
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
