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
  Popconfirm,
  Spin,
  Empty,
  Drawer,
  Descriptions,
  Divider,
  Typography,
  Row,
  Col,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import AppLayout from '@/components/AppLayout';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;

interface Road {
  id: string;
  roadCode: string;
  roadName: string;
  roadType: string;
  startPoint: string;
  endPoint: string;
  length: number;
  width: number | null;
  lanes: number | null;
  district: string;
  lastMaintenance: string | null;
  notes: string | null;
  createdAt: string;
  _count?: {
    inspections: number;
    defects: number;
  };
  inspections?: Array<{
    planName: string;
    status: string;
    planDate: string;
    inspector: { name: string };
  }>;
  defects?: Array<{
    defectCode: string;
    defectType: string;
    status: string;
    riskLevel: string;
    locationDetail: string;
    reporter: { name: string };
  }>;
}

interface FilterOptions {
  districts: string[];
  roadTypes: string[];
}

export default function RoadsPage() {
  const [roads, setRoads] = useState<Road[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [filters, setFilters] = useState({ keyword: '', district: '', roadType: '' });
  const [options, setOptions] = useState<FilterOptions>({ districts: [], roadTypes: [] });
  const [modalVisible, setModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingRoad, setEditingRoad] = useState<Road | null>(null);
  const [viewingRoad, setViewingRoad] = useState<Road | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchOptions();
    fetchRoads();
  }, [page, filters]);

  const fetchOptions = async () => {
    try {
      const response = await fetch('/api/roads/districts');
      if (response.ok) {
        const data = await response.json();
        setOptions(data);
      }
    } catch (error) {
      console.error('Fetch options error:', error);
    }
  };

  const fetchRoads = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        ...(filters.keyword && { keyword: filters.keyword }),
        ...(filters.district && { district: filters.district }),
        ...(filters.roadType && { roadType: filters.roadType }),
      });
      const response = await fetch(`/api/roads?${params}`);
      if (response.ok) {
        const data = await response.json();
        setRoads(data.list);
        setTotal(data.total);
      } else {
        message.error('获取道路列表失败');
      }
    } catch (error) {
      message.error('网络错误');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (id: string) => {
    try {
      const response = await fetch(`/api/roads/${id}`);
      if (response.ok) {
        const data = await response.json();
        setViewingRoad(data);
        setDrawerVisible(true);
      } else {
        message.error('获取道路详情失败');
      }
    } catch (error) {
      message.error('网络错误');
    }
  };

  const handleAdd = () => {
    setEditingRoad(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (road: Road) => {
    setEditingRoad(road);
    form.setFieldsValue({
      roadName: road.roadName,
      roadType: road.roadType,
      startPoint: road.startPoint,
      endPoint: road.endPoint,
      length: road.length,
      width: road.width,
      lanes: road.lanes,
      district: road.district,
      notes: road.notes,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/roads/${id}`, { method: 'DELETE' });
      if (response.ok) {
        message.success('删除成功');
        fetchRoads();
      } else {
        const data = await response.json();
        message.error(data.error || '删除失败');
      }
    } catch (error) {
      message.error('网络错误');
    }
  };

  const handleSubmit = async (values: any) => {
    setSubmitting(true);
    try {
      const method = editingRoad ? 'PUT' : 'POST';
      const url = editingRoad ? `/api/roads/${editingRoad.id}` : '/api/roads';
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (response.ok) {
        message.success(editingRoad ? '更新成功' : '创建成功');
        setModalVisible(false);
        fetchRoads();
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

  const columns = [
    {
      title: '道路编号',
      dataIndex: 'roadCode',
      key: 'roadCode',
      width: 160,
      render: (code: string) => <Text copyable>{code}</Text>,
    },
    {
      title: '道路名称',
      dataIndex: 'roadName',
      key: 'roadName',
      width: 140,
    },
    {
      title: '道路类型',
      dataIndex: 'roadType',
      key: 'roadType',
      width: 100,
      render: (type: string) => <Tag color="blue">{type}</Tag>,
    },
    {
      title: '行政区域',
      dataIndex: 'district',
      key: 'district',
      width: 100,
    },
    {
      title: '起止点',
      key: 'route',
      width: 200,
      render: (_: any, record: Road) => (
        <Text type="secondary">
          {record.startPoint} → {record.endPoint}
        </Text>
      ),
    },
    {
      title: '长度(km)',
      dataIndex: 'length',
      key: 'length',
      width: 80,
    },
    {
      title: '关联数据',
      key: 'count',
      width: 120,
      render: (_: any, record: Road) => (
        <Space>
          <Tag color="purple">巡检: {record._count?.inspections || 0}</Tag>
          <Tag color="orange">病害: {record._count?.defects || 0}</Tag>
        </Space>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      fixed: 'right',
      render: (_: any, record: Road) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleView(record.id)}>
            查看
          </Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确定要删除这条道路吗？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <AppLayout>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 0 }}>道路台账</Title>
        <Text type="secondary">管理和维护城市道路基础信息</Text>
      </div>

      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Space wrap>
            <Input
              placeholder="搜索道路编号或名称"
              prefix={<SearchOutlined />}
              style={{ width: 220 }}
              allowClear
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              onPressEnter={() => setPage(1)}
            />
            <Select
              placeholder="行政区域"
              style={{ width: 140 }}
              allowClear
              options={options.districts.map((d) => ({ label: d, value: d }))}
              onChange={(value) => {
                setFilters({ ...filters, district: value || '' });
                setPage(1);
              }}
            />
            <Select
              placeholder="道路类型"
              style={{ width: 140 }}
              allowClear
              options={options.roadTypes.map((t) => ({ label: t, value: t }))}
              onChange={(value) => {
                setFilters({ ...filters, roadType: value || '' });
                setPage(1);
              }}
            />
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchRoads}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              新增道路
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={roads}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          locale={{
            emptyText: loading ? <Spin tip="加载中..." /> : <Empty description="暂无道路数据" />,
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showQuickJumper: true,
            showSizeChanger: false,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (p) => setPage(p),
          }}
        />
      </Card>

      <Modal
        title={editingRoad ? '编辑道路' : '新增道路'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={600}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="roadName" label="道路名称" rules={[{ required: true, message: '请输入道路名称' }]}>
                <Input placeholder="请输入道路名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="roadType" label="道路类型" rules={[{ required: true, message: '请选择道路类型' }]}>
                <Select placeholder="请选择道路类型">
                  {options.roadTypes.map((t) => (
                    <Option key={t} value={t}>{t}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="district" label="行政区域" rules={[{ required: true, message: '请输入行政区域' }]}>
                <Input placeholder="如：市中心区" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="length" label="道路长度(km)" rules={[{ required: true, message: '请输入道路长度' }]}>
                <InputNumber min={0} step={0.1} style={{ width: '100%' }} placeholder="请输入道路长度" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="startPoint" label="起点" rules={[{ required: true, message: '请输入起点' }]}>
                <Input placeholder="请输入起点" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="endPoint" label="终点" rules={[{ required: true, message: '请输入终点' }]}>
                <Input placeholder="请输入终点" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="width" label="道路宽度(m)">
                <InputNumber min={0} step={0.5} style={{ width: '100%' }} placeholder="可选" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="lanes" label="车道数">
                <InputNumber min={1} style={{ width: '100%' }} placeholder="可选" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="notes" label="备注">
                <Input.TextArea rows={3} placeholder="可选" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Drawer
        title="道路详情"
        width={640}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        destroyOnClose
      >
        {viewingRoad && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="道路编号" span={1}>{viewingRoad.roadCode}</Descriptions.Item>
              <Descriptions.Item label="道路名称" span={1}>{viewingRoad.roadName}</Descriptions.Item>
              <Descriptions.Item label="道路类型" span={1}>{viewingRoad.roadType}</Descriptions.Item>
              <Descriptions.Item label="行政区域" span={1}>{viewingRoad.district}</Descriptions.Item>
              <Descriptions.Item label="起点" span={1}>{viewingRoad.startPoint}</Descriptions.Item>
              <Descriptions.Item label="终点" span={1}>{viewingRoad.endPoint}</Descriptions.Item>
              <Descriptions.Item label="长度" span={1}>{viewingRoad.length} km</Descriptions.Item>
              <Descriptions.Item label="宽度" span={1}>{viewingRoad.width ? `${viewingRoad.width} m` : '-'}</Descriptions.Item>
              <Descriptions.Item label="车道数" span={1}>{viewingRoad.lanes || '-'}</Descriptions.Item>
              <Descriptions.Item label="创建时间" span={1}>{dayjs(viewingRoad.createdAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
              <Descriptions.Item label="上次维护" span={2}>
                {viewingRoad.lastMaintenance ? dayjs(viewingRoad.lastMaintenance).format('YYYY-MM-DD') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{viewingRoad.notes || '-'}</Descriptions.Item>
            </Descriptions>

            {viewingRoad.inspections && viewingRoad.inspections.length > 0 && (
              <>
                <Divider>关联巡检</Divider>
                <Table
                  columns={[
                    { title: '巡检名称', dataIndex: 'planName', key: 'planName' },
                    { title: '巡检员', dataIndex: ['inspector', 'name'], key: 'inspector' },
                    { title: '计划日期', dataIndex: 'planDate', key: 'planDate', render: (d: string) => dayjs(d).format('YYYY-MM-DD') },
                  ]}
                  dataSource={viewingRoad.inspections}
                  rowKey={(r: any, idx: number) => idx}
                  pagination={false}
                  size="small"
                />
              </>
            )}

            {viewingRoad.defects && viewingRoad.defects.length > 0 && (
              <>
                <Divider>关联病害</Divider>
                <Table
                  columns={[
                    { title: '病害编号', dataIndex: 'defectCode', key: 'defectCode' },
                    { title: '位置', dataIndex: 'locationDetail', key: 'locationDetail' },
                    { title: '上报人', dataIndex: ['reporter', 'name'], key: 'reporter' },
                  ]}
                  dataSource={viewingRoad.defects}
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
