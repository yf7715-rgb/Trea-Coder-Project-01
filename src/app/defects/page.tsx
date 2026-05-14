'use client';

import React, { useEffect, useState } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Space,
  Tag,
  Modal,
  Form,
  message,
  Popconfirm,
  Spin,
  Empty,
  Drawer,
  Descriptions,
  Divider,
  Typography,
  Timeline,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import AppLayout from '@/components/AppLayout';
import dayjs from 'dayjs';
import {
  DEFECT_STATUS_LABELS,
  DEFECT_STATUS_COLORS,
  DEFECT_STATUS_OPTIONS,
  DEFECT_TYPE_LABELS,
  DEFECT_TYPE_OPTIONS,
  RISK_LEVEL_LABELS,
  RISK_LEVEL_COLORS,
  RISK_LEVEL_OPTIONS,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUS_COLORS,
  WORK_ORDER_PRIORITY_LABELS,
  WORK_ORDER_PRIORITY_COLORS,
} from '@/constants';
import { DefectStatus, RiskLevel } from '@/types';
import { useRefreshListener } from '@/hooks/useRefresh';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

interface Defect {
  id: string;
  defectCode: string;
  roadId: string;
  road: { roadCode: string; roadName: string; district: string };
  inspectionId: string | null;
  reporterId: string;
  reporter: { id: string; name: string };
  defectType: string;
  locationDetail: string;
  latitude: number | null;
  longitude: number | null;
  riskLevel: string;
  description: string;
  photos: string | null;
  status: string;
  reportedAt: string;
  confirmedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  _count?: { workOrders: number; history: number };
  workOrders?: Array<any>;
  history?: Array<{
    id: string;
    action: string;
    actorName: string;
    actorRole: string;
    fromStatus: string | null;
    toStatus: string | null;
    remark: string | null;
    createdAt: string;
  }>;
}

interface RoadOption {
  id: string;
  roadCode: string;
  roadName: string;
}

