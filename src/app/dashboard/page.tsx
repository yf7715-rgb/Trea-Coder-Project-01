'use client';

import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Typography, Spin, Empty, message } from 'antd';
import {
  CarOutlined,
  WarningOutlined,
  ToolOutlined,
  SafetyCertificateOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import AppLayout from '@/components/AppLayout';
import { DEFECT_STATUS_COLORS, RISK_LEVEL_COLORS, RISK_LEVEL_LABELS, DEFECT_TYPE_LABELS } from '@/constants';

const { Title, Text } = Typography;

interface StatsData {
  overview: {
    totalRoads: number;
    totalDefects: number;
    pendingDefects: number;
    inRepairDefects: number;
    completedDefects: number;
    totalWorkOrders: number;
    pendingWorkOrders: number;
    inProgressWorkOrders: number;
    completedWorkOrders: number;
    totalInspections: number;
    pendingInspections: number;
    completedInspections: number;
    totalUsers: number;
  };
  byRisk: Record<string, number>;
  byType: Record<string, number>;
  byMonth: Array<{ month: string; count: number }>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      } else {
        message.error('获取统计数据失败');
      }
    } catch (error) {
      message.error('网络错误');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
          <Spin size="large" tip="加载中..." />
        </div>
      </AppLayout>
    );
  }

  if (!stats) {
    return (
      <AppLayout>
        <Empty description="暂无数据" />
      </AppLayout>
    );
  }

  const { overview, byRisk, byType, byMonth } = stats;

  const riskColumns = [
    {
      title: '风险等级',
      dataIndex: 'level',
      key: 'level',
      render: (level: string) => (
        <Tag color={RISK_LEVEL_COLORS[level as keyof typeof RISK_LEVEL_COLORS] || 'default'}>
          {RISK_LEVEL_LABELS[level as keyof typeof RISK_LEVEL_LABELS] || level}
        </Tag>
      ),
    },
    {
      title: '数量',
      dataIndex: 'count',
      key: 'count',
      width: 100,
    },
  ];

  const typeColumns = [
    {
      title: '病害类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => DEFECT_TYPE_LABELS[type as keyof typeof DEFECT_TYPE_LABELS] || type,
    },
    {
      title: '数量',
      dataIndex: 'count',
      key: 'count',
      width: 100,
    },
  ];

  const monthColumns = [
    {
      title: '月份',
      dataIndex: 'month',
      key: 'month',
    },
    {
      title: '上报数量',
      dataIndex: 'count',
      key: 'count',
    },
  ];

  const riskData = Object.entries(byRisk).map(([level, count]) => ({ key: level, level, count }));
  const typeData = Object.entries(byType).map(([type, count]) => ({ key: type, type, count }));
  const monthData = byMonth.map((item, idx) => ({ key: idx, ...item }));

  return (
    <AppLayout>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 0 }}>仪表盘</Title>
        <Text type="secondary">市政道路巡检系统整体概况</Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card className="stat-card">
            <Statistic
              title={<span style={{ fontSize: 14 }}>道路总数</span>}
              value={overview.totalRoads}
              prefix={<CarOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="stat-card">
            <Statistic
              title={<span style={{ fontSize: 14 }}>病害总数</span>}
              value={overview.totalDefects}
              prefix={<WarningOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="stat-card">
            <Statistic
              title={<span style={{ fontSize: 14 }}>工单总数</span>}
              value={overview.totalWorkOrders}
              prefix={<ToolOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="stat-card">
            <Statistic
              title={<span style={{ fontSize: 14 }}>巡检计划</span>}
              value={overview.totalInspections}
              prefix={<SafetyCertificateOutlined style={{ color: '#722ed1' }} />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} sm={8}>
          <Card title="待处理统计" size="small">
            <Row gutter={[8, 8]}>
              <Col span={12}>
                <Card size="small" style={{ textAlign: 'center', background: '#fff7e6' }}>
                  <ClockCircleOutlined style={{ fontSize: 24, color: '#faad14' }} />
                  <div style={{ marginTop: 8 }}>
                    <Text strong style={{ fontSize: 18 }}>{overview.pendingDefects}</Text>
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>待处理病害</Text>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" style={{ textAlign: 'center', background: '#e6f7ff' }}>
                  <ExclamationCircleOutlined style={{ fontSize: 24, color: '#1890ff' }} />
                  <div style={{ marginTop: 8 }}>
                    <Text strong style={{ fontSize: 18 }}>{overview.inRepairDefects}</Text>
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>维修中</Text>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" style={{ textAlign: 'center', background: '#f6ffed' }}>
                  <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a' }} />
                  <div style={{ marginTop: 8 }}>
                    <Text strong style={{ fontSize: 18 }}>{overview.completedDefects}</Text>
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>已完成</Text>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" style={{ textAlign: 'center', background: '#f0f5ff' }}>
                  <RiseOutlined style={{ fontSize: 24, color: '#722ed1' }} />
                  <div style={{ marginTop: 8 }}>
                    <Text strong style={{ fontSize: 18 }}>{overview.completedInspections}</Text>
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>已完成巡检</Text>
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card title="按风险等级统计" size="small">
            <Table
              columns={riskColumns}
              dataSource={riskData}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card title="按月度趋势" size="small">
            <Table
              columns={monthColumns}
              dataSource={monthData}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="按病害类型统计" size="small">
            <Table
              columns={typeColumns}
              dataSource={typeData}
              pagination={false}
              size="small"
              scroll={{ x: 400 }}
            />
          </Card>
        </Col>
      </Row>
    </AppLayout>
  );
}
