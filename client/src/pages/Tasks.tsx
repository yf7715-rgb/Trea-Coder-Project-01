import React, { useEffect, useState } from 'react';
import { PickingTask, TaskStatus, ShortageRecord } from '../types';
import { taskApi, shortageApi } from '../api';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';
import { useApp } from '../context/AppContext';

const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<PickingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [showShortageModal, setShowShortageModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<PickingTask | null>(null);
  const [actualQuantity, setActualQuantity] = useState(0);
  const [shortageQuantity, setShortageQuantity] = useState(0);
  const [shortageRemark, setShortageRemark] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const { currentUser } = useApp();

  useEffect(() => {
    fetchTasks();
  }, [filterStatus]);

  const fetchTasks = async () => {
    try {
      const params: { status?: string; pickerId?: string } = {};
      if (filterStatus) params.status = filterStatus;
      if (currentUser?.role === 'picker') params.pickerId = currentUser.id;
      
      const response = await taskApi.getTasks(params);
      if (response.success && response.data) {
        setTasks(response.data);
      }
    } catch (error) {
      console.error('获取任务失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTask = async (task: PickingTask) => {
    try {
      const response = await taskApi.startTask(task.id);
      if (response.success) {
        fetchTasks();
      }
    } catch (error) {
      console.error('开始任务失败:', error);
    }
  };

  const handleCompleteTask = async (task: PickingTask) => {
    try {
      const response = await taskApi.completeTask(task.id, { pickedQuantity: task.quantity });
      if (response.success) {
        fetchTasks();
      }
    } catch (error) {
      console.error('完成任务失败:', error);
    }
  };

  const handleReportShortage = async () => {
    if (!selectedTask || !currentUser) return;
    
    try {
      const response = await taskApi.reportShortage(selectedTask.id, {
        actualQuantity,
        shortageQuantity,
        remark: shortageRemark,
        reporterId: currentUser.id,
        reporterName: currentUser.name,
      });
      if (response.success) {
        setShowShortageModal(false);
        setSelectedTask(null);
        setActualQuantity(0);
        setShortageQuantity(0);
        setShortageRemark('');
        fetchTasks();
      }
    } catch (error) {
      console.error('上报缺货失败:', error);
    }
  };

  const openShortageModal = (task: PickingTask) => {
    setSelectedTask(task);
    setActualQuantity(task.quantity);
    setShortageQuantity(0);
    setShowShortageModal(true);
  };

  if (loading) {
    return <Loading text="加载任务中..." />;
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">拣货任务</h1>
          <p className="mt-1 text-sm text-gray-500">查看和处理拣货任务</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          >
            <option value="">全部状态</option>
            <option value="pending">待处理</option>
            <option value="picking">拣货中</option>
            <option value="picked">已拣货</option>
            <option value="shortage">缺货</option>
          </select>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">任务号</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">库位</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">数量</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">拣货员</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-900">{task.id.slice(0, 8)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{task.skuName}</p>
                        <p className="text-xs text-gray-500">{task.sku}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{task.location}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">
                        {task.pickedQuantity || 0} / {task.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">{task.pickerName || '-'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={task.status} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(task.createdAt).toLocaleString('zh-CN')}
                    </td>
                    <td className="px-6 py-4">
                      {task.status === TaskStatus.PENDING && (
                        <>
                          <button
                            onClick={() => handleStartTask(task)}
                            className="text-sm text-blue-600 hover:text-blue-700 mr-3"
                          >
                            开始拣货
                          </button>
                          <button
                            onClick={() => openShortageModal(task)}
                            className="text-sm text-red-600 hover:text-red-700"
                          >
                            上报缺货
                          </button>
                        </>
                      )}
                      {task.status === TaskStatus.PICKING && (
                        <>
                          <button
                            onClick={() => handleCompleteTask(task)}
                            className="text-sm text-green-600 hover:text-green-700 mr-3"
                          >
                            确认拣货
                          </button>
                          <button
                            onClick={() => openShortageModal(task)}
                            className="text-sm text-red-600 hover:text-red-700"
                          >
                            上报缺货
                          </button>
                        </>
                      )}
                      {(task.status === TaskStatus.PICKED || 
                        task.status === TaskStatus.COMPLETED || 
                        task.status === TaskStatus.CANCELLED) && (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showShortageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">上报缺货</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-red-800">
                  上报商品 <span className="font-medium">{selectedTask?.skuName}</span> 的缺货情况
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">实际数量</label>
                  <input
                    type="number"
                    value={actualQuantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      setActualQuantity(val);
                      setShortageQuantity((selectedTask?.quantity || 0) - val);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    min="0"
                    max={selectedTask?.quantity}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">缺货数量</label>
                  <input
                    type="number"
                    value={shortageQuantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      setShortageQuantity(val);
                      setActualQuantity((selectedTask?.quantity || 0) - val);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    min="0"
                    max={selectedTask?.quantity}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
                <textarea
                  value={shortageRemark}
                  onChange={(e) => setShortageRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  rows={3}
                  placeholder="请输入缺货原因或备注信息"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowShortageModal(false);
                    setSelectedTask(null);
                    setActualQuantity(0);
                    setShortageQuantity(0);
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
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
