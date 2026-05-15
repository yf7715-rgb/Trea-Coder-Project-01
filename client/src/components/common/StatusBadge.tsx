import React from 'react';
import { OrderStatus, WaveStatus, TaskStatus, ShortageStatus, ReviewStatus } from '../../types';

type StatusType = OrderStatus | WaveStatus | TaskStatus | ShortageStatus | ReviewStatus;

const statusConfig: Record<StatusType, { label: string; color: string }> = {
  [OrderStatus.PENDING]: { label: '待处理', color: 'bg-yellow-100 text-yellow-800' },
  [OrderStatus.IN_WAVE]: { label: '已入波次', color: 'bg-blue-100 text-blue-800' },
  [OrderStatus.PICKING]: { label: '拣货中', color: 'bg-purple-100 text-purple-800' },
  [OrderStatus.PICKED]: { label: '拣货完成', color: 'bg-green-100 text-green-800' },
  [OrderStatus.REVIEWING]: { label: '复核中', color: 'bg-indigo-100 text-indigo-800' },
  [OrderStatus.PACKED]: { label: '已打包', color: 'bg-teal-100 text-teal-800' },
  [OrderStatus.SHIPPED]: { label: '已出库', color: 'bg-emerald-100 text-emerald-800' },
  [OrderStatus.CANCELLED]: { label: '已取消', color: 'bg-gray-200 text-gray-600' },
  [OrderStatus.EXCEPTION]: { label: '待处理', color: 'bg-red-100 text-red-800' },
  [WaveStatus.CREATED]: { label: '已创建', color: 'bg-yellow-100 text-yellow-800' },
  [WaveStatus.PICKING]: { label: '拣货中', color: 'bg-purple-100 text-purple-800' },
  [WaveStatus.PICKED]: { label: '拣货完成', color: 'bg-green-100 text-green-800' },
  [WaveStatus.REVIEWING]: { label: '复核中', color: 'bg-indigo-100 text-indigo-800' },
  [WaveStatus.COMPLETED]: { label: '已完成', color: 'bg-emerald-100 text-emerald-800' },
  [WaveStatus.EXCEPTION]: { label: '异常', color: 'bg-red-100 text-red-800' },
  [TaskStatus.PENDING]: { label: '待拣货', color: 'bg-yellow-100 text-yellow-800' },
  [TaskStatus.PICKING]: { label: '拣货中', color: 'bg-purple-100 text-purple-800' },
  [TaskStatus.PICKED]: { label: '已拣货', color: 'bg-green-100 text-green-800' },
  [TaskStatus.SHORTAGE]: { label: '缺货', color: 'bg-red-100 text-red-800' },
  [TaskStatus.COMPLETED]: { label: '已完成', color: 'bg-emerald-100 text-emerald-800' },
  [TaskStatus.CANCELLED]: { label: '已取消', color: 'bg-gray-100 text-gray-800' },
  [ShortageStatus.REPORTED]: { label: '已上报', color: 'bg-red-100 text-red-800' },
  [ShortageStatus.CONFIRMED]: { label: '已确认', color: 'bg-orange-100 text-orange-800' },
  [ShortageStatus.RESOLVED]: { label: '已解决', color: 'bg-green-100 text-green-800' },
  [ShortageStatus.CANCELLED]: { label: '已取消', color: 'bg-gray-100 text-gray-800' },
  [ReviewStatus.PENDING]: { label: '待复核', color: 'bg-yellow-100 text-yellow-800' },
  [ReviewStatus.REVIEWING]: { label: '复核中', color: 'bg-purple-100 text-purple-800' },
  [ReviewStatus.MATCHED]: { label: '一致', color: 'bg-green-100 text-green-800' },
  [ReviewStatus.DISCREPANCY]: { label: '有差异', color: 'bg-red-100 text-red-800' },
  [ReviewStatus.RESOLVED]: { label: '已解决', color: 'bg-emerald-100 text-emerald-800' },
};

interface StatusBadgeProps {
  status: StatusType;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const config = statusConfig[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  );
};

export default StatusBadge;
