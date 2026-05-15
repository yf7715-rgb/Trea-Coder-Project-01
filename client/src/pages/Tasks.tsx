import React, { useEffect, useState } from 'react';
import { PickingTask, TaskStatus, User } from '../types';
import { taskApi, shortageApi, userApi } from '../api';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';

const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<PickingTask[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPicker, setFilterPicker] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showPickModal, setShowPickModal] = useState(false);
  const [showShortageModal, setShowShortageModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<PickingTask | null>(null);
  const [pickedQuantity, setPickedQuantity] = useState(0);
  const [shortageQuantity, setShortageQuantity] = useState(0);
  const [shortageRemark, setShortageRemark] = useState('');

  useEffect(() => {
    fetchTasks();
    fetchUsers();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await taskApi.getTasks({
        pickerId: filterPicker || undefined,
        status: filterStatus || undefined
      });
      if (response.success && response.data) {
        setTasks(response.data);
      }
    } catch (error) {
      console.error('获取任务失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await userApi.getUsers('picker');
      if (response.success && response.data) {
        setUsers(response.data);
      }
    } catch (error) {
      console.error('获取用户失败:', error);
    }
  };

  const openPickModal = (task: PickingTask) => {
    setSelectedTask(task);
    setPickedQuantity(task.quantity);
    setShowPickModal(true);
  };

  const openShortageModal = (task: PickingTask) => {
    setSelectedTask(task);
    setShortageQuantity(Math.floor(task.quantity / 2));
    setShowShortageModal(true);
  };

  const handlePickTask = async () => {
    if (!selectedTask) return;
    
    try {
      const response = await taskApi.pickTask(selectedTask.id, pickedQuantity);
      if (response.success) {
        setShowPickModal(false);
        setSelectedTask(null);
        fetchTasks();
      }
    } catch (error) {
      console.error('拣货确认失败:', error);
    }
  };

  const handleReportShortage = async () => {
    if (!selectedTask) return;
    
    try {
      const currentUser = localStorage.getItem('user');
      const userId = currentUser ? JSON.parse(currentUser).id : '';
      
      const response = await shortageApi.create({
        taskId: selectedTask.id,
        waveId: selectedTask.waveId,
        orderId: selectedTask.orderId,
        sku: selectedTask.sku,
        skuName: selectedTask.skuName,
        location: selectedTask.location,
        requiredQuantity: selectedTask.quantity,
        actualQuantity: selectedTask.quantity - shortageQuantity,
        shortageQuantity,
        reporterId: userId,
        remark: shortageRemark
      });
      
      if (response.success) {
        setShowShortageModal(false);
        setSelectedTask(null);
        setShortageRemark('');
        fetchTasks();
      }
    } catch (error) {
      console.error('上报缺货失败:', error);
    }
  };

  if (loading) {
    return <Loading text="加载任务中..." />;
  }

  const pickingTasks = tasks.filter(t => t.status === TaskStatus.PICKING);
  const pendingTasks = tasks.filter(t => t.status === TaskStatus.PENDING);
  const completedTasks = tasks.filter(t => t.status === TaskStatus.PICKED);
  const shortageTasks = tasks.filter(t => t.status === TaskStatus.SHORTAGE);

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">拣货任务</h1>
          <p className="mt-1 text-sm text-gray-500">查看和处理拣货任务</p>
        </div>
        <div className="flex space-x-3">
          <select
            value={filterPicker}
            onChange={(e) => setFilterPicker(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">全部拣货员</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">全部状态</option>
            <option value="pending">待拣货</option>
            <option value="picking">拣货中</option>
            <option value="picked">已完成</option>
            <option value="shortage">缺货</option>
          </select>
          <button
            onClick={fetchTasks}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            刷新
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-gray-900">{pickingTasks.length}</p>
              <p className="text-sm text-gray-500">拣货中</p>
            </div>
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-gray-900">{pendingTasks.length}</p>
              <p className="text-sm text-gray-500">待拣货</p>
            </div>
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-gray-900">{completedTasks.length}</p>
              <p className="text-sm text-gray-500">已完成</p>
            </div>
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-gray-900">{shortageTasks.length}</p>
              <p className="text-sm text-gray-500">缺货</p>
            </div>
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {tasks.length === 0 ? (
          <EmptyState
            title="暂无任务"
            description="系统中还没有拣货任务，请先创建波次"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">库位</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">数量</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">拣货员</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{task.skuName}</p>
                        <p className="text-xs text-gray-500">{task.sku}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {task.location}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{task.quantity}</span>
                      {task.pickedQuantity > 0 && (
                        <span className="text-xs text-gray-500 ml-1">/ {task.pickedQuantity} 已拣</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{task.orderNo}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">{task.pickerName || '-'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={task.status} />
                    </td>
                    <td className="px-6 py-4">
                      {task.status === TaskStatus.PICKING && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => openPickModal(task)}
                            className="text-sm text-green-600 hover:text-green-700"
                          >
                            确认拣货
                          </button>
                          <button
                            onClick={() => openShortageModal(task)}
                            className="text-sm text-red-600 hover:text-red-700"
                          >
                            报缺货
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showPickModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">确认拣货</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-800">
                  确认拣货完成：<span className="font-medium">{selectedTask.skuName}</span>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">SKU</p>
                  <p className="text-sm font-medium text-gray-900">{selectedTask.sku}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">库位</p>
                  <p className="text-sm font-medium text-gray-900">{selectedTask.location}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">应拣数量</p>
                  <p className="text-sm font-medium text-gray-900">{selectedTask.quantity}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">实拣数量</p>
                  <input
                    type="number"
                    value={pickedQuantity}
                    onChange={(e) => setPickedQuantity(Math.min(parseInt(e.target.value) || 0, selectedTask.quantity))}
                    className="w-full px-3 py-1 border border-gray-300 rounded-lg text-sm"
                    min={0}
                    max={selectedTask.quantity}
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowPickModal(false);
                    setSelectedTask(null);
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handlePickTask}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  确认拣货
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showShortageModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">上报缺货</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-red-800">
                  上报缺货：<span className="font-medium">{selectedTask.skuName}</span>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">应拣数量</p>
                  <p className="text-sm font-medium text-gray-900">{selectedTask.quantity}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">缺货数量</p>
                  <input
                    type="number"
                    value={shortageQuantity}
                    onChange={(e) => setShortageQuantity(Math.min(parseInt(e.target.value) || 0, selectedTask.quantity))}
                    className="w-full px-3 py-1 border border-gray-300 rounded-lg text-sm"
                    min={1}
                    max={selectedTask.quantity}
                  />
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">备注说明</p>
                <textarea
                  value={shortageRemark}
                  onChange={(e) => setShortageRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  rows={3}
                  placeholder="请描述缺货情况..."
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowShortageModal(false);
                    setSelectedTask(null);
                    setShortageRemark('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleReportShortage}
                  disabled={shortageQuantity <= 0}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  确认上报
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
