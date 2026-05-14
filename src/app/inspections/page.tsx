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
  DatePicker,
  message,
  Popconfirm,
  Spin,
  Empty,
  Drawer,
  Descriptions,
  Divider,
  Typography,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  StopOutlined,
  EyeOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import AppLayout from '@/components/AppLayout';
import dayjs from 'dayjs';
import { INSPECTION_STATUS_LABELS, INSPECTION_STATUS_COLORS, INSPECTION_STATUS_OPTIONS } from '@/constants';
import { InspectionStatus } from '@/types';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

interface Inspection {
  id: string;
  planName: string;
  roadId: string;
  road: { roadCode: string; roadName: string };
  inspectorId: string;
  inspector: { id: string; name: string };
  planDate: string;
  actualStart: string | null;
  actualEnd: string | null;
  status: string;
  weather: string | null;
  notes: string | null;
  createdAt: string;
  _count?: { defects: number };
  defects?: Array<{
    defectCode: string;
    defectType: string;
    riskLevel: string;
    status: string;
    reporter: { name: string };
  }>;
}

interface UserOption {
  value: string;
  label: string;
  phone?: string;
}

interface RoadOption {
  id: string;
  roadCode: string;
  roadName: string;
}

export default function InspectionsPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [filters, setFilters] = useState({ status: '', mine: false });
  const [inspectors, setInspectors] = useState<UserOption[]>([]);
  const [roads, setRoads] = useState<RoadOption[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [viewingItem, setViewingItem] = useState<Inspection | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchOptions();
    fetchData();
  }, [page, filters]);

  const fetchOptions = async () => {
    try {
      const [usersRes, roadsRes] = await Promise.all([
        fetch('/api/users/options'),
        fetch('/api/roads?pageSize=100'),
      ]);
      if (usersRes.ok) {
        const data = await usersRes.json();
        setInspectors(data.inspectors);
      }
      if (roadsRes.ok) {
        const data = await roadsRes.json();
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
        ...(filters.status && { status: filters.status }),
        ...(filters.mine && { mine: 'true' }),
      });
      const response = await fetch(`/api/inspections?${params}`);
      if (response.ok) {
        const data = await response.json();
        setInspections(data.list);
        setTotal(data.total);
      } else {
        message.error('获取巡检计划列表失败');
      }
    } catch (error) {
      message.error('网络错误');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (id: string) => {
    try {
      const response = await fetch(`/api/inspections/${id}`);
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
      const payload = {
        ...values,
        planDate: values.planDate?.toISOString(),
      };
      const response = await fetch('/api/inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        message.success('创建成功');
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

  const handleAction = async (id: string, action: string, extraData?: any) => {
    try {
      const response = await fetch(`/api/inspections/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extraData }),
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

  const showCompleteModal = (record: Inspection) => {
    Modal.confirm({
      title: '完成巡检',
      content: (
        <Form layout="vertical" id="complete-form">
          <Form.Item name="weather" label="天气情况">
            <Select placeholder="请选择天气">
              <Option value="晴天">晴天</Option>
              <Option value="多云">多云</Option>
              <Option value="阴天">阴天</Option>
              <Option value="小雨">小雨</Option>
              <Option value="中雨">中雨</Option>
            </Select>
          </Form.Item>
          <Form.Item name="notes" label="巡检备注">
            <TextArea rows={3} placeholder="请输入巡检备注" />
          </Form.Item>
        </Form>
      ),
      okText: '确认完成',
      cancelText: '取消',
      onOk: async () => {
        const weather = (document.querySelector('#complete-form .ant-select-selection-item') as HTMLElement)?.getAttribute('title') || '';
        const notes = (document.querySelector('#complete-form textarea') as HTMLTextAreaElement)?.value || '';
        await handleAction(record.id, 'complete', { weather, notes });
      },
    });
  };

  const columns = [
    {
      title: '巡检计划名称',
      dataIndex: 'planName',
      key: 'planName',
      width: 180,
    },
    {
      title: '道路',
      key: 'road',
      width: 180,
      render: (_: any, record: Inspection) => (
        <div>
          <div>{record.road.roadName}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>{record.road.roadCode}</Text>
        </div>
      ),
    },
    {
      title: '巡检员',
      dataIndex: ['inspector', 'name'],
      key: 'inspector',
      width: 100,
    },
    {
      title: '计划日期',
      dataIndex: 'planDate',
      key: 'planDate',
      width: 120,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
    },
    {
      title: '实际时间',
      key: 'actualTime',
      width: 200,
      render: (_: any, record: Inspection) => (
        <div>
          {record.actualStart ? (
            <>
              <div>开始: {dayjs(record.actualStart).format('MM-DD HH:mm')}</div>
              {record.actualEnd && (
                <div>结束: {dayjs(record.actualEnd).format('MM-DD HH:mm')}</div>
              )}
            </>
          ) : (
            <Text type="secondary">-</Text>
          )}
        </div>
      ),
    },
    {
      title: '发现病害',
      dataIndex: ['_count', 'defects'],
      key: 'defects',
      width: 80,
      render: (count: number) => <Tag color={count > 0 ? 'orange' : 'default'}>{count || 0}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={INSPECTION_STATUS_COLORS[status as keyof typeof INSPECTION_STATUS_COLORS]}>
          {INSPECTION_STATUS_LABELS[status as keyof typeof INSPECTION_STATUS_LABELS]}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      fixed: 'right',
      render: (_: any, record: Inspection) => (
        <Space size="small" wrap>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleView(record.id)}>
            查看
          </Button>
          {record.status === InspectionStatus.PENDING && (
            <Button
              type="link"
              size="small"
              icon={<PlayCircleOutlined />}
              onClick={() => handleAction(record.id, 'start')}
            >
              开始
            </Button>
          )}
          {record.status === InspectionStatus.IN_PROGRESS && (
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => showCompleteModal(record)}
            >
              完成
            </Button>
          )}
          {record.status !== InspectionStatus.COMPLETED && record.status !== InspectionStatus.CANCELLED && (
            <Popconfirm title="确定要取消吗？" onConfirm={() => handleAction(record.id, 'cancel')} okText="确定" cancelText="取消">
              <Button type="link" size="small" danger icon={<StopOutlined />}>
                取消
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <AppLayout>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 0 }}>巡检计划</Title>
        <Text type="secondary">管理道路巡检任务和执行状态</Text>
      </div>

      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Space wrap>
            <Select
              placeholder="巡检状态"
              style={{ width: 140 }}
              allowClear
              options={INSPECTION_STATUS_OPTIONS}
              onChange={(value) => {
                setFilters({ ...filters, status: value || '' });
                setPage(1);
              }}
            />
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              新增计划
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={inspections}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1300 }}
          locale={{
            emptyText: loading ? <Spin tip="加载中..." /> : <Empty description="暂无巡检计划" />,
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
        title="新增巡检计划"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={520}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="planName" label="计划名称" rules={[{ required: true, message: '请输入计划名称' }]}>
            <Input placeholder="如：人民大道周巡检" />
          </Form.Item>
          <Form.Item name="roadId" label="巡检道路" rules={[{ required: true, message: '请选择道路' }]}>
            <Select placeholder="请选择道路" showSearch optionFilterProp="children">
              {roads.map((road) => (
                <Option key={road.id} value={road.id}>
                  {road.roadName} ({road.roadCode})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="inspectorId" label="巡检员" rules={[{ required: true, message: '请选择巡检员' }]}>
            <Select placeholder="请选择巡检员">
              {inspectors.map((inspector) => (
                <Option key={inspector.value} value={inspector.value}>
                  {inspector.label}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="planDate" label="计划日期" rules={[{ required: true, message: '请选择计划日期' }]}>
            <DatePicker style={{ width: '100%' }} placeholder="请选择日期" />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <TextArea rows={3} placeholder="可选" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="巡检计划详情"
        width={640}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        destroyOnClose
      >
        {viewingItem && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="计划名称" span={2}>{viewingItem.planName}</Descriptions.Item>
              <Descriptions.Item label="道路" span={1}>
                {viewingItem.road?.roadName} ({viewingItem.road?.roadCode})
              </Descriptions.Item>
              <Descriptions.Item label="巡检员" span={1}>{viewingItem.inspector?.name}</Descriptions.Item>
              <Descriptions.Item label="计划日期" span={1}>
                {dayjs(viewingItem.planDate).format('YYYY-MM-DD')}
              </Descriptions.Item>
              <Descriptions.Item label="状态" span={1}>
                <Tag color={INSPECTION_STATUS_COLORS[viewingItem.status as keyof typeof INSPECTION_STATUS_COLORS]}>
                  {INSPECTION_STATUS_LABELS[viewingItem.status as keyof typeof INSPECTION_STATUS_LABELS]}
                </Tag>
              </Descriptions.Item>
              {viewingItem.actualStart && (
                <Descriptions.Item label="实际开始" span={1}>
                  {dayjs(viewingItem.actualStart).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {viewingItem.actualEnd && (
                <Descriptions.Item label="实际结束" span={1}>
                  {dayjs(viewingItem.actualEnd).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {viewingItem.weather && (
                <Descriptions.Item label="天气" span={1}>{viewingItem.weather}</Descriptions.Item>
              )}
              {viewingItem.notes && (
                <Descriptions.Item label="备注" span={2}>{viewingItem.notes}</Descriptions.Item>
              )}
            </Descriptions>

            {viewingItem.defects && viewingItem.defects.length > 0 && (
              <>
                <Divider>发现的病害</Divider>
                <Table
                  columns={[
                    { title: '病害编号', dataIndex: 'defectCode', key: 'defectCode' },
                    { title: '类型', dataIndex: 'defectType', key: 'defectType' },
                    { title: '风险等级', dataIndex: 'riskLevel', key: 'riskLevel' },
                    { title: '状态', dataIndex: 'status', key: 'status' },
                  ]}
                  dataSource={viewingItem.defects}
                  rowKey={(r: any, idx: number) => idx}
                  pagination={false}
                  size="small"
                />
              </>
            )}
          </>
        )}
      </Drawer>
    </AppLayout>
  );
}
