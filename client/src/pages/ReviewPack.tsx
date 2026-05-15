import React, { useEffect, useState } from 'react';
import { Order, OrderStatus, ReviewRecord, Package, Wave, ReviewStatus } from '../types';
import { orderApi, reviewApi, packageApi, waveApi } from '../api';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';
import { useApp } from '../context/AppContext';

const ReviewPack: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'review' | 'pack' | 'exception'>('review');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showPackModal, setShowPackModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedReview, setSelectedReview] = useState<ReviewRecord | null>(null);
  const [reviewItems, setReviewItems] = useState<{ sku: string; skuName: string; expectedQuantity: number; actualQuantity: number }[]>([]);
  const [reviewRemark, setReviewRemark] = useState('');
  const [resolveSolution, setResolveSolution] = useState('');
  const [resolveRemark, setResolveRemark] = useState('');
  const [packageWeight, setPackageWeight] = useState(0);
  const [packageTrackingNo, setPackageTrackingNo] = useState('');
  const [packageLogisticsCompany, setPackageLogisticsCompany] = useState('');
  const [packageRemark, setPackageRemark] = useState('');
  const { currentUser } = useApp();

  useEffect(() => {
    fetchOrders();
    fetchWaves();
    fetchReviews();
    fetchPackages();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await orderApi.getOrders();
      if (response.success && response.data) {
        setOrders(response.data);
      }
    } catch (error) {
      console.error('获取订单失败:', error);
    }
  };

  const fetchWaves = async () => {
    try {
      const response = await waveApi.getWaves();
      if (response.success && response.data) {
        setWaves(response.data);
      }
    } catch (error) {
      console.error('获取波次失败:', error);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await reviewApi.getReviews();
      if (response.success && response.data) {
        setReviews(response.data);
      }
    } catch (error) {
      console.error('获取复核记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await packageApi.getPackages();
      if (response.success && response.data) {
        setPackages(response.data);
      }
    } catch (error) {
      console.error('获取包裹记录失败:', error);
    }
  };

  const handleCreateReview = async () => {
    if (!selectedOrder || !currentUser) return;
    
    try {
      const wave = waves.find(w => w.orderIds.includes(selectedOrder.id));
      const response = await reviewApi.createReview({
        waveId: wave?.id || '',
        orderId: selectedOrder.id,
        reviewerId: currentUser.id,
        items: reviewItems,
        remark: reviewRemark,
      });
      if (response.success) {
        setShowReviewModal(false);
        setSelectedOrder(null);
        setReviewItems([]);
        setReviewRemark('');
        fetchOrders();
        fetchReviews();
      }
    } catch (error) {
      console.error('创建复核记录失败:', error);
    }
  };

  const handleCreatePackage = async () => {
    if (!selectedOrder || !currentUser) return;
    
    try {
      const wave = waves.find(w => w.orderIds.includes(selectedOrder.id));
      const response = await packageApi.createPackage({
        waveId: wave?.id || '',
        orderId: selectedOrder.id,
        weight: packageWeight,
        items: selectedOrder.items.map(item => ({
          sku: item.sku,
          skuName: item.skuName,
          quantity: item.pickedQuantity || item.quantity,
        })),
        packedBy: currentUser.id,
        packedByName: currentUser.name,
        trackingNo: packageTrackingNo,
        logisticsCompany: packageLogisticsCompany,
        remark: packageRemark,
      });
      if (response.success) {
        setShowPackModal(false);
        setSelectedOrder(null);
        setPackageWeight(0);
        setPackageTrackingNo('');
        setPackageLogisticsCompany('');
        setPackageRemark('');
        fetchOrders();
        fetchPackages();
      }
    } catch (error) {
      console.error('创建包裹失败:', error);
    }
  };

  const handleResolveDiscrepancy = async () => {
    if (!selectedReview || !currentUser) return;
    
    try {
      const response = await reviewApi.resolveDiscrepancy(selectedReview.id, {
        handlerId: currentUser.id,
        handlerName: currentUser.name,
        solution: resolveSolution,
        remark: resolveRemark,
      });
      if (response.success) {
        setShowResolveModal(false);
        setSelectedReview(null);
        setResolveSolution('');
        setResolveRemark('');
        fetchOrders();
        fetchReviews();
      }
    } catch (error) {
      console.error('处理差异失败:', error);
    }
  };

  const handleShipOrder = async (order: Order) => {
    try {
      const response = await orderApi.shipOrder(order.id);
      if (response.success) {
        fetchOrders();
      }
    } catch (error) {
      console.error('出库失败:', error);
    }
  };

  const openReviewModal = (order: Order) => {
    setSelectedOrder(order);
    setReviewItems(order.items.map(item => ({
      sku: item.sku,
      skuName: item.skuName,
      expectedQuantity: item.quantity,
      actualQuantity: item.pickedQuantity || item.quantity,
    })));
    setShowReviewModal(true);
  };

  const openPackModal = (order: Order) => {
    setSelectedOrder(order);
    setPackageWeight(0);
    setPackageTrackingNo('');
    setPackageLogisticsCompany('');
    setPackageRemark('');
    setShowPackModal(true);
  };

  const openResolveModal = (review: ReviewRecord) => {
    setSelectedReview(review);
    setResolveSolution('');
    setResolveRemark('');
    setShowResolveModal(true);
  };

  const pendingReviewOrders = orders.filter(o => 
    o.status === OrderStatus.PICKED
  );

  const pendingPackOrders = orders.filter(o => 
    o.status === OrderStatus.REVIEWING
  );

  const exceptionOrders = orders.filter(o => 
    o.status === OrderStatus.EXCEPTION
  );

  const completedOrders = orders.filter(o => 
    o.status === OrderStatus.PACKED || o.status === OrderStatus.SHIPPED
  );

  const cancelledOrders = orders.filter(o => 
    o.status === OrderStatus.CANCELLED
  );

  const discrepancyReviews = reviews.filter(r => 
    r.status === ReviewStatus.DISCREPANCY
  );

  if (loading) {
    return <Loading text="加载中..." />;
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">复核打包</h1>
        <p className="mt-1 text-sm text-gray-500">复核订单并完成打包出库</p>
      </div>

      <div className="mb-6">
        <div className="flex space-x-4 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('review')}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'review'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            复核管理 ({pendingReviewOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('pack')}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'pack'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            打包管理 ({pendingPackOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('exception')}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'exception'
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            异常订单 ({exceptionOrders.length})
          </button>
        </div>
      </div>

      {activeTab === 'review' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {pendingReviewOrders.length === 0 ? (
            <EmptyState
              title="暂无待复核订单"
              description="系统中没有待复核的订单"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">客户</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品数</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pendingReviewOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <span className="font-medium text-gray-900">{order.orderNo}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{order.customerName}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{order.items.length} 件</span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(order.createdAt).toLocaleString('zh-CN')}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => openReviewModal(order)}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          复核
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reviews.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">复核记录</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">复核人</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">复核时间</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {reviews.map((review) => (
                      <tr key={review.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-medium text-gray-900">{review.orderNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{review.reviewerName}</span>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={review.status} />
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(review.createdAt).toLocaleString('zh-CN')}
                        </td>
                        <td className="px-6 py-4">
                          {review.status === ReviewStatus.DISCREPANCY && (
                            <button
                              onClick={() => openResolveModal(review)}
                              className="text-sm text-red-600 hover:text-red-700"
                            >
                              处理差异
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
        </div>
      )}

      {activeTab === 'pack' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {pendingPackOrders.length === 0 ? (
            <EmptyState
              title="暂无待打包订单"
              description="系统中没有待打包的订单"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">客户</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品数</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pendingPackOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <span className="font-medium text-gray-900">{order.orderNo}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{order.customerName}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{order.items.length} 件</span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(order.createdAt).toLocaleString('zh-CN')}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => openPackModal(order)}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          打包
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {packages.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">包裹记录</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">包裹号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">重量</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">物流单号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">打包人</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">打包时间</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {packages.map((pkg) => (
                      <tr key={pkg.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-medium text-gray-900">{pkg.packageNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{pkg.orderNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{pkg.weight} kg</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{pkg.trackingNo || '-'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{pkg.packedByName}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(pkg.packedAt).toLocaleString('zh-CN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {completedOrders.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">已完成订单</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">客户</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品数</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {completedOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-medium text-gray-900">{order.orderNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{order.customerName}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{order.items.length} 件</span>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(order.createdAt).toLocaleString('zh-CN')}
                        </td>
                        <td className="px-6 py-4">
                          {order.status === OrderStatus.PACKED && (
                            <button
                              onClick={() => handleShipOrder(order)}
                              className="text-sm text-green-600 hover:text-green-700"
                            >
                              出库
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
        </div>
      )}

      {activeTab === 'exception' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {exceptionOrders.length === 0 ? (
            <EmptyState
              title="暂无待处理异常订单"
              description="系统中没有待处理的异常订单"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">客户</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品数</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {exceptionOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <span className="font-medium text-gray-900">{order.orderNo}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{order.customerName}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{order.items.length} 件</span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(order.createdAt).toLocaleString('zh-CN')}
                      </td>
                      <td className="px-6 py-4">
                        {discrepancyReviews.find(r => r.orderId === order.id) && (
                          <button
                            onClick={() => openResolveModal(discrepancyReviews.find(r => r.orderId === order.id)!)}
                            className="text-sm text-red-600 hover:text-red-700"
                          >
                            处理差异
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {cancelledOrders.length > 0 && (
            <div className="mt-6 border-t border-gray-100 pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">已取消订单</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">订单号</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">客户</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品数</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {cancelledOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-medium text-gray-900">{order.orderNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{order.customerName}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{order.items.length} 件</span>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(order.createdAt).toLocaleString('zh-CN')}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-400">-</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {showReviewModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">订单复核</h2>
              <p className="text-sm text-gray-500 mt-1">订单号: {selectedOrder?.orderNo}</p>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">商品明细</h3>
                <div className="space-y-3">
                  {reviewItems.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{item.skuName}</p>
                        <p className="text-xs text-gray-500">{item.sku}</p>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-600">应发: {item.expectedQuantity}</span>
                        <input
                          type="number"
                          value={item.actualQuantity}
                          onChange={(e) => {
                            const newItems = [...reviewItems];
                            newItems[index].actualQuantity = parseInt(e.target.value) || 0;
                            setReviewItems(newItems);
                          }}
                          className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          min="0"
                        />
                        {item.actualQuantity !== item.expectedQuantity && (
                          <span className="text-sm text-red-600">差异</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
                <textarea
                  value={reviewRemark}
                  onChange={(e) => setReviewRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="请输入复核备注"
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
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleCreateReview}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  确认复核
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPackModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">打包出库</h2>
              <p className="text-sm text-gray-500 mt-1">订单号: {selectedOrder?.orderNo}</p>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">商品明细</h3>
                <div className="space-y-2">
                  {selectedOrder?.items.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{item.skuName}</p>
                        <p className="text-xs text-gray-500">{item.sku}</p>
                      </div>
                      <span className="text-sm text-gray-600">数量: {item.pickedQuantity || item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">包裹重量 (kg)</label>
                  <input
                    type="number"
                    value={packageWeight}
                    onChange={(e) => setPackageWeight(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">物流公司</label>
                  <select
                    value={packageLogisticsCompany}
                    onChange={(e) => setPackageLogisticsCompany(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">请选择物流公司</option>
                    <option value="顺丰">顺丰</option>
                    <option value="中通">中通</option>
                    <option value="圆通">圆通</option>
                    <option value="韵达">韵达</option>
                    <option value="申通">申通</option>
                    <option value="京东">京东</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">物流单号</label>
                <input
                  type="text"
                  value={packageTrackingNo}
                  onChange={(e) => setPackageTrackingNo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="请输入物流单号"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
                <textarea
                  value={packageRemark}
                  onChange={(e) => setPackageRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="请输入打包备注"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowPackModal(false);
                    setSelectedOrder(null);
                    setPackageWeight(0);
                    setPackageTrackingNo('');
                    setPackageLogisticsCompany('');
                    setPackageRemark('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleCreatePackage}
                  disabled={packageWeight <= 0}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  确认打包
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showResolveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">处理复核差异</h2>
              <p className="text-sm text-gray-500 mt-1">订单号: {selectedReview?.orderNo}</p>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">差异明细</h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedReview?.items.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{item.skuName}</p>
                        <p className="text-xs text-gray-500">{item.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">应发: {item.expectedQuantity} / 实发: {item.actualQuantity}</p>
                        <p className="text-xs text-red-600 font-medium">差异: {item.difference}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">处理方案</label>
                <select
                  value={resolveSolution}
                  onChange={(e) => setResolveSolution(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                >
                  <option value="">请选择处理方案</option>
                  <option value="continue">确认无误，继续流程</option>
                  <option value="cancel">取消订单</option>
                  <option value="other">其他处理</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">处理备注</label>
                <textarea
                  value={resolveRemark}
                  onChange={(e) => setResolveRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  rows={3}
                  placeholder="请输入处理备注"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowResolveModal(false);
                    setSelectedReview(null);
                    setResolveSolution('');
                    setResolveRemark('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleResolveDiscrepancy}
                  disabled={!resolveSolution}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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

export default ReviewPack;