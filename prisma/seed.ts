import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

const hashPassword = (password: string) => {
  return crypto.createHash("sha256").update(password).digest("hex");
};

async function main() {
  console.log("开始创建种子数据...");

  const departments = await prisma.department.createMany({
    data: [
      { name: "心血管内科", specialty: "CARDIOLOGY", description: "心血管疾病专科" },
      { name: "神经内科", specialty: "NEUROLOGY", description: "神经系统疾病专科" },
      { name: "骨科", specialty: "ORTHOPEDICS", description: "骨骼肌肉系统专科" },
      { name: "儿科", specialty: "PEDIATRICS", description: "儿童健康专科" },
      { name: "妇科", specialty: "GYNECOLOGY", description: "女性生殖健康专科" },
      { name: "皮肤科", specialty: "DERMATOLOGY", description: "皮肤疾病专科" },
      { name: "眼科", specialty: "OPHTHALMOLOGY", description: "眼部疾病专科" },
      { name: "耳鼻喉科", specialty: "ENT", description: "耳鼻喉专科" },
      { name: "消化内科", specialty: "GASTROENTEROLOGY", description: "消化系统专科" },
      { name: "泌尿外科", specialty: "UROLOGY", description: "泌尿系统专科" },
    ],
  });

  const allDepartments = await prisma.department.findMany();
  const deptMap = new Map(allDepartments.map((d) => [d.specialty, d]));

  const users = await prisma.user.createMany({
    data: [
      {
        name: "张医生",
        email: "gp@hospital.com",
        password: hashPassword("123456"),
        role: "GENERAL_PRACTITIONER",
        phone: "13800138001",
        department: "全科门诊",
      },
      {
        name: "李护士",
        email: "nurse@hospital.com",
        password: hashPassword("123456"),
        role: "SPECIALIST_NURSE",
        specialty: "CARDIOLOGY",
        phone: "13800138002",
        department: "心血管内科",
      },
      {
        name: "王护士",
        email: "nurse2@hospital.com",
        password: hashPassword("123456"),
        role: "SPECIALIST_NURSE",
        specialty: "ORTHOPEDICS",
        phone: "13800138003",
        department: "骨科",
      },
      {
        name: "赵管理员",
        email: "admin@hospital.com",
        password: hashPassword("123456"),
        role: "ADMIN",
        phone: "13800138004",
        department: "医务科",
      },
    ],
  });

  const allUsers = await prisma.user.findMany();
  const userMap = new Map(allUsers.map((u) => [u.email, u]));

  const gpUser = userMap.get("gp@hospital.com")!;
  const nurseUser = userMap.get("nurse@hospital.com")!;
  const nurse2User = userMap.get("nurse2@hospital.com")!;

  const patients = await prisma.patient.createMany({
    data: [
      { name: "患者一", idCard: "110101199001011234", gender: "男", age: 34, phone: "13900139001", address: "北京市朝阳区" },
      { name: "患者二", idCard: "110101198505055678", gender: "女", age: 39, phone: "13900139002", address: "北京市海淀区" },
      { name: "患者三", idCard: "110101200012129012", gender: "男", age: 24, phone: "13900139003", address: "北京市西城区" },
      { name: "患者四", idCard: "110101197803033456", gender: "女", age: 46, phone: "13900139004", address: "北京市东城区" },
      { name: "患者五", idCard: "110101199508087890", gender: "男", age: 29, phone: "13900139005", address: "北京市丰台区" },
    ],
  });

  const allPatients = await prisma.patient.findMany();
  const patientMap = new Map(allPatients.map((p) => [p.idCard, p]));

  const cardiologyDept = deptMap.get("CARDIOLOGY")!;
  const orthopedicsDept = deptMap.get("ORTHOPEDICS")!;

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(dayAfter.getDate() + 2);

  const schedules = await prisma.schedule.createMany({
    data: [
      {
        departmentId: cardiologyDept.id,
        nurseId: nurseUser.id,
        date: today,
        startTime: "08:00",
        endTime: "12:00",
        maxPatients: 10,
        currentPatients: 2,
        isActive: true,
        notes: "上午门诊",
      },
      {
        departmentId: cardiologyDept.id,
        nurseId: nurseUser.id,
        date: today,
        startTime: "14:00",
        endTime: "17:00",
        maxPatients: 8,
        currentPatients: 0,
        isActive: true,
        notes: "下午门诊",
      },
      {
        departmentId: cardiologyDept.id,
        nurseId: nurseUser.id,
        date: tomorrow,
        startTime: "08:00",
        endTime: "12:00",
        maxPatients: 10,
        currentPatients: 0,
        isActive: true,
        notes: "上午门诊",
      },
      {
        departmentId: orthopedicsDept.id,
        nurseId: nurse2User.id,
        date: today,
        startTime: "09:00",
        endTime: "12:00",
        maxPatients: 8,
        currentPatients: 1,
        isActive: true,
        notes: "骨科门诊",
      },
      {
        departmentId: orthopedicsDept.id,
        nurseId: nurse2User.id,
        date: dayAfter,
        startTime: "08:00",
        endTime: "11:30",
        maxPatients: 10,
        currentPatients: 0,
        isActive: true,
        notes: "专家门诊",
      },
    ],
  });

  const allSchedules = await prisma.schedule.findMany();

  const generateReferralNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ZZ${year}${month}${day}${random}`;
  };

  const patient1 = patientMap.get("110101199001011234")!;
  const patient2 = patientMap.get("110101198505055678")!;
  const patient3 = patientMap.get("110101200012129012")!;
  const patient4 = patientMap.get("110101197803033456")!;

  const morningSchedule = allSchedules.find((s) => s.startTime === "08:00" && s.endTime === "12:00")!;
  const orthoSchedule = allSchedules.find((s) => s.departmentId === orthopedicsDept.id)!;

  const referral1 = await prisma.referral.create({
    data: {
      patientId: patient1.id,
      createdBy: gpUser.id,
      targetDepartmentId: cardiologyDept.id,
      scheduleId: morningSchedule.id,
      referralNumber: generateReferralNumber(),
      chiefComplaint: "胸闷、胸痛反复发作一周",
      medicalHistory: "患者一周前无明显诱因出现胸闷胸痛，位于胸骨后，向左肩放射，持续约5-10分钟，休息后可缓解。既往高血压病史5年，规律服药。",
      currentMedications: "硝苯地平缓释片 20mg bid",
      physicalExamination: "BP: 145/90mmHg, HR: 88次/分, 律齐, 未闻及杂音",
      diagnosis: "冠心病 心绞痛",
      urgencyLevel: "HIGH",
      status: "SUBMITTED",
      referralReason: "患者胸痛症状典型，需进一步行冠脉造影检查，建议转心内科进一步诊疗。",
      notes: "患者近期发作频率增加",
    },
  });

  const referral2 = await prisma.referral.create({
    data: {
      patientId: patient2.id,
      createdBy: gpUser.id,
      targetDepartmentId: orthopedicsDept.id,
      scheduleId: orthoSchedule.id,
      referralNumber: generateReferralNumber(),
      chiefComplaint: "腰痛伴右下肢放射痛1个月",
      medicalHistory: "患者1个月前弯腰负重后出现腰痛，伴右下肢放射痛至小腿外侧，咳嗽时加重。休息后略缓解。",
      currentMedications: "布洛芬缓释胶囊 0.3g prn",
      physicalExamination: "L4-L5棘突间压痛(+), 右侧直腿抬高试验40°(+), 加强试验(+)",
      diagnosis: "腰椎间盘突出症",
      urgencyLevel: "MEDIUM",
      status: "ACCEPTED",
      handledBy: nurse2User.id,
      referralReason: "患者症状典型，保守治疗效果不佳，建议骨科进一步评估是否需要手术治疗。",
    },
  });

  const referral3 = await prisma.referral.create({
    data: {
      patientId: patient3.id,
      createdBy: gpUser.id,
      targetDepartmentId: cardiologyDept.id,
      referralNumber: generateReferralNumber(),
      chiefComplaint: "心悸、心慌3天",
      medicalHistory: "患者3天前熬夜后出现心悸心慌，持续数分钟至数十分钟不等，伴轻微头晕。无胸痛、呼吸困难。",
      physicalExamination: "BP: 120/80mmHg, HR: 105次/分, 律不齐, 可闻及早搏",
      diagnosis: "心律失常待查",
      urgencyLevel: "MEDIUM",
      status: "NEEDS_MORE_INFO",
      referralReason: "患者年轻，心律失常原因不明，需心内科进一步检查明确诊断。",
      additionalInfoRequest: "请补充24小时动态心电图检查结果，以及甲状腺功能检查报告。",
    },
  });

  const referral4 = await prisma.referral.create({
    data: {
      patientId: patient4.id,
      createdBy: gpUser.id,
      targetDepartmentId: cardiologyDept.id,
      referralNumber: generateReferralNumber(),
      chiefComplaint: "突发胸痛2小时",
      medicalHistory: "患者2小时前情绪激动后突发胸骨后压榨样疼痛，伴大汗、恶心。既往糖尿病病史10年。",
      currentMedications: "二甲双胍 0.5g tid, 格列美脲 2mg qd",
      physicalExamination: "BP: 100/60mmHg, HR: 110次/分, 面色苍白, 四肢湿冷",
      diagnosis: "急性冠脉综合征",
      urgencyLevel: "EMERGENCY",
      status: "IN_PROGRESS",
      handledBy: nurseUser.id,
      appointmentTime: new Date(),
      referralReason: "患者突发胸痛，高度怀疑急性心肌梗死，需紧急心内科介入治疗。",
    },
  });

  await prisma.referralStatusLog.createMany({
    data: [
      { referralId: referral1.id, userId: gpUser.id, toStatus: "SUBMITTED", reason: "提交转诊申请" },
      { referralId: referral2.id, userId: gpUser.id, toStatus: "SUBMITTED", reason: "提交转诊申请" },
      { referralId: referral2.id, userId: nurse2User.id, fromStatus: "SUBMITTED", toStatus: "ACCEPTED", reason: "已接收，安排检查" },
      { referralId: referral3.id, userId: gpUser.id, toStatus: "SUBMITTED", reason: "提交转诊申请" },
      { referralId: referral3.id, userId: nurseUser.id, fromStatus: "SUBMITTED", toStatus: "NEEDS_MORE_INFO", reason: "需要补充检查资料" },
      { referralId: referral4.id, userId: gpUser.id, toStatus: "SUBMITTED", reason: "紧急转诊" },
      { referralId: referral4.id, userId: nurseUser.id, fromStatus: "SUBMITTED", toStatus: "ACCEPTED", reason: "已接收，紧急处理" },
      { referralId: referral4.id, userId: nurseUser.id, fromStatus: "ACCEPTED", toStatus: "IN_PROGRESS", reason: "开始急诊处理" },
    ],
  });

  console.log("种子数据创建完成！");
  console.log("");
  console.log("测试账号:");
  console.log("  全科医生: gp@hospital.com / 123456");
  console.log("  专科护士: nurse@hospital.com / 123456");
  console.log("  专科护士2: nurse2@hospital.com / 123456");
  console.log("  管理员: admin@hospital.com / 123456");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
