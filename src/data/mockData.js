export const patients = [
  {
    id: 'P001',
    name: '张三',
    age: 45,
    gender: '男',
    allergies: ['青霉素', '头孢菌素'],
    medicalHistory: ['高血压', '糖尿病'],
    phone: '138****1234'
  },
  {
    id: 'P002',
    name: '李四',
    age: 32,
    gender: '女',
    allergies: ['阿司匹林'],
    medicalHistory: ['哮喘'],
    phone: '139****5678'
  },
  {
    id: 'P003',
    name: '王五',
    age: 58,
    gender: '男',
    allergies: [],
    medicalHistory: ['冠心病', '高血脂'],
    phone: '137****9012'
  }
]

export const medicines = [
  {
    id: 'M001',
    name: '阿莫西林胶囊',
    spec: '0.25g*24粒',
    category: '抗生素',
    contraindications: ['青霉素过敏者禁用', '头孢类过敏者慎用'],
    interactions: ['与丙磺舒合用可升高血药浓度'],
    dosage: '一次0.5g，一日3次'
  },
  {
    id: 'M002',
    name: '头孢克肟分散片',
    spec: '0.1g*6片',
    category: '抗生素',
    contraindications: ['头孢类过敏者禁用', '青霉素过敏者慎用'],
    interactions: ['与呋塞米合用增加肾毒性'],
    dosage: '一次0.1g，一日2次'
  },
  {
    id: 'M003',
    name: '布洛芬缓释胶囊',
    spec: '0.3g*20粒',
    category: '解热镇痛',
    contraindications: ['阿司匹林过敏哮喘者禁用', '活动性消化道溃疡禁用'],
    interactions: ['与抗凝药合用增加出血风险'],
    dosage: '一次0.3g，一日2次'
  },
  {
    id: 'M004',
    name: '阿司匹林肠溶片',
    spec: '100mg*30片',
    category: '抗血小板',
    contraindications: ['阿司匹林过敏者禁用', '活动性出血禁用', '哮喘患者慎用'],
    interactions: ['与其他NSAIDs合用增加胃肠道风险'],
    dosage: '一次100mg，一日1次'
  },
  {
    id: 'M005',
    name: '硝苯地平控释片',
    spec: '30mg*7片',
    category: '降压药',
    contraindications: ['心源性休克禁用', '妊娠20周内禁用'],
    interactions: ['与西咪替丁合用增加血药浓度'],
    dosage: '一次30mg，一日1次'
  },
  {
    id: 'M006',
    name: '二甲双胍片',
    spec: '0.5g*30片',
    category: '降糖药',
    contraindications: ['严重肾功能不全禁用', '乳酸酸中毒史禁用'],
    interactions: ['与碘造影剂合用需停药'],
    dosage: '一次0.5g，一日2次'
  },
  {
    id: 'M007',
    name: '奥美拉唑肠溶胶囊',
    spec: '20mg*14粒',
    category: '质子泵抑制剂',
    contraindications: ['严重肝功能不全慎用'],
    interactions: ['可延长地西泮、苯妥英钠排泄'],
    dosage: '一次20mg，一日1次'
  },
  {
    id: 'M008',
    name: '氯雷他定片',
    spec: '10mg*6片',
    category: '抗组胺药',
    contraindications: ['过敏体质者慎用'],
    interactions: ['与酮康唑合用可升高血药浓度'],
    dosage: '一次10mg，一日1次'
  },
  {
    id: 'M009',
    name: '氨溴索口服溶液',
    spec: '100ml:0.3g',
    category: '祛痰药',
    contraindications: ['对氨溴索过敏者禁用'],
    interactions: ['与抗生素合用可升高肺组织浓度'],
    dosage: '一次10ml，一日3次'
  },
  {
    id: 'M010',
    name: '沙丁胺醇气雾剂',
    spec: '100μg/揿',
    category: '支气管扩张剂',
    contraindications: ['对沙丁胺醇过敏者禁用'],
    interactions: ['与β受体阻滞剂合用可能拮抗作用'],
    dosage: '必要时1-2揿'
  }
]

