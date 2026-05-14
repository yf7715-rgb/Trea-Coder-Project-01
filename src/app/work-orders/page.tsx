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
  InputNumber,
  message,
  Spin,
  Empty,
  Drawer,
  Descriptions,
  Divider,
  Typography,
  Timeline,
  Progress,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EyeOutlined,
  ReloadOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  StepForwardOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import AppLayout from '@/components/AppLayout';
import dayjs from 'dayjs';
import {
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUS_COLORS,
  WORK_ORDER_STATUS_OPTIONS,
  CLOSURE_IMPACT_LABELS,
  CLOSURE_IMPACT_COLORS,
  CLOSURE_IMPACT_OPTIONS,
  RISK_LEVEL_LABELS,
  RISK_LEVEL_COLORS,
} from '@/constants';
import { WorkOrderStatus, DefectStatus } from '@/types';
import { emitRefresh } from '@/hooks/useRefresh';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

interface WorkOrder {
  id: string;
  orderCode: string;
  defectId: string;
  defect: {
    defectCode: string;
    defectType: string;
    riskLevel: string;
    locationDetail: string;
    road: { roadName: string };
  };
  assignedToId: string | null;
  assignedTo: { id: string; name: string; phone: string } | null;
  createdById: string;
  createdBy: { name: string };
  priority: string;
  description: string;
  roadClosureImpact: string;
  closureStart: string | null;
  closureEnd: string | null;
  estimatedManHours: number | null;
  materials: string | null;
  status: string;
  assignedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  _count?: { progress: number };
  progress?: Array<{
    id: string;
    progress: number;
    description: string | null;
    createdAt: string;
  }>;
  acceptance?: {
    id: string;
    result: string;
    remark: string | null;
    acceptedAt: string;
    inspector: { name: string };
  };
}

interface UserOption {
  value: string;
  label: string;
  phone?: string;
}

interface DefectOption {
  id: string;
  defectCode: string;
  defectType: string;
  riskLevel: string;
  locationDetail: string;
  road: { roadName: string };
}

