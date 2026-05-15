const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/data.json');

class Database {
  constructor() {
    this.data = this.loadData();
  }

  loadData() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const rawData = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(rawData);
      }
    } catch (error) {
      console.error('加载数据失败，使用默认数据:', error.message);
    }
    return this.getDefaultData();
  }

  saveData() {
    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('保存数据失败:', error.message);
      return false;
    }
  }

  getDefaultData() {
    const today = new Date();
    const formatDate = (date) => date.toISOString().split('T')[0];
    const addDays = (date, days) => {
      const result = new Date(date);
      result.setDate(result.getDate() + days);
      return result;
    };

    return {
      inspectionPlans: [
        {
          id: 'IP001',
          title: '基坑支护安全专项检查',
          area: 'A区基坑',
          inspector: '张安全',
          inspectorRole: '安全员',
          planDate: formatDate(today),
          status: 'completed',
          description: '重点检查基坑边坡稳定性、支护结构、排水系统',
          createdAt: formatDate(addDays(today, -2))
        },
        {
          id: 'IP002',
          title: '脚手架安全检查',
          area: 'B区主楼',
          inspector: '李安全',
          inspectorRole: '安全员',
          planDate: formatDate(addDays(today, 1)),
          status: 'pending',
          description: '检查脚手架搭设规范、连墙件设置、脚手板铺设',
          createdAt: formatDate(addDays(today, -1))
        },
        {
          id: 'IP003',
          title: '临时用电安全检查',
          area: '全场',
          inspector: '王电工',
          inspectorRole: '安全员',
          planDate: formatDate(addDays(today, 2)),
          status: 'pending',
          description: '检查三级配电两级保护、接地接零、配电箱设置',
          createdAt: formatDate(today)
        }
      ],
      hazards: [
        {
          id: 'HZ001',
          planId: 'IP001',
          title: '基坑边坡局部开裂',
          description: 'A区基坑北侧边坡发现3处裂缝，最长约2米，宽度约5mm',
          area: 'A区基坑北侧',
          riskLevel: 'high',
          discoverer: '张安全',
          discovererRole: '安全员',
          discoverDate: formatDate(today),
          status: 'rectifying',
          responsiblePerson: '刘施工',
          responsiblePersonRole: '施工班组长',
          deadline: formatDate(addDays(today, 3)),
          photos: [],
          createdAt: formatDate(today)
        },
        {
          id: 'HZ002',
          planId: 'IP001',
          title: '基坑临边防护缺失',
          description: '基坑东侧约5米范围临边防护栏杆被拆除未恢复',
          area: 'A区基坑东侧',
          riskLevel: 'medium',
          discoverer: '张安全',
          discovererRole: '安全员',
          discoverDate: formatDate(today),
          status: 'pending_review',
          responsiblePerson: '陈施工',
          responsiblePersonRole: '施工班组长',
          deadline: formatDate(addDays(today, 2)),
          photos: [],
          createdAt: formatDate(today)
        },
        {
          id: 'HZ003',
          planId: null,
          title: '安全帽佩戴不规范',
          description: '现场3名工人未正确佩戴安全帽，帽带未系',
          area: 'B区钢筋加工区',
          riskLevel: 'low',
          discoverer: '王经理',
          discovererRole: '项目经理',
          discoverDate: formatDate(addDays(today, -1)),
          status: 'closed',
          responsiblePerson: '赵班长',
          responsiblePersonRole: '施工班组长',
          deadline: formatDate(addDays(today, -1)),
          photos: [],
          createdAt: formatDate(addDays(today, -1))
        },
        {
          id: 'HZ004',
          planId: null,
          title: '电梯井口防护不严',
          description: '2号楼3层电梯井口防护门固定不牢，存在坠落风险',
          area: '2号楼3层',
          riskLevel: 'high',
          discoverer: '李监理',
          discovererRole: '监理',
          discoverDate: formatDate(addDays(today, -5)),
          status: 'overdue',
          responsiblePerson: '孙施工',
          responsiblePersonRole: '施工班组长',
          deadline: formatDate(addDays(today, -2)),
          photos: [],
          createdAt: formatDate(addDays(today, -5))
        }
      ],
      rectifications: [
        {
          id: 'RT001',
          hazardId: 'HZ002',
          description: '已重新安装防护栏杆，采用钢管搭设，高度1.2米，设置密目网',
          rectifier: '陈施工',
          rectifierRole: '施工班组长',
          submitDate: formatDate(today),
          photos: [],
          status: 'pending_review',
          createdAt: formatDate(today)
        },
        {
          id: 'RT002',
          hazardId: 'HZ003',
          description: '已对工人进行安全教育，现场纠正佩戴方式，加强巡查',
          rectifier: '赵班长',
          rectifierRole: '施工班组长',
          submitDate: formatDate(addDays(today, -1)),
          photos: [],
          status: 'approved',
          createdAt: formatDate(addDays(today, -1))
        },
        {
          id: 'RT003',
          hazardId: 'HZ004',
          description: '正在准备材料，计划明天开始整改',
          rectifier: '孙施工',
          rectifierRole: '施工班组长',
          submitDate: formatDate(addDays(today, -3)),
          photos: [],
          status: 'rejected',
          rejectReason: '整改措施不具体，未明确完成时间',
          createdAt: formatDate(addDays(today, -3))
        }
      ],
      reviews: [
        {
          id: 'RV001',
          rectificationId: 'RT002',
          hazardId: 'HZ003',
          result: 'pass',
          description: '整改到位，工人均已正确佩戴安全帽，安全教育记录齐全',
          reviewer: '张安全',
          reviewerRole: '安全员',
          reviewDate: formatDate(addDays(today, -1)),
          createdAt: formatDate(addDays(today, -1))
        }
      ],
      users: [
        { id: 'U001', name: '张安全', role: 'safety', roleName: '安全员' },
        { id: 'U002', name: '李安全', role: 'safety', roleName: '安全员' },
        { id: 'U003', name: '王电工', role: 'safety', roleName: '安全员' },
        { id: 'U004', name: '刘施工', role: 'team', roleName: '施工班组长' },
        { id: 'U005', name: '陈施工', role: 'team', roleName: '施工班组长' },
        { id: 'U006', name: '赵班长', role: 'team', roleName: '施工班组长' },
        { id: 'U007', name: '孙施工', role: 'team', roleName: '施工班组长' },
        { id: 'U008', name: '王经理', role: 'manager', roleName: '项目经理' },
        { id: 'U009', name: '李监理', role: 'supervisor', roleName: '监理' }
      ]
    };
  }

  generateId(prefix) {
    const date = new Date();
    const timestamp = date.getTime().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  }

  getInspectionPlans(filters = {}) {
    let plans = [...this.data.inspectionPlans];
    if (filters.status) {
      plans = plans.filter(p => p.status === filters.status);
    }
    if (filters.area) {
      plans = plans.filter(p => p.area.includes(filters.area));
    }
    return plans.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  getInspectionPlanById(id) {
    return this.data.inspectionPlans.find(p => p.id === id);
  }

  createInspectionPlan(plan) {
    const newPlan = {
      id: this.generateId('IP'),
      ...plan,
      status: 'pending',
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.data.inspectionPlans.push(newPlan);
    this.saveData();
    return newPlan;
  }

  updateInspectionPlan(id, updates) {
    const index = this.data.inspectionPlans.findIndex(p => p.id === id);
    if (index === -1) return null;
    this.data.inspectionPlans[index] = { ...this.data.inspectionPlans[index], ...updates };
    this.saveData();
    return this.data.inspectionPlans[index];
  }

  deleteInspectionPlan(id) {
    const index = this.data.inspectionPlans.findIndex(p => p.id === id);
    if (index === -1) return false;
    this.data.inspectionPlans.splice(index, 1);
    this.saveData();
    return true;
  }

  getHazards(filters = {}) {
    let hazards = [...this.data.hazards];
    if (filters.status) {
      hazards = hazards.filter(h => h.status === filters.status);
    }
    if (filters.riskLevel) {
      hazards = hazards.filter(h => h.riskLevel === filters.riskLevel);
    }
    if (filters.area) {
      hazards = hazards.filter(h => h.area.includes(filters.area));
    }
    if (filters.responsiblePerson) {
      hazards = hazards.filter(h => h.responsiblePerson === filters.responsiblePerson);
    }
    return hazards.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  getHazardById(id) {
    return this.data.hazards.find(h => h.id === id);
  }

  createHazard(hazard) {
    const newHazard = {
      id: this.generateId('HZ'),
      ...hazard,
      status: 'rectifying',
      photos: [],
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.data.hazards.push(newHazard);
    this.saveData();
    return newHazard;
  }

  updateHazard(id, updates) {
    const index = this.data.hazards.findIndex(h => h.id === id);
    if (index === -1) return null;
    this.data.hazards[index] = { ...this.data.hazards[index], ...updates };
    this.saveData();
    return this.data.hazards[index];
  }

  getRectifications(filters = {}) {
    let rectifications = [...this.data.rectifications];
    if (filters.hazardId) {
      rectifications = rectifications.filter(r => r.hazardId === filters.hazardId);
    }
    if (filters.status) {
      rectifications = rectifications.filter(r => r.status === filters.status);
    }
    return rectifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  getRectificationById(id) {
    return this.data.rectifications.find(r => r.id === id);
  }

  createRectification(rectification) {
    const newRectification = {
      id: this.generateId('RT'),
      ...rectification,
      status: 'pending_review',
      photos: [],
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.data.rectifications.push(newRectification);
    this.saveData();
    return newRectification;
  }

  updateRectification(id, updates) {
    const index = this.data.rectifications.findIndex(r => r.id === id);
    if (index === -1) return null;
    this.data.rectifications[index] = { ...this.data.rectifications[index], ...updates };
    this.saveData();
    return this.data.rectifications[index];
  }

  getReviews(filters = {}) {
    let reviews = [...this.data.reviews];
    if (filters.hazardId) {
      reviews = reviews.filter(r => r.hazardId === filters.hazardId);
    }
    if (filters.rectificationId) {
      reviews = reviews.filter(r => r.rectificationId === filters.rectificationId);
    }
    return reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  createReview(review) {
    const newReview = {
      id: this.generateId('RV'),
      ...review,
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.data.reviews.push(newReview);
    this.saveData();
    return newReview;
  }

  getUsers() {
    return this.data.users;
  }

  getStatistics() {
    const today = new Date().toISOString().split('T')[0];
    const hazards = this.data.hazards;
    
    return {
      totalHazards: hazards.length,
      pendingRectification: hazards.filter(h => h.status === 'rectifying').length,
      pendingReview: hazards.filter(h => h.status === 'pending_review').length,
      overdue: hazards.filter(h => h.status === 'overdue').length,
      closed: hazards.filter(h => h.status === 'closed').length,
      highRisk: hazards.filter(h => h.riskLevel === 'high').length,
      mediumRisk: hazards.filter(h => h.riskLevel === 'medium').length,
      lowRisk: hazards.filter(h => h.riskLevel === 'low').length
    };
  }

  checkOverdue() {
    const today = new Date().toISOString().split('T')[0];
    let updatedCount = 0;
    
    this.data.hazards.forEach((hazard, index) => {
      if (hazard.status !== 'closed' && hazard.deadline && hazard.deadline < today) {
        if (hazard.status !== 'overdue') {
          this.data.hazards[index].status = 'overdue';
          updatedCount++;
        }
      }
    });
    
    if (updatedCount > 0) {
      this.saveData();
    }
    return updatedCount;
  }
}

module.exports = new Database();