export const pharmacists = [
  { id: 'PH001', name: '王药师', title: '主管药师' },
  { id: 'PH002', name: '李药师', title: '药师' }
]

export const doctors = [
  { id: 'D001', name: '张医生', dept: '内科' },
  { id: 'D002', name: '刘医生', dept: '呼吸科' }
]

export let prescriptions = [
  {
    id: 'RX001',
    patientId: 'P001',
    doctorId: 'D001',
    createdBy: 'D001',
    createdAt: '2026-05-14 09:30:00',
    status: 'pending',
    items: [
      { medicineId: 'M001', quantity: 2, remark: '' },
      { medicineId: 'M005', quantity: 1, remark: '' }
    ],
    diagnosis: '上呼吸道感染、高血压',
    warnings: [],
    timeline: [
      { status: 'pending', time: '2026-05-14 09:30:00', operator: 'D001', label: '提交审核', remark: '医生开方提交' }
    ],
    version: 1
  },
  {
    id: 'RX002',
    patientId: 'P002',
    doctorId: 'D002',
    createdBy: 'D002',
    createdAt: '2026-05-14 10:15:00',
    status: 'pending',
    items: [
      { medicineId: 'M004', quantity: 1, remark: '' },
      { medicineId: 'M009', quantity: 2, remark: '' },
      { medicineId: 'M010', quantity: 1, remark: '' }
    ],
    diagnosis: '支气管哮喘急性发作',
    warnings: [],
    timeline: [
      { status: 'pending', time: '2026-05-14 10:15:00', operator: 'D002', label: '提交审核', remark: '医生开方提交' }
    ],
    version: 1
  },
  {
    id: 'RX003',
    patientId: 'P003',
    doctorId: 'D001',
    createdBy: 'D001',
    createdAt: '2026-05-13 14:20:00',
    status: 'approved',
    auditorId: 'PH001',
    approvedAt: '2026-05-13 14:45:00',
    items: [
      { medicineId: 'M005', quantity: 2, remark: '' },
      { medicineId: 'M006', quantity: 2, remark: '' }
    ],
    diagnosis: '高血压2级、2型糖尿病',
    warnings: [],
    timeline: [
      { status: 'pending', time: '2026-05-13 14:20:00', operator: 'D001', label: '提交审核', remark: '医生开方提交' },
      { status: 'approved', time: '2026-05-13 14:45:00', operator: 'PH001', label: '审核通过', remark: '药师审核通过' }
    ],
    version: 1
  },
  {
    id: 'RX004',
    patientId: 'P001',
    doctorId: 'D001',
    createdBy: 'D001',
    createdAt: '2026-05-13 11:00:00',
    status: 'rejected',
    auditorId: 'PH002',
    rejectedAt: '2026-05-13 11:30:00',
    rejectReason: '患者有青霉素过敏史，阿莫西林禁用',
    rejectSuggestion: '建议更换为大环内酯类抗生素',
    items: [
      { medicineId: 'M001', quantity: 2, remark: '' }
    ],
    diagnosis: '支气管炎',
    warnings: [],
    timeline: [
      { status: 'pending', time: '2026-05-13 11:00:00', operator: 'D001', label: '提交审核', remark: '医生开方提交' },
      { status: 'rejected', time: '2026-05-13 11:30:00', operator: 'PH002', label: '退回修改', remark: '患者有青霉素过敏史，阿莫西林禁用' }
    ],
    version: 1
  },
  {
    id: 'RX005',
    patientId: 'P003',
    doctorId: 'D001',
    createdBy: 'D001',
    createdAt: '2026-05-12 08:45:00',
    status: 'dispensed',
    auditorId: 'PH001',
    approvedAt: '2026-05-12 09:15:00',
    dispenserId: 'PH002',
    dispensedAt: '2026-05-12 09:30:00',
    items: [
      { medicineId: 'M007', quantity: 1, remark: '' }
    ],
    diagnosis: '慢性胃炎',
    warnings: [],
    timeline: [
      { status: 'pending', time: '2026-05-12 08:45:00', operator: 'D001', label: '提交审核', remark: '医生开方提交' },
      { status: 'approved', time: '2026-05-12 09:15:00', operator: 'PH001', label: '审核通过', remark: '药师审核通过' },
      { status: 'dispensed', time: '2026-05-12 09:30:00', operator: 'PH002', label: '确认发药', remark: '药房确认发药' }
    ],
    version: 1
  }
]

