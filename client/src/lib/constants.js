export const ROLES = {
  manager: { label: '店长', color: 'bg-red-100 text-red-800' },
  planner: { label: '活动策划', color: 'bg-purple-100 text-purple-800' },
  staff: { label: '店员', color: 'bg-blue-100 text-blue-800' },
  member: { label: '会员', color: 'bg-green-100 text-green-800' },
};

export const EVENT_TYPES = [
  { value: '读书会', label: '读书会' },
  { value: '讲座', label: '讲座' },
  { value: '写作工坊', label: '写作工坊' },
  { value: '签售会', label: '签售会' },
  { value: '亲子活动', label: '亲子活动' },
  { value: '讨论会', label: '讨论会' },
  { value: '展览', label: '展览' },
  { value: '其他', label: '其他' },
];

export const EVENT_STATUSES = {
  draft: { label: '草稿', color: 'bg-gray-100 text-gray-800' },
  published: { label: '已发布', color: 'bg-blue-100 text-blue-800' },
  ongoing: { label: '进行中', color: 'bg-green-100 text-green-800' },
  ended: { label: '已结束', color: 'bg-gray-100 text-gray-600' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-800' },
};

export const REGISTRATION_STATUSES = {
  registered: { label: '已报名', color: 'bg-blue-100 text-blue-800' },
  waitlisted: { label: '候补', color: 'bg-yellow-100 text-yellow-800' },
  confirmed: { label: '已确认', color: 'bg-green-100 text-green-800' },
  checked_in: { label: '已签到', color: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-800' },
  no_show: { label: '未出席', color: 'bg-gray-100 text-gray-800' },
};

export const MEMBER_LEVELS = [
  { value: '普通会员', label: '普通会员', minPoints: 0 },
  { value: '银卡会员', label: '银卡会员', minPoints: 1000 },
  { value: '金卡会员', label: '金卡会员', minPoints: 5000 },
  { value: '钻石会员', label: '钻石会员', minPoints: 10000 },
];

export const MEMBER_STATUS = {
  active: { label: '正常', color: 'bg-green-100 text-green-800' },
  inactive: { label: '未激活', color: 'bg-gray-100 text-gray-800' },
  suspended: { label: '已暂停', color: 'bg-red-100 text-red-800' },
};

export const BOOK_RELATION_TYPES = {
  recommended: '推荐书籍',
  sponsored: '赞助书籍',
  theme: '主题书籍',
};

export const EVENT_TYPE_COLORS = {
  '读书会': 'bg-blue-100 text-blue-800',
  '讲座': 'bg-purple-100 text-purple-800',
  '写作工坊': 'bg-amber-100 text-amber-800',
  '签售会': 'bg-green-100 text-green-800',
  '亲子活动': 'bg-pink-100 text-pink-800',
  '讨论会': 'bg-indigo-100 text-indigo-800',
  '展览': 'bg-teal-100 text-teal-800',
  '其他': 'bg-gray-100 text-gray-800',
};
