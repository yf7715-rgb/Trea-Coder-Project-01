import React, { useEffect, useState } from 'react';
import { Order, ReviewRecord, ReviewStatus, User } from '../types';
import { orderApi, reviewApi, packageApi, userApi } from '../api';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';

const ReviewPack: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'review' | 'pack'>('review');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showPackModal, setShowPackModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [reviewItems, setReviewItems] = useState<{sku: string, skuName: string, expectedQuantity: number, actualQuantity: number}[]>([]);
  const [reviewRemark, setReviewRemark] = useState('');
  const [reviewerId, setReviewerId] = useState('');
  const [packageWeight, setPackageWeight] = useState(0);
  const [packageTrackingNo, setPackageTrackingNo] = useState('');
  const [packageLogistics, setPackageLogistics] = useState('');
  const [packageRemark, setPackageRemark] = useState('');
  const [packerId, setPackerId] = useState('');

  useEffect(() => {
    fetchOrders();
    fetchReviews();
    fetchUsers();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await orderApi.getList();
      if (response.success && response.data) {
        setOrders(response.data.filter((o: Order) => 
          o.status === 'picked' || o.status === 'reviewing' || o.status === 'packed'
        ));
      }
    } catch (error) {
      console.error('获取订单失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await reviewApi.getList();
      if (response.success && response.data) {
        setReviews(response.data);
      }
    } catch (error) {
      console.error('获取复核记录失败:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await userApi.getList('reviewer');
      if (response.success && response.data) {
        setUsers(response.data);
      }
    } catch (error) {
      console.error('获取用户失败:', error);
    }
  };

  const openReviewModal = (order: Order) => {
    setSelectedOrder(order);
    const items = order.items.map(item => ({
      sku: item.sku,
      skuName: item.skuName,
      expectedQuantity: item.quantity,
      actualQuantity: item.quantity
    }));
    setReviewItems(items);
    setShowReviewModal(true);
  };

  const openPackModal = (order: Order) => {
    setSelectedOrder(order);
    setShowPackModal(true);
  };

  const handleReview = async () => {
    if (!selectedOrder || !reviewerId) return;
    
    try {
      const response = await reviewApi.create({
        waveId: selectedOrder.waveId || '',
        orderId: selectedOrder.id,
        reviewerId,
        items: reviewItems.map(item => ({
          ...item,
          difference: item.actualQuantity - item.expectedQuantity
        })),
        remark: reviewRemark
      });
      
      if (response.success) {
        setShowReviewModal(false);
        setSelectedOrder(null);
        setReviewItems([]);
        setReviewRemark('');
        setReviewerId('');
        fetchOrders();
        fetchReviews();
      }
    } catch (error) {
      console.error('复核失败:', error);
    }
  };

  const handlePack = async () => {
    if (!selectedOrder || !packerId) return;
    
    try {
      const response = await packageApi.create({
        waveId: selectedOrder.waveId || '',
        orderId: selectedOrder.id,
        weight: packageWeight,
        items: selectedOrder.items.map(item => ({
          sku: item.sku,
          skuName: item.skuName,
          quantity: item.pickedQuantity || item.quantity
        })),
        packedBy: packerId,
        trackingNo: packageTrackingNo,
        logisticsCompany: packageLogistics,
        remark: packageRemark
      });
      
      if (response.success) {
        setShowPackModal(false);
        setSelectedOrder(null);
        setPackageWeight(0);
        setPackageTrackingNo('');
        setPackageLogistics('');
        setPackageRemark('');
        setPackerId('');
        fetchOrders();
      }
    } catch (error) {
      console.error('打包失败:', error);
    }
  };

  const updateReviewItemQuantity = (sku: string, quantity: number) => {
    setReviewItems(items => 
      items.map(item => 
        item.sku === sku ? { ...item, actualQuantity: Math.max(0, quantity) } : item
      )
    );
  };

  if (loading) {
    return <Loading text="加载数据中..." />;
  }

  const pendingReviewOrders = orders.filter(o => o.status === 'picked');
  const reviewingOrders = orders.filter(o => o.status === 'reviewing');
  const packedOrders = orders.filter(o => o.status === 'packed');
  const hasDiscrepancy = reviewItems.some(item => item.actualQuantity !== item.expectedQuantity);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">复核打包</h1>
        <p className="mt-1 text-sm text-gray-500">订单复核与打包出库管理</p>
      </div>

      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('review')}
          className={`px-6 py-3 text-sm font-medium ${
            activeTab === 'review'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          复核管理 ({pendingReviewOrders.length + reviewingOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('pack')}
          className={`px-6 py-3 text-sm font-medium ${
            activeTab === 'pack'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          打包出库 ({packedOrders.length})
        </button>
      </div>

      {activeTab === 'review' ? (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-gray-900">{pendingReviewOrders.length}</p>
                  <p className="text-sm text-gray-500">待复核</p>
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
                  <p className="text-2xl font-bold text-purple-600">{reviewingOrders.length}</p>
                  <p className="text-sm text-gray-500">复核中</p>
                </div>
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-green-600">{reviews.filter(r => r.status === 'matched').length}</p>
                  <p className="text-sm text-gray-500">已复核</p>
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
            {pendingReviewOrders.length === 0 && reviewingOrders.length === 0 ? (
              <EmptyState
                title="暂无待复核订单"
                description="所有订单已完成复核"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品数量</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">客户信息</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {[...pendingReviewOrders, ...reviewingOrders].map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-medium text-gray-900">{order.orderNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">
                            {order.items.length} 种商品
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{order.customerName}</p>
                            <p className="text-xs text-gray-500">{order.customerPhone}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => openReviewModal(order)}
                            className="text-sm text-blue-600 hover:text-blue-700"
                          >
                            开始复核
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {packedOrders.length === 0 ? (
              <EmptyState
                title="暂无待打包订单"
                description="请先完成订单复核"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品数量</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">收货地址</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {packedOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-medium text-gray-900">{order.orderNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">
                            {order.items.reduce((sum, item) => sum + (item.pickedQuantity || item.quantity), 0)} 件
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-500">{order.address}</span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => openPackModal(order)}
                            className="text-sm text-blue-600 hover:text-blue-700"
                          >
                            打包出库
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showReviewModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">订单复核 - {selectedOrder.orderNo}</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800 font-medium">客户信息</p>
                <p className="text-sm text-blue-600 mt-1">
                  {selectedOrder.customerName} - {selectedOrder.customerPhone}
                </p>
                <p className="text-xs text-blue-500 mt-1">{selectedOrder.address}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">商品复核 *</label>
                <div className="space-y-3">
                  {reviewItems.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{item.skuName}</p>
                        <p className="text-xs text-gray-500">{item.sku}</p>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-xs text-gray-500">应拣数量</p>
                          <p className="text-sm font-medium text-gray-900">{item.expectedQuantity}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">实拣数量</p>
                          <input
                            type="number"
                            value={item.actualQuantity}
                            onChange={(e) => updateReviewItemQuantity(item.sku, parseInt(e.target.value) || 0)}
                            className="w-20 px-2 py-1 border border-gray-300 rounded-lg text-sm text-center"
                            min={0}
                          />
                        </div>
                        {item.actualQuantity !== item.expectedQuantity && (
                          <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full">
                            差异 {item.actualQuantity - item.expectedQuantity > 0 ? '+' : ''}{item.actualQuantity - item.expectedQuantity}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">复核人 *</label>
                  <select
                    value={reviewerId}
                    onChange={(e) => setReviewerId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">请选择复核人</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">备注说明</label>
                <textarea
                  value={reviewRemark}
                  onChange={(e) => setReviewRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  rows={2}
                  placeholder="请填写复核备注..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowReviewModal(false);
                    setSelectedOrder(null);
                    setReviewItems([]);
                    setReviewRemark('');
                    setReviewerId('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleReview}
                  disabled={!reviewerId}
                  className={`px-4 py-2 rounded-lg transition-colors disabled:opacity-50 ${
                    hasDiscrepancy
                      ? 'bg-orange-600 text-white hover:bg-orange-700'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {hasDiscrepancy ? '确认有差异' : '确认复核通过'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPackModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">打包出库 - {selectedOrder.orderNo}</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-800 font-medium">商品信息</p>
                <p className="text-sm text-green-600 mt-1">
                  共 {selectedOrder.items.reduce((sum, item) => sum + (item.pickedQuantity || item.quantity), 0)} 件商品
                </p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">包裹重量 (kg) *</label>
                  <input
                    type="number"
                    value={packageWeight}
                    onChange={(e) => setPackageWeight(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min={0}
                    step={0.1}
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">物流单号</label>
                  <input
                    type="text"
                    value={packageTrackingNo}
                    onChange={(e) => setPackageTrackingNo(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="请输入物流单号"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">物流公司</label>
                  <input
                    type="text"
                    value={packageLogistics}
                    onChange={(e) => setPackageLogistics(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="请输入物流公司"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">打包人 *</label>
                  <select
                    value={packerId}
                    onChange={(e) => setPackerId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">请选择打包人</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
                  <textarea
                    value={packageRemark}
                    onChange={(e) => setPackageRemark(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    rows={2}
                    placeholder="请填写打包备注..."
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowPackModal(false);
                    setSelectedOrder(null);
                    setPackageWeight(0);
                    setPackageTrackingNo('');
                    setPackageLogistics('');
                    setPackageRemark('');
                    setPackerId('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handlePack}
                  disabled={!packerId || packageWeight <= 0}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  确认出库
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewPack;
