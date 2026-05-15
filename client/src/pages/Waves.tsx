import React, { useEffect, useState } from 'react';
import { Wave, WaveStatus, User } from '../types';
import { waveApi, orderApi, userApi } from '../api';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';

const Waves: React.FC = () => {
  const [waves, setWaves] = useState<Wave[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [selectedWave, setSelectedWave] = useState<Wave | null>(null);
  const [selectedPicker, setSelectedPicker] = useState('');
  const [waveName, setWaveName] = useState('');
  const [availableOrders, setAvailableOrders] = useState<any[]>([]);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);

  useEffect(() => {
    fetchWaves();
    fetchUsers();
  }, []);

  const fetchWaves = async () => {
    try {
      const response = await waveApi.getWaves();
      if (response.success && response.data) {
        setWaves(response.data);
      }
    } catch (error) {
      console.error('获取波次失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await userApi.getUsers();
      if (response.success && response.data) {
        setUsers(response.data.filter(u => u.role === 'picker'));
      }
    } catch (error) {
      console.error('获取用户失败:', error);
    }
  };

  const fetchAvailableOrders = async () => {
    try {
      const response = await orderApi.getOrders('pending');
      if (response.success && response.data) {
        setAvailableOrders(response.data);
      }
    } catch (error) {
      console.error('获取可用订单失败:', error);
    }
  };

  const handleCreateWave = async () => {
    if (selectedOrders.length === 0) return;
    
    try {
      const response = await waveApi.createWave({
        orderIds: selectedOrders,
        name: waveName || `波次${Date.now().toString().slice(-6)}`
      });
      if (response.success) {
        setShowCreateModal(false);
        setSelectedOrders([]);
        setWaveName('');
        fetchWaves();
      }
    } catch (error) {
      console.error('创建波次失败:', error);
    }
  };

  const handleStartWave = async () => {
    if (!selectedWave || !selectedPicker) return;
    
    try {
      const response = await waveApi.startWave(selectedWave.id, selectedPicker);
      if (response.success) {
        setShowStartModal(false);
        setSelectedWave(null);
        setSelectedPicker('');
        fetchWaves();
      }
    } catch (error) {
      console.error('开始波次失败:', error);
    }
  };

  const openCreateModal = () => {
    fetchAvailableOrders();
    setShowCreateModal(true);
  };

  const openStartModal = (wave: Wave) => {
    setSelectedWave(wave);
    setShowStartModal(true);
  };

  if (loading) {
    return <Loading text="加载波次中..." />;
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">波次管理</h1>
          <p className="mt-1 text-sm text-gray-500">创建和管理拣货波次</p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          创建波次
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {waves.length === 0 ? (
          <EmptyState
            title="暂无波次"
            description="系统中还没有拣货波次，点击上方按钮创建第一个波次"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">波次号</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">名称</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单数</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">拣货员</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {waves.map((wave) => (
                  <tr key={wave.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-900">{wave.waveNo}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{wave.name}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{wave.orderIds.length} 单</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">{wave.pickerName || '-'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={wave.status} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(wave.createdAt).toLocaleString('zh-CN')}
                    </td>
                    <td className="px-6 py-4">
                      {wave.status === WaveStatus.CREATED && (
                        <button
                          onClick={() => openStartModal(wave)}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          开始拣货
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

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">创建拣货波次</h2>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">波次名称</label>
                <input
                  type="text"
                  value={waveName}
                  onChange={(e) => setWaveName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="选填，自动生成"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-medium text-gray-700">选择订单</label>
                  <span className="text-sm text-gray-500">
                    已选择 {selectedOrders.length} / {availableOrders.length}
                  </span>
                </div>
                <div className="border border-gray-200 rounded-lg max-h-80 overflow-y-auto">
                  {availableOrders.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                      暂无待处理的订单
                    </div>
                  ) : (
                    availableOrders.map((order) => (
                      <label
                        key={order.id}
                        className="flex items-center px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                      >
                        <input
                          type="checkbox"
                          checked={selectedOrders.includes(order.id)}
                          onChange={() => {
                            setSelectedOrders(prev =>
                              prev.includes(order.id)
                                ? prev.filter(id => id !== order.id)
                                : [...prev, order.id]
                            );
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="ml-3 flex-1">
                          <p className="text-sm font-medium text-gray-900">{order.orderNo}</p>
                          <p className="text-xs text-gray-500">
                            {order.customerName} - {order.items.length} 件商品
                          </p>
                        </div>
                      </label>
                    ))
                  )}
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setSelectedOrders([]);
                    setWaveName('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleCreateWave}
                  disabled={selectedOrders.length === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  创建波次 ({selectedOrders.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showStartModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">开始拣货</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  即将开始波次 <span className="font-medium">{selectedWave?.waveNo}</span>，请选择拣货员
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">选择拣货员</label>
                <select
                  value={selectedPicker}
                  onChange={(e) => setSelectedPicker(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">请选择拣货员</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowStartModal(false);
                    setSelectedWave(null);
                    setSelectedPicker('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleStartWave}
                  disabled={!selectedPicker}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  开始拣货
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Waves;
