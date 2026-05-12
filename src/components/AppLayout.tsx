"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Layout,
  Menu,
  Dropdown,
  Avatar,
  Typography,
  Space,
} from "antd";
import {
  HomeOutlined,
  FileTextOutlined,
  CalendarOutlined,
  SettingOutlined,
  LogoutOutlined,
  HeartOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { ROLE_LABELS } from "@/types";

const { Sider, Content, Header } = Layout;
const { Title, Text } = Typography;

const navItems = [
  {
    key: "/",
    label: "工作台",
    icon: <HomeOutlined />,
    roles: ["GENERAL_PRACTITIONER", "SPECIALIST_NURSE", "ADMIN"],
  },
  {
    key: "/referrals",
    label: "转诊管理",
    icon: <FileTextOutlined />,
    roles: ["GENERAL_PRACTITIONER", "SPECIALIST_NURSE", "ADMIN"],
  },
  {
    key: "/schedules",
    label: "排班管理",
    icon: <CalendarOutlined />,
    roles: ["SPECIALIST_NURSE", "ADMIN"],
  },
  {
    key: "/settings",
    label: "系统设置",
    icon: <SettingOutlined />,
    roles: ["ADMIN"],
  },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();

  const userRole = (session?.user as any)?.role;

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(userRole)
  );

  const userMenuItems = [
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "退出登录",
      onClick: () => signOut(),
      danger: true,
    },
  ];

  const getSelectedKeys = () => {
    if (pathname === "/") return ["/"];
    const matched = filteredNavItems.find(
      (item) => item.key !== "/" && pathname?.startsWith(item.key)
    );
    return matched ? [matched.key] : [];
  };

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        theme="light"
        width={240}
        style={{ borderRight: "1px solid #f0f0f0" }}
      >
        <div
          style={{
            padding: 24,
            borderBottom: "1px solid #f0f0f0",
          }}
        >
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                background: "#1890ff",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HeartOutlined style={{ fontSize: 22, color: "#fff" }} />
            </div>
            <div>
              <Title
                level={5}
                style={{ margin: 0, fontWeight: 600 }}
              >
                转诊管理系统
              </Title>
              <Text type="secondary" style={{ fontSize: 11 }}>
                基层门诊分诊平台
              </Text>
            </div>
          </Link>
        </div>

        <Menu
          mode="inline"
          selectedKeys={getSelectedKeys()}
          style={{ border: "none" }}
          items={filteredNavItems.map((item) => ({
            ...item,
            icon: item.icon,
            label: (
              <Link href={item.key} style={{ display: "block" }}>
                {item.label}
              </Link>
            ),
          }))}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: "#fff",
            borderBottom: "1px solid #f0f0f0",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            padding: "0 24px",
          }}
        >
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Space
              style={{ cursor: "pointer", padding: "4px 8px", borderRadius: 4 }}
            >
              <Avatar icon={<UserOutlined />} size="small" />
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: "#262626" }}>
                  {session?.user?.name}
                </div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {userRole && ROLE_LABELS[userRole as keyof typeof ROLE_LABELS]}
                </Text>
              </div>
            </Space>
          </Dropdown>
        </Header>

        <Content
          style={{
            padding: 24,
            background: "#f5f5f5",
            overflow: "auto",
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
