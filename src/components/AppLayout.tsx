'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Layout, Menu, Dropdown, Avatar, Button, message, Space, Typography } from 'antd';
import {
  DashboardOutlined,
  UnorderedListOutlined,
  AuditOutlined,
  WarningOutlined,
  ToolOutlined,
  SettingOutlined,
  LogoutOutlined,
  UserOutlined,
  DownOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { ROLE_LABELS, ROLE_COLORS } from '@/constants';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

interface User {
  id: string;
  username: string;
  name: string;
  role: string;
  phone?: string;
}

const menuItems: Array<{
  key: string;
  icon: React.ReactNode;
  label: string;
  path: string;
}> = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '仪表盘', path: '/dashboard' },
  { key: '/roads', icon: <UnorderedListOutlined />, label: '道路台账', path: '/roads' },
  { key: '/inspections', icon: <AuditOutlined />, label: '巡检计划', path: '/inspections' },
  { key: '/defects', icon: <WarningOutlined />, label: '病害管理', path: '/defects' },
  { key: '/work-orders', icon: <ToolOutlined />, label: '工单管理', path: '/work-orders' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        router.push('/login');
      }
    } catch (error) {
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      message.success('已退出登录');
      router.push('/login');
      router.refresh();
    } catch (error) {
      message.error('退出登录失败');
    }
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: (
        <div>
          <div>{user?.name}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {user?.role && ROLE_LABELS[user.role as keyof typeof ROLE_LABELS]}
          </Text>
        </div>
      ),
      disabled: true,
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  if (loading) {
    return null;
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={220}
      >
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', padding: '0 16px' }}>
          <Typography.Title level={4} style={{ color: 'white', margin: 0, fontSize: collapsed ? 14 : 18 }}>
            {collapsed ? '巡检系统' : '市政道路巡检系统'}
          </Typography.Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[pathname]}
          items={menuItems}
          onClick={({ key }) => router.push(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', boxShadow: '0 1px 4px rgba(0,21,41,0.08)' }}>
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Button type="text" style={{ height: '100%' }}>
              <Space>
                <Avatar icon={<UserOutlined />} />
                <span>{user?.name}</span>
                <DownOutlined />
              </Space>
            </Button>
          </Dropdown>
        </Header>
        <Content style={{ margin: '24px' }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