export let interventions = [
  {
    id: 'I001',
    prescriptionId: 'RX004',
    pharmacistId: 'PH002',
    type: 'reject',
    reason: '患者有青霉素过敏史，阿莫西林禁用',
    suggestion: '建议更换为大环内酯类抗生素',
    createdAt: '2026-05-13 11:30:00'
  }
]

export const statusMap = {
  pending: { label: '待审核', color: '#faad14' },
  approved: { label: '已审核', color: '#52c41a' },
  rejected: { label: '已退回', color: '#ff4d4f' },
  dispensed: { label: '已发药', color: '#1890ff' }
}

export const appConfig = {
  appName: '处方审核',
  pharmacistStation: '药师工作站',
  doctorStation: '医生工作站',
  pharmacistLabel: '药师',
  doctorLabel: '医生',
  currentRole: '当前角色',
  dashboard: '首页',
  prescriptionList: '处方列表',
  backToList: '返回列表',
  retry: '重试',
  prescriptionNotFound: '处方不存在',
  loadingPrescription: '加载处方中...',
  noData: '暂无数据',
  patient: '患者',
  doctor: '医生',
  department: '科室',
  diagnosis: '诊断',
  medicines: '药品',
  dosage: '用量',
  quantity: '数量',
  remark: '备注',
  action: '操作',
  addMedicine: '添加药品',
  remove: '移除',
  view: '查看',
  approve: '审核通过',
  reject: '退回修改',
  dispense: '确认发药',
  editAndResubmit: '修改处方并重新提交',
  cancel: '取消',
  submit: '提交',
  save: '保存',
  approveConfirmTitle: '确认审核通过',
  approveConfirmContent: '确定要审核通过此处方吗？',
  rejectTitle: '退回处方',
  rejectReason: '退回原因',
  rejectSuggestion: '修改建议（选填）',
  pleaseEnterRejectReason: '请输入退回原因',
  pleaseAddMedicine: '请至少添加一种药品',
  pleaseEnterDiagnosis: '请输入诊断信息',
  successApprove: '处方审核通过',
  successReject: '处方已退回',
  successDispense: '发药确认成功',
  successResubmit: '处方已重新提交审核',
  prescriptionId: '处方',
  resubmitCount: '已重新提交 {count} 次',
  auditTime: '审核时间',
  dispenseTime: '发药时间',
  auditBy: '审核药师',
  dispenseBy: '发药药师',
  operator: '操作人',
  timeline: '时间线',
  auditInfo: '审核信息',
  resubmit: '重新提交',
  patientInfo: '患者信息',
  prescriptionInfo: '处方信息',
  medicineInfo: '药品信息',
  todayStat: '今日共处理处方 {total} 张',
  totalPrescriptions: '处方总数',
  todayNew: '今日新增',
  recentActivity: '最近活动',
  quickActions: '快捷操作',
  viewAllPrescriptions: '查看全部处方',
  noRecentActivity: '暂无最近活动',
  prescriptionStats: '处方状态统计',
  emptyPrescriptions: '暂无处方数据'
}

export const fallbackTexts = {
  defaultRejectReason: '处方已退回，请修改后重新提交',
  noRemark: '-',
  unknownOperator: '未知操作人',
  noSuggestion: '暂无建议'
}