export default function DefectsPage() {
  const [defects, setDefects] = useState<Defect[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [filters, setFilters] = useState({ keyword: '', status: '', riskLevel: '', defectType: '' });
  const [roads, setRoads] = useState<RoadOption[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [viewingItem, setViewingItem] = useState<Defect | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchOptions();
    fetchData();
  }, [page, filters]);

  useRefreshListener(`defect:${viewingItem?.id || ''}`, () => {
    if (viewingItem) {
      handleView(viewingItem.id);
    }
  });

  const fetchOptions = async () => {
    try {
      const response = await fetch('/api/roads?pageSize=100');
      if (response.ok) {
        const data = await response.json();
        setRoads(data.list);
      }
    } catch (error) {
      console.error('Fetch options error:', error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        ...(filters.keyword && { keyword: filters.keyword }),
        ...(filters.status && { status: filters.status }),
        ...(filters.riskLevel && { riskLevel: filters.riskLevel }),
        ...(filters.defectType && { defectType: filters.defectType }),
      });
      const response = await fetch(`/api/defects?${params}`);
      if (response.ok) {
        const data = await response.json();
        setDefects(data.list);
        setTotal(data.total);
      } else {
        message.error('获取病害列表失败');
      }
    } catch (error) {
      message.error('网络错误');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (id: string) => {
    try {
      const response = await fetch(`/api/defects/${id}`);
      if (response.ok) {
        const data = await response.json();
        setViewingItem(data);
        setDrawerVisible(true);
      } else {
        message.error('获取详情失败');
      }
    } catch (error) {
      message.error('网络错误');
    }
  };

  const handleAdd = () => {
    form.resetFields();
    setModalVisible(true);
  };

  const handleSubmit = async (values: any) => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/defects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (response.ok) {
        message.success('上报成功');
        setModalVisible(false);
        fetchData();
      } else {
        const data = await response.json();
        message.error(data.error || '操作失败');
      }
    } catch (error) {
      message.error('网络错误');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id: string, action: string, remark?: string) => {
    try {
      const response = await fetch(`/api/defects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, remark }),
      });
      if (response.ok) {
        message.success('操作成功');
        fetchData();
      } else {
        const data = await response.json();
        message.error(data.error || '操作失败');
      }
    } catch (error) {
      message.error('网络错误');
    }
  };

  const getAvailableActions = (status: string) => {
    const actions: Array<{ key: string; label: string; danger?: boolean }> = [];
    if (status === DefectStatus.REPORTED) {
      actions.push({ key: 'confirm', label: '确认病害' });
    }
    if (status === DefectStatus.AWAITING_ACCEPTANCE) {
      actions.push({ key: 'accept', label: '验收通过' });
      actions.push({ key: 'reject', label: '验收驳回', danger: true });
    }
    if ([DefectStatus.ACCEPTED, DefectStatus.REJECTED].includes(status as DefectStatus)) {
      actions.push({ key: 'close', label: '关闭' });
    }
    return actions;
  };

  const columns = [
    {
      title: '病害编号',
      dataIndex: 'defectCode',
      key: 'defectCode',
      width: 160,
      render: (code: string) => <Text copyable>{code}</Text>,
    },
    {
      title: '道路',
      key: 'road',
      width: 160,
      render: (_: any, record: Defect) => (
        <div>
          <div>{record.road.roadName}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>{record.road.district}</Text>
        </div>
      ),
    },
    {
      title: '病害类型',
      dataIndex: 'defectType',
      key: 'defectType',
      width: 100,
      render: (type: string) => DEFECT_TYPE_LABELS[type as keyof typeof DEFECT_TYPE_LABELS] || type,
    },
    {
      title: '风险等级',
      dataIndex: 'riskLevel',
      key: 'riskLevel',
      width: 100,
      render: (level: string) => (
        <Tag color={RISK_LEVEL_COLORS[level as keyof typeof RISK_LEVEL_COLORS]}>
          {RISK_LEVEL_LABELS[level as keyof typeof RISK_LEVEL_LABELS]}
        </Tag>
      ),
    },
    {
      title: '位置描述',
      dataIndex: 'locationDetail',
      key: 'locationDetail',
      width: 180,
      ellipsis: true,
    },
    {
      title: '上报人',
      dataIndex: ['reporter', 'name'],
      key: 'reporter',
      width: 80,
    },
    {
      title: '工单',
      dataIndex: ['_count', 'workOrders'],
      key: 'workOrders',
      width: 80,
      render: (count: number) => <Tag color={count > 0 ? 'blue' : 'default'}>{count || 0}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={DEFECT_STATUS_COLORS[status as keyof typeof DEFECT_STATUS_COLORS]}>
          {DEFECT_STATUS_LABELS[status as keyof typeof DEFECT_STATUS_LABELS]}
        </Tag>
      ),
    },
    {
      title: '上报时间',
      dataIndex: 'reportedAt',
      key: 'reportedAt',
      width: 150,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (_: any, record: Defect) => {
        const actions = getAvailableActions(record.status);
        return (
          <Space size="small" wrap>
            <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleView(record.id)}>
              查看
            </Button>
            {actions.map((action) => (
              <Tooltip key={action.key} title={action.label}>
                <Button
                  type="link"
                  size="small"
                  danger={action.danger}
                  onClick={() => {
                    if (['reject', 'close'].includes(action.key)) {
                      Modal.confirm({
                        title: `确认${action.label}？`,
                        content: (
                          <Form layout="vertical">
                            <Form.Item name="remark" label="备注">
                              <TextArea rows={2} placeholder="请输入备注" id={`remark-${record.id}`} />
                            </Form.Item>
                          </Form>
                        ),
                        onOk: async () => {
                          const remark = (document.getElementById(`remark-${record.id}`) as HTMLTextAreaElement)?.value || '';
                          await handleAction(record.id, action.key, remark);
                        },
                      });
                    } else {
                      handleAction(record.id, action.key);
                    }
                  }}
                >
                  {action.label}
                </Button>
              </Tooltip>
            ))}
          </Space>
        );
      },
    },
  ];

  return (
    <AppLayout>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 0 }}>病害管理</Title>
        <Text type="secondary">上报、确认和追踪道路病害问题</Text>
      </div>

      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Space wrap>
            <Input
              placeholder="搜索病害编号或位置"
              prefix={<SearchOutlined />}
              style={{ width: 220 }}
              allowClear
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              onPressEnter={() => setPage(1)}
            />
            <Select
              placeholder="病害状态"
              style={{ width: 140 }}
              allowClear
              options={DEFECT_STATUS_OPTIONS}
              onChange={(value) => {
                setFilters({ ...filters, status: value || '' });
                setPage(1);
              }}
            />
            <Select
              placeholder="风险等级"
              style={{ width: 120 }}
              allowClear
              options={RISK_LEVEL_OPTIONS}
              onChange={(value) => {
                setFilters({ ...filters, riskLevel: value || '' });
                setPage(1);
              }}
            />
            <Select
              placeholder="病害类型"
              style={{ width: 120 }}
              allowClear
              options={DEFECT_TYPE_OPTIONS}
              onChange={(value) => {
                setFilters({ ...filters, defectType: value || '' });
                setPage(1);
              }}
            />
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              上报病害
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={defects}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1500 }}
          locale={{
            emptyText: loading ? <Spin tip="加载中..." /> : <Empty description="暂无病害数据" />,
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (p) => setPage(p),
          }}
        />
      </Card>

      <Modal
        title="上报病害"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={560}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="roadId" label="所属道路" rules={[{ required: true, message: '请选择道路' }]}>
            <Select placeholder="请选择道路" showSearch optionFilterProp="children">
              {roads.map((road) => (
                <Option key={road.id} value={road.id}>
                  {road.roadName} ({road.roadCode})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="defectType" label="病害类型" rules={[{ required: true, message: '请选择病害类型' }]}>
            <Select placeholder="请选择病害类型">
              {DEFECT_TYPE_OPTIONS.map((opt) => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="riskLevel" label="风险等级" rules={[{ required: true, message: '请选择风险等级' }]}>
            <Select placeholder="请选择风险等级">
              {RISK_LEVEL_OPTIONS.map((opt) => (
                <Option key={opt.value} value={opt.value}>
                  <Tag color={RISK_LEVEL_COLORS[opt.value as keyof typeof RISK_LEVEL_COLORS]}>{opt.label}</Tag>
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="locationDetail" label="位置描述" rules={[{ required: true, message: '请输入位置描述' }]}>
            <Input placeholder="如：东侧K1+200处，靠近公交站台" />
          </Form.Item>
          <Form.Item name="description" label="问题描述" rules={[{ required: true, message: '请输入问题描述' }]}>
            <TextArea rows={3} placeholder="请详细描述病害情况" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="病害详情"
        width={640}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        destroyOnClose
      >
        {viewingItem && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="病害编号" span={1}>{viewingItem.defectCode}</Descriptions.Item>
              <Descriptions.Item label="风险等级" span={1}>
                <Tag color={RISK_LEVEL_COLORS[viewingItem.riskLevel as keyof typeof RISK_LEVEL_COLORS]}>
                  {RISK_LEVEL_LABELS[viewingItem.riskLevel as keyof typeof RISK_LEVEL_LABELS]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="道路" span={2}>
                {viewingItem.road?.roadName} ({viewingItem.road?.roadCode})
              </Descriptions.Item>
              <Descriptions.Item label="病害类型" span={1}>
                {DEFECT_TYPE_LABELS[viewingItem.defectType as keyof typeof DEFECT_TYPE_LABELS]}
              </Descriptions.Item>
              <Descriptions.Item label="状态" span={1}>
                <Tag color={DEFECT_STATUS_COLORS[viewingItem.status as keyof typeof DEFECT_STATUS_COLORS]}>
                  {DEFECT_STATUS_LABELS[viewingItem.status as keyof typeof DEFECT_STATUS_LABELS]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="位置" span={2}>{viewingItem.locationDetail}</Descriptions.Item>
              <Descriptions.Item label="上报人" span={1}>{viewingItem.reporter?.name}</Descriptions.Item>
              <Descriptions.Item label="上报时间" span={1}>
                {dayjs(viewingItem.reportedAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="问题描述" span={2}>{viewingItem.description}</Descriptions.Item>
            </Descriptions>

            {viewingItem.workOrders && viewingItem.workOrders.length > 0 && (
              <>
                <Divider>关联工单</Divider>
                <Table
                  columns={[
                    { title: '工单号', dataIndex: 'orderCode', key: 'orderCode' },
                    {
                      title: '优先级',
                      dataIndex: 'priority',
                      key: 'priority',
                      render: (priority: string) => (
                        <Tag color={WORK_ORDER_PRIORITY_COLORS[priority] || 'default'}>
                          {WORK_ORDER_PRIORITY_LABELS[priority] || priority}
                        </Tag>
                      ),
                    },
                    {
                      title: '状态',
                      dataIndex: 'status',
                      key: 'status',
                      render: (status: string) => (
                        <Tag color={WORK_ORDER_STATUS_COLORS[status] || 'default'}>
                          {WORK_ORDER_STATUS_LABELS[status] || status}
                        </Tag>
                      ),
                    },
                    { title: '分配给', dataIndex: ['assignedTo', 'name'], key: 'assignedTo' },
                  ]}
                  dataSource={viewingItem.workOrders}
                  rowKey={(r: any, idx: number) => idx}
                  pagination={false}
                  size="small"
                />
              </>
            )}

            {viewingItem.history && viewingItem.history.length > 0 && (
              <>
                <Divider>处理历史</Divider>
                <Timeline className="timeline-container">
                  {viewingItem.history.slice().reverse().map((item) => (
                    <Timeline.Item key={item.id}>
                      <div>
                        <Text strong>{item.action}</Text>
                        <Text type="secondary" style={{ marginLeft: 8 }}>
                          {item.actorName} ({item.actorRole})
                        </Text>
                      </div>
                      {item.remark && (
                        <div style={{ fontSize: 12, color: '#666' }}>备注: {item.remark}</div>
                      )}
                      <div style={{ fontSize: 12, color: '#999' }}>
                        {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                      </div>
                    </Timeline.Item>
                  ))}
                </Timeline>
              </>
            )}
          </>
        )}
      </Drawer>
    </AppLayout>
  );
}