export default function WorkOrdersPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [filters, setFilters] = useState({ keyword: '', status: '' });
  const [maintenanceUsers, setMaintenanceUsers] = useState<UserOption[]>([]);
  const [pendingDefects, setPendingDefects] = useState<DefectOption[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [progressModalVisible, setProgressModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [viewingItem, setViewingItem] = useState<WorkOrder | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<WorkOrder | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [progressForm] = Form.useForm();

  useEffect(() => {
    fetchOptions();
    fetchData();
  }, [page, filters]);

  const fetchOptions = async () => {
    try {
      const [usersRes, defectsRes] = await Promise.all([
        fetch('/api/users/options'),
        fetch('/api/defects?status=CONFIRMED&pageSize=100'),
      ]);
      if (usersRes.ok) {
        const data = await usersRes.json();
        setMaintenanceUsers(data.maintenance);
      }
      if (defectsRes.ok) {
        const data = await defectsRes.json();
        setPendingDefects(data.list);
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
      });
      const response = await fetch(`/api/work-orders?${params}`);
      if (response.ok) {
        const data = await response.json();
        setWorkOrders(data.list);
        setTotal(data.total);
      } else {
        message.error('获取工单列表失败');
      }
    } catch (error) {
      message.error('网络错误');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (id: string) => {
    try {
      const response = await fetch(`/api/work-orders/${id}`);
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
      const response = await fetch('/api/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (response.ok) {
        message.success('创建成功');
        setModalVisible(false);
        fetchData();
        fetchOptions();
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

  const handleAction = async (id: string, action: string, extraData?: any, defectId?: string) => {
    const response = await fetch(`/api/work-orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...extraData }),
    });
    if (response.ok) {
      message.success('操作成功');
      fetchData();
      if (viewingItem && viewingItem.id === id) {
        handleView(id);
      }
      if (defectId && (action === 'accept' || action === 'reject')) {
        emitRefresh(`defect:${defectId}`);
      }
      return true;
    } else {
      const data = await response.json();
      message.error(data.error || '操作失败');
      throw new Error(data.error || '操作失败');
    }
  };

  const handleProgressSubmit = async (values: any) => {
    if (!selectedOrder) return;
    await handleAction(selectedOrder.id, 'progress', values);
    setProgressModalVisible(false);
    progressForm.resetFields();
    handleView(selectedOrder.id);
  };

  const getAvailableActions = (record: WorkOrder) => {
    const actions: Array<{ key: string; label: string; icon: React.ReactNode; danger?: boolean }> = [];
    if (record.status === WorkOrderStatus.PENDING && maintenanceUsers.length > 0) {
      actions.push({ key: 'assign', label: '分配', icon: null });
    }
    if (record.status === WorkOrderStatus.ASSIGNED) {
      actions.push({ key: 'start', label: '开始维修', icon: <PlayCircleOutlined /> });
    }
    if (record.status === WorkOrderStatus.IN_PROGRESS) {
      actions.push({ key: 'progress', label: '上报进度', icon: <StepForwardOutlined /> });
      actions.push({ key: 'complete', label: '完成维修', icon: <CheckCircleOutlined /> });
    }
    if (record.status === WorkOrderStatus.COMPLETED) {
      actions.push({ key: 'accept', label: '验收通过', icon: <CheckCircleOutlined /> });
      actions.push({ key: 'reject', label: '验收驳回', icon: <CloseCircleOutlined />, danger: true });
    }
    return actions;
  };

  const columns = [
    {
      title: '工单号',
      dataIndex: 'orderCode',
      key: 'orderCode',
      width: 160,
      render: (code: string) => <Text copyable>{code}</Text>,
    },
    {
      title: '关联病害',
      key: 'defect',
      width: 200,
      render: (_: any, record: WorkOrder) => (
        <div>
          <div>{record.defect.defectCode}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.defect.road.roadName} - {record.defect.locationDetail}
          </Text>
        </div>
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (level: string) => (
        <Tag color={RISK_LEVEL_COLORS[level as keyof typeof RISK_LEVEL_COLORS]}>
          {RISK_LEVEL_LABELS[level as keyof typeof RISK_LEVEL_LABELS]}
        </Tag>
      ),
    },
    {
      title: '封路影响',
      dataIndex: 'roadClosureImpact',
      key: 'roadClosureImpact',
      width: 100,
      render: (impact: string) => (
        <Tag color={CLOSURE_IMPACT_COLORS[impact as keyof typeof CLOSURE_IMPACT_COLORS]}>
          {CLOSURE_IMPACT_LABELS[impact as keyof typeof CLOSURE_IMPACT_COLORS]}
        </Tag>
      ),
    },
    {
      title: '养护队',
      key: 'assignedTo',
      width: 100,
      render: (_: any, record: WorkOrder) => record.assignedTo?.name || '-',
    },
    {
      title: '进度',
      key: 'progress',
      width: 120,
      render: (_: any, record: WorkOrder) => {
        const progress = record.progress?.[0]?.progress || (
          record.status === WorkOrderStatus.COMPLETED || record.status === WorkOrderStatus.ACCEPTED ? 100 : 0
        );
        return <Progress percent={progress} size="small" showInfo={progress > 0} />;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={WORK_ORDER_STATUS_COLORS[status as keyof typeof WORK_ORDER_STATUS_COLORS]}>
          {WORK_ORDER_STATUS_LABELS[status as keyof typeof WORK_ORDER_STATUS_LABELS]}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 220,
      fixed: 'right',
      render: (_: any, record: WorkOrder) => {
        const actions = getAvailableActions(record);
        return (
          <Space size="small" wrap>
            <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleView(record.id)}>
              查看
            </Button>
            {actions.map((action) => {
              if (action.key === 'assign') {
                return (
                  <Select
                    key={action.key}
                    placeholder="分配给..."
                    style={{ width: 120 }}
                    size="small"
                    options={maintenanceUsers}
                    onSelect={(value) => handleAction(record.id, 'assign', { assignedToId: value })}
                  />
                );
              }
              return (
                <Button
                  key={action.key}
                  type="link"
                  size="small"
                  icon={action.icon}
                  danger={action.danger}
                  onClick={() => {
                    if (action.key === 'progress') {
                      setSelectedOrder(record);
                      progressForm.resetFields();
                      setProgressModalVisible(true);
                    } else if (action.key === 'complete') {
                      Modal.confirm({
                        title: '确认完成维修？',
                        content: '提交后将进入验收环节',
                        onOk: () => handleAction(record.id, 'complete'),
                      });
                    } else if (action.key === 'accept') {
                      Modal.confirm({
                        title: '确认验收通过？',
                        content: (
                          <Form layout="vertical">
                            <Form.Item name="remark" label="验收意见">
                              <TextArea rows={2} placeholder="请输入验收意见（可选）" id={`accept-remark-${record.id}`} />
                            </Form.Item>
                          </Form>
                        ),
                        onOk: async () => {
                          const remark = (document.getElementById(`accept-remark-${record.id}`) as HTMLTextAreaElement)?.value || '';
                          await handleAction(record.id, 'accept', { result: 'PASS', remark }, record.defectId);
                        },
                      });
                    } else if (action.key === 'reject') {
                      Modal.confirm({
                        title: '确认验收驳回？',
                        content: (
                          <Form layout="vertical">
                            <Form.Item name="remark" label="驳回原因" rules={[{ required: true, message: '请输入驳回原因' }]}>
                              <TextArea rows={2} placeholder="请输入驳回原因" id={`reject-remark-${record.id}`} />
                            </Form.Item>
                          </Form>
                        ),
                        onOk: async () => {
                          const remark = (document.getElementById(`reject-remark-${record.id}`) as HTMLTextAreaElement)?.value || '';
                          if (!remark) {
                            message.error('请输入驳回原因');
                            return Promise.reject();
                          }
                          await handleAction(record.id, 'reject', { result: 'REJECT', remark }, record.defectId);
                        },
                      });
                    } else {
                      handleAction(record.id, action.key);
                    }
                  }}
                >
                  {action.label}
                </Button>
              );
            })}
          </Space>
        );
      },
    },
  ];

  return (
    <AppLayout>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 0 }}>工单管理</Title>
        <Text type="secondary">创建、分配和追踪维修工单</Text>
      </div>

      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Space wrap>
            <Input
              placeholder="搜索工单号"
              prefix={<SearchOutlined />}
              style={{ width: 200 }}
              allowClear
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              onPressEnter={() => setPage(1)}
            />
            <Select
              placeholder="工单状态"
              style={{ width: 140 }}
              allowClear
              options={WORK_ORDER_STATUS_OPTIONS}
              onChange={(value) => {
                setFilters({ ...filters, status: value || '' });
                setPage(1);
              }}
            />
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              创建工单
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={workOrders}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1400 }}
          locale={{
            emptyText: loading ? <Spin tip="加载中..." /> : <Empty description="暂无工单数据" />,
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
        title="创建工单"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={560}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="defectId" label="关联病害" rules={[{ required: true, message: '请选择病害' }]}>
            <Select placeholder="请选择病害" showSearch optionFilterProp="children">
              {pendingDefects.map((defect) => (
                <Option key={defect.id} value={defect.id}>
                  {defect.defectCode} - {defect.road.roadName} ({defect.locationDetail})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="assignedToId" label="分配养护队（可选）">
            <Select placeholder="请选择养护队">
              {maintenanceUsers.map((user) => (
                <Option key={user.value} value={user.value}>{user.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="priority" label="优先级" rules={[{ required: true, message: '请选择优先级' }]}>
            <Select placeholder="请选择优先级">
              {Object.entries(RISK_LEVEL_LABELS).map(([value, label]) => (
                <Option key={value} value={value}>
                  <Tag color={RISK_LEVEL_COLORS[value as keyof typeof RISK_LEVEL_COLORS]}>{label}</Tag>
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="roadClosureImpact" label="封路影响">
            <Select placeholder="请选择">
              {CLOSURE_IMPACT_OPTIONS.map((opt) => (
                <Option key={opt.value} value={opt.value}>
                  <Tag color={CLOSURE_IMPACT_COLORS[opt.value as keyof typeof CLOSURE_IMPACT_COLORS]}>{opt.label}</Tag>
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="description" label="维修描述" rules={[{ required: true, message: '请输入维修描述' }]}>
            <TextArea rows={3} placeholder="请描述维修内容" />
          </Form.Item>
          <Form.Item name="estimatedManHours" label="预估工时(小时)">
            <InputNumber min={1} style={{ width: '100%' }} placeholder="可选" />
          </Form.Item>
          <Form.Item name="materials" label="所需材料">
            <TextArea rows={2} placeholder="可选，如：沥青100kg、水泥50kg" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="上报维修进度"
        open={progressModalVisible}
        onCancel={() => setProgressModalVisible(false)}
        onOk={() => progressForm.submit()}
        width={480}
        destroyOnClose
      >
        <Form form={progressForm} layout="vertical" onFinish={handleProgressSubmit}>
          <Form.Item name="progress" label="完成进度(%)" rules={[{ required: true, message: '请输入进度' }]}>
            <InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="0-100" />
          </Form.Item>
          <Form.Item name="description" label="进度说明">
            <TextArea rows={3} placeholder="请描述当前进度情况" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="工单详情"
        width={640}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        destroyOnClose
      >
        {viewingItem && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="工单号" span={1}>{viewingItem.orderCode}</Descriptions.Item>
              <Descriptions.Item label="状态" span={1}>
                <Tag color={WORK_ORDER_STATUS_COLORS[viewingItem.status as keyof typeof WORK_ORDER_STATUS_COLORS]}>
                  {WORK_ORDER_STATUS_LABELS[viewingItem.status as keyof typeof WORK_ORDER_STATUS_LABELS]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="关联病害" span={2}>
                {viewingItem.defect?.defectCode} - {viewingItem.defect?.road?.roadName}
              </Descriptions.Item>
              <Descriptions.Item label="优先级" span={1}>
                <Tag color={RISK_LEVEL_COLORS[viewingItem.priority as keyof typeof RISK_LEVEL_COLORS]}>
                  {RISK_LEVEL_LABELS[viewingItem.priority as keyof typeof RISK_LEVEL_LABELS]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="封路影响" span={1}>
                <Tag color={CLOSURE_IMPACT_COLORS[viewingItem.roadClosureImpact as keyof typeof CLOSURE_IMPACT_COLORS]}>
                  {CLOSURE_IMPACT_LABELS[viewingItem.roadClosureImpact as keyof typeof CLOSURE_IMPACT_COLORS]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="养护队" span={1}>
                {viewingItem.assignedTo?.name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="创建人" span={1}>
                {viewingItem.createdBy?.name}
              </Descriptions.Item>
              {viewingItem.assignedAt && (
                <Descriptions.Item label="分配时间" span={1}>
                  {dayjs(viewingItem.assignedAt).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {viewingItem.startedAt && (
                <Descriptions.Item label="开始时间" span={1}>
                  {dayjs(viewingItem.startedAt).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {viewingItem.completedAt && (
                <Descriptions.Item label="完成时间" span={1}>
                  {dayjs(viewingItem.completedAt).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {viewingItem.estimatedManHours && (
                <Descriptions.Item label="预估工时" span={1}>
                  {viewingItem.estimatedManHours} 小时
                </Descriptions.Item>
              )}
              <Descriptions.Item label="维修描述" span={2}>{viewingItem.description}</Descriptions.Item>
              {viewingItem.materials && (
                <Descriptions.Item label="所需材料" span={2}>{viewingItem.materials}</Descriptions.Item>
              )}
            </Descriptions>

            {viewingItem.progress && viewingItem.progress.length > 0 && (
              <>
                <Divider>维修进度</Divider>
                <Timeline className="timeline-container">
                  {viewingItem.progress.slice().reverse().map((item) => (
                    <Timeline.Item key={item.id}>
                      <div>
                        <Text strong>进度: {item.progress}%</Text>
                      </div>
                      {item.description && (
                        <div style={{ fontSize: 12, color: '#666' }}>{item.description}</div>
                      )}
                      <div style={{ fontSize: 12, color: '#999' }}>
                        {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                      </div>
                    </Timeline.Item>
                  ))}
                </Timeline>
              </>
            )}

            {viewingItem.acceptance && (
              <>
                <Divider>验收记录</Divider>
                <Descriptions bordered column={2} size="small">
                  <Descriptions.Item label="验收人" span={1}>{viewingItem.acceptance.inspector?.name}</Descriptions.Item>
                  <Descriptions.Item label="结果" span={1}>
                    <Tag color={viewingItem.acceptance.result === 'PASS' ? 'success' : 'error'}>
                      {viewingItem.acceptance.result === 'PASS' ? '通过' : '驳回'}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="验收时间" span={2}>
                    {dayjs(viewingItem.acceptance.acceptedAt).format('YYYY-MM-DD HH:mm:ss')}
                  </Descriptions.Item>
                  {viewingItem.acceptance.remark && (
                    <Descriptions.Item label="验收意见" span={2}>{viewingItem.acceptance.remark}</Descriptions.Item>
                  )}
                </Descriptions>
              </>
            )}
          </>
        )}
      </Drawer>
    </AppLayout>
  );
}
