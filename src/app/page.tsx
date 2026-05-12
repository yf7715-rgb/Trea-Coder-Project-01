import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppLayout } from "@/components/AppLayout";
import {
  Row,
  Col,
  Card,
  Statistic,
  List,
  Tag,
  Typography,
  Space,
} from "antd";
import {
  FileTextOutlined,
  RiseOutlined,
  WarningOutlined,
  CalendarOutlined,
  PlusOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import {
  REFERRAL_STATUS_LABELS,
  URGENCY_LEVEL_LABELS,
  REFERRAL_STATUS_TAG_COLORS,
  URGENCY_LEVEL_TAG_COLORS,
} from "@/types";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";

const { Title, Text } = Typography;

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const userRole = (session.user as any).role;
  const userId = (session.user as any).id;
  const userSpecialty = (session.user as any).specialty;

  let where: any = {};

  if (userRole === "GENERAL_PRACTITIONER") {
    where.createdBy = userId;
  } else if (userRole === "SPECIALIST_NURSE") {
    where.targetDepartment = {
      specialty: userSpecialty,
    };
  }

  const totalReferrals = await prisma.referral.count({ where });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayReferrals = await prisma.referral.count({
    where: {
      ...where,
      createdAt: {
        gte: today,
        lt: tomorrow,
      },
    },
  });

  const pendingCount = await prisma.referral.count({
    where: {
      ...where,
      status: {
        in: ["SUBMITTED", "PENDING_REVIEW", "NEEDS_MORE_INFO"],
      },
    },
  });

  const todaySchedules = await prisma.schedule.count({
    where: {
      date: {
        gte: today,
        lt: tomorrow,
      },
      isActive: true,
    },
  });

  const recentReferrals = await prisma.referral.findMany({
    where,
    include: {
      patient: true,
      targetDepartment: true,
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <AppLayout>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4 }}>
          工作台
        </Title>
        <Text type="secondary">欢迎回来，{session.user?.name}</Text>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 8 }}>
            <Statistic
              title="总转诊数"
              value={totalReferrals}
              prefix={<FileTextOutlined style={{ color: "#1890ff" }} />}
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 8 }}>
            <Statistic
              title="今日新增"
              value={todayReferrals}
              prefix={<RiseOutlined style={{ color: "#52c41a" }} />}
              valueStyle={{ color: "#52c41a" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 8 }}>
            <Statistic
              title="待处理"
              value={pendingCount}
              prefix={<WarningOutlined style={{ color: "#fa8c16" }} />}
              valueStyle={{ color: "#fa8c16" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 8 }}>
            <Statistic
              title="今日排班"
              value={todaySchedules}
              prefix={<CalendarOutlined style={{ color: "#722ed1" }} />}
              valueStyle={{ color: "#722ed1" }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title="最近转诊"
            bordered={false}
            style={{ borderRadius: 8 }}
            extra={
              <Link href="/referrals">
                <Space>
                  <UnorderedListOutlined />
                  查看全部
                </Space>
              </Link>
            }
          >
            <List
              itemLayout="horizontal"
              dataSource={recentReferrals}
              locale={{ emptyText: "暂无转诊记录" }}
              renderItem={(item: any) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <Link href={`/referrals/${item.id}`}>
                        <Space>
                          <Text strong>{item.patient.name}</Text>
                          <Tag
                            color={
                              URGENCY_LEVEL_TAG_COLORS[
                                item.urgencyLevel as keyof typeof URGENCY_LEVEL_TAG_COLORS
                              ]
                            }
                          >
                            {
                              URGENCY_LEVEL_LABELS[
                                item.urgencyLevel as keyof typeof URGENCY_LEVEL_LABELS
                              ]
                            }
                          </Tag>
                          <Tag
                            color={
                              REFERRAL_STATUS_TAG_COLORS[
                                item.status as keyof typeof REFERRAL_STATUS_TAG_COLORS
                              ]
                            }
                          >
                            {
                              REFERRAL_STATUS_LABELS[
                                item.status as keyof typeof REFERRAL_STATUS_LABELS
                              ]
                            }
                          </Tag>
                        </Space>
                      </Link>
                    }
                    description={
                      <Space direction="vertical" size={2}>
                        <Text type="secondary">{item.chiefComplaint}</Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {item.targetDepartment?.name} ·{" "}
                          {formatDateTime(item.createdAt)}
                        </Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title="快捷操作"
            bordered={false}
            style={{ borderRadius: 8 }}
          >
            <Space direction="vertical" style={{ width: "100%" }} size={8}>
              {(userRole === "GENERAL_PRACTITIONER" || userRole === "ADMIN") && (
                <Link href="/referrals/new" style={{ display: "block" }}>
                  <Card
                    size="small"
                    style={{
                      background: "#e6f4ff",
                      border: "none",
                      borderRadius: 8,
                      cursor: "pointer",
                    }}
                    hoverable
                  >
                    <Space>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          background: "#1890ff",
                          borderRadius: 8,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <PlusOutlined style={{ color: "#fff", fontSize: 16 }} />
                      </div>
                      <div>
                        <Text strong>新建转诊</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          提交新的转诊申请
                        </Text>
                      </div>
                    </Space>
                  </Card>
                </Link>
              )}

              <Link href="/referrals" style={{ display: "block" }}>
                <Card
                  size="small"
                  style={{
                    background: "#f5f5f5",
                    border: "none",
                    borderRadius: 8,
                    cursor: "pointer",
                  }}
                  hoverable
                >
                  <Space>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        background: "#8c8c8c",
                        borderRadius: 8,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <UnorderedListOutlined
                        style={{ color: "#fff", fontSize: 16 }}
                      />
                    </div>
                    <div>
                      <Text strong>转诊列表</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        查看所有转诊记录
                      </Text>
                    </div>
                  </Space>
                </Card>
              </Link>

              {(userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") && (
                <Link href="/schedules" style={{ display: "block" }}>
                  <Card
                    size="small"
                    style={{
                      background: "#f5f5f5",
                      border: "none",
                      borderRadius: 8,
                      cursor: "pointer",
                    }}
                    hoverable
                  >
                    <Space>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          background: "#722ed1",
                          borderRadius: 8,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <CalendarOutlined
                          style={{ color: "#fff", fontSize: 16 }}
                        />
                      </div>
                      <div>
                        <Text strong>排班管理</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          查看和管理排班
                        </Text>
                      </div>
                    </Space>
                  </Card>
                </Link>
              )}
            </Space>
          </Card>
        </Col>
      </Row>
    </AppLayout>
  );
}
