const MODELS = {
    Resident: {
        id: '',
        name: '',
        gender: '',
        birthDate: '',
        age: 0,
        idCard: '',
        roomNumber: '',
        bedNumber: '',
        admissionDate: '',
        maritalStatus: '',
        religion: '',
        education: '',
        occupation: '',
        nativePlace: '',
        bloodType: '',
        allergies: [],
        chronicDiseases: [],
        emergencyContact: {
            name: '',
            relation: '',
            phone: '',
            address: ''
        },
        primaryFamily: {
            name: '',
            relation: '',
            phone: '',
            wechat: '',
            address: ''
        },
        status: 'active',
        notes: '',
        avatar: '',
        createdAt: '',
        updatedAt: ''
    },
    
    RiskAssessment: {
        id: '',
        residentId: '',
        residentName: '',
        assessmentDate: '',
        assessor: '',
        assessorRole: '',
        fallRisk: {
            score: 0,
            level: 'low',
            factors: [],
            preventionMeasures: []
        },
        pressureSoreRisk: {
            score: 0,
            level: 'low',
            factors: [],
            preventionMeasures: []
        },
        chokingRisk: {
            score: 0,
            level: 'low',
            factors: [],
            preventionMeasures: []
        },
        cognitiveImpairment: {
            score: 0,
            level: 'none',
            mmseScore: 0,
            factors: []
        },
        overallRisk: {
            level: 'low',
            summary: ''
        },
        status: 'draft',
        recommendations: '',
        createdAt: '',
        updatedAt: ''
    },
    
    CarePlan: {
        id: '',
        residentId: '',
        residentName: '',
        version: 1,
        effectiveDate: '',
        reviewDate: '',
        status: 'draft',
        nursingLevel: '',
        dailyCare: {
            personalHygiene: { frequency: '', details: '' },
            oralCare: { frequency: '', details: '' },
            bathing: { frequency: '', details: '' },
            dressing: { assistance: '', details: '' },
            toileting: { assistance: '', details: '' },
            mobility: { assistance: '', details: '' }
        },
        dietary: {
            type: '',
            restrictions: [],
            allergies: [],
            feedingAssistance: '',
            specialRequirements: ''
        },
        medication: {
            administration: '',
            supervision: '',
            specialInstructions: ''
        },
        rehabilitation: {
            physical: [],
            occupational: [],
            speech: [],
            notes: ''
        },
        socialActivities: {
            participation: '',
            preferences: [],
            restrictions: [],
            notes: ''
        },
        psychological: {
            needs: [],
            interventions: [],
            notes: ''
        },
        specialCare: [],
        createdBy: '',
        createdAt: '',
        updatedAt: ''
    },
    
    DailyTask: {
        id: '',
        residentId: '',
        residentName: '',
        taskType: '',
        title: '',
        description: '',
        scheduledDate: '',
        scheduledTime: '',
        priority: 'normal',
        assignedTo: '',
        assignedToName: '',
        status: 'pending',
        completedAt: '',
        completedBy: '',
        notes: '',
        recurrence: 'none',
        recurrenceEnd: '',
        createdAt: '',
        updatedAt: ''
    },
    
    Incident: {
        id: '',
        residentId: '',
        residentName: '',
        incidentType: '',
        incidentDate: '',
        incidentTime: '',
        location: '',
        severity: 'low',
        description: '',
        immediateActions: [],
        injuries: [],
        witnesses: [],
        notifiedStaff: [],
        notifiedFamily: false,
        familyNotificationTime: '',
        medicalTreatment: '',
        outcome: '',
        followUpRequired: false,
        followUpActions: '',
        status: 'open',
        reportedBy: '',
        reportedAt: '',
        updatedAt: ''
    },
    
    Medication: {
        id: '',
        residentId: '',
        residentName: '',
        name: '',
        genericName: '',
        dosage: '',
        unit: '',
        route: '',
        frequency: '',
        times: [],
        startDate: '',
        endDate: '',
        prescribingDoctor: '',
        pharmacy: '',
        prescriptionNumber: '',
        quantity: '',
        refills: 0,
        sideEffects: [],
        warnings: [],
        administrationInstructions: '',
        status: 'active',
        createdAt: '',
        updatedAt: ''
    },
    
    MedicationAdministration: {
        id: '',
        medicationId: '',
        residentId: '',
        scheduledDate: '',
        scheduledTime: '',
        status: 'pending',
        administeredAt: '',
        administeredBy: '',
        notes: '',
        refused: false,
        refusedReason: ''
    },
    
    FamilyCommunication: {
        id: '',
        residentId: '',
        residentName: '',
        familyMember: '',
        relation: '',
        communicationType: '',
        subject: '',
        content: '',
        method: 'phone',
        date: '',
        time: '',
        initiatedBy: '',
        staffName: '',
        status: 'completed',
        followUpRequired: false,
        followUpDate: '',
        notes: '',
        attachments: [],
        createdAt: '',
        updatedAt: ''
    },
    
    PlanReview: {
        id: '',
        residentId: '',
        residentName: '',
        carePlanId: '',
        carePlanVersion: 1,
        reviewDate: '',
        reviewType: '',
        status: 'pending',
        participants: [],
        currentAssessment: '',
        changesSinceLastReview: '',
        effectivenessEvaluation: '',
        proposedChanges: [],
        decisions: [],
        recommendations: '',
        nextReviewDate: '',
        reviewedBy: '',
        reviewedAt: '',
        createdAt: '',
        updatedAt: ''
    },
    
    User: {
        id: '',
        name: '',
        username: '',
        role: '',
        department: '',
        phone: '',
        email: '',
        avatar: '',
        status: 'active'
    }
};

const ENUMS = {
    GENDER: [
        { value: 'male', label: '男' },
        { value: 'female', label: '女' }
    ],
    MARITAL_STATUS: [
        { value: 'single', label: '未婚' },
        { value: 'married', label: '已婚' },
        { value: 'divorced', label: '离异' },
        { value: 'widowed', label: '丧偶' }
    ],
    BLOOD_TYPE: [
        { value: 'A', label: 'A型' },
        { value: 'B', label: 'B型' },
        { value: 'AB', label: 'AB型' },
        { value: 'O', label: 'O型' }
    ],
    RESIDENT_STATUS: [
        { value: 'active', label: '在住', color: 'success' },
        { value: 'temporary_leave', label: '请假', color: 'warning' },
        { value: 'hospitalized', label: '住院', color: 'error' },
        { value: 'discharged', label: '出院', color: 'default' }
    ],
    TASK_STATUS: [
        { value: 'pending', label: '待处理', color: 'warning' },
        { value: 'in_progress', label: '进行中', color: 'primary' },
        { value: 'completed', label: '已完成', color: 'success' },
        { value: 'cancelled', label: '已取消', color: 'default' }
    ],
    TASK_PRIORITY: [
        { value: 'low', label: '低' },
        { value: 'normal', label: '普通' },
        { value: 'medium', label: '中' },
        { value: 'high', label: '高' }
    ],
    TASK_TYPE: [
        { value: 'personal_hygiene', label: '个人卫生' },
        { value: 'bathing', label: '洗浴' },
        { value: 'oral_care', label: '口腔护理' },
        { value: 'feeding', label: '进食' },
        { value: 'medication', label: '用药' },
        { value: 'mobility', label: '活动' },
        { value: 'vital_signs', label: '生命体征' },
        { value: 'rehabilitation', label: '康复训练' },
        { value: 'social', label: '社交活动' },
        { value: 'psychological', label: '心理疏导' },
        { value: 'other', label: '其他' }
    ],
    INCIDENT_TYPE: [
        { value: 'fall', label: '跌倒' },
        { value: 'pressure_sore', label: '压疮' },
        { value: 'choking', label: '噎食' },
        { value: 'medication_error', label: '用药错误' },
        { value: 'wandering', label: '走失' },
        { value: 'aggressive', label: '攻击行为' },
        { value: 'self_harm', label: '自伤' },
        { value: 'accident', label: '意外事故' },
        { value: 'illness', label: '突发疾病' },
        { value: 'other', label: '其他' }
    ],
    INCIDENT_SEVERITY: [
        { value: 'low', label: '轻度', color: 'info' },
        { value: 'medium', label: '中度', color: 'warning' },
        { value: 'high', label: '重度', color: 'error' },
        { value: 'critical', label: '危重', color: 'error' }
    ],
    INCIDENT_STATUS: [
        { value: 'open', label: '处理中', color: 'warning' },
        { value: 'investigating', label: '调查中', color: 'primary' },
        { value: 'resolved', label: '已解决', color: 'success' },
        { value: 'closed', label: '已关闭', color: 'default' }
    ],
    RISK_LEVEL: [
        { value: 'none', label: '无' },
        { value: 'low', label: '低风险' },
        { value: 'medium', label: '中风险' },
        { value: 'high', label: '高风险' }
    ],
    NURSING_LEVEL: [
        { value: 'self_care', label: '自理级' },
        { value: 'assist', label: '介助级' },
        { value: 'care', label: '介护级' },
        { value: 'special', label: '特护级' }
    ],
    COMMUNICATION_TYPE: [
        { value: 'routine_update', label: '例行汇报' },
        { value: 'health_concern', label: '健康问题' },
        { value: 'incident', label: '异常事件' },
        { value: 'care_plan', label: '照护计划' },
        { value: 'financial', label: '费用相关' },
        { value: 'visit', label: '探访安排' },
        { value: 'complaint', label: '投诉' },
        { value: 'other', label: '其他' }
    ],
    COMMUNICATION_METHOD: [
        { value: 'phone', label: '电话' },
        { value: 'wechat', label: '微信' },
        { value: 'in_person', label: '面谈' },
        { value: 'video', label: '视频' },
        { value: 'message', label: '短信' },
        { value: 'letter', label: '信件' }
    ],
    USER_ROLES: [
        { value: 'nurse', label: '护理员' },
        { value: 'head_nurse', label: '护士长' },
        { value: 'social_worker', label: '社工' },
        { value: 'doctor', label: '医生' },
        { value: 'rehab', label: '康复师' },
        { value: 'admin', label: '管理员' }
    ],
    CARE_PLAN_STATUS: [
        { value: 'draft', label: '草稿', color: 'default' },
        { value: 'pending_review', label: '待审核', color: 'warning' },
        { value: 'active', label: '生效中', color: 'success' },
        { value: 'superseded', label: '已替代', color: 'default' },
        { value: 'archived', label: '已归档', color: 'default' }
    ],
    REVIEW_TYPE: [
        { value: 'periodic', label: '定期复核' },
        { value: 'incident', label: '事件触发' },
        { value: 'health_change', label: '健康变化' },
        { value: 'family_request', label: '家属要求' },
        { value: 'staff_request', label: '员工要求' }
    ],
    REVIEW_STATUS: [
        { value: 'pending', label: '待处理', color: 'warning' },
        { value: 'in_progress', label: '进行中', color: 'primary' },
        { value: 'completed', label: '已完成', color: 'success' },
        { value: 'cancelled', label: '已取消', color: 'default' }
    ]
};

function getEnumLabel(enumName, value) {
    const enumList = ENUMS[enumName];
    if (!enumList) return value;
    const item = enumList.find(e => e.value === value);
    return item ? item.label : value;
}

function getEnumColor(enumName, value) {
    const enumList = ENUMS[enumName];
    if (!enumList) return 'default';
    const item = enumList.find(e => e.value === value);
    return item && item.color ? item.color : 'default';
}

function calculateAge(birthDate) {
    if (!birthDate) return 0;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}

function generateId() {
    return 'id_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function formatDate(dateStr, format = 'YYYY-MM-DD') {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return format
        .replace('YYYY', year)
        .replace('MM', month)
        .replace('DD', day)
        .replace('HH', hours)
        .replace('mm', minutes);
}

function relativeTime(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return formatDate(dateStr, 'YYYY-MM-DD');
}

function today() {
    return formatDate(new Date(), 'YYYY-MM-DD');
}

function now() {
    return new Date().toISOString();
}

function addDays(dateStr, days) {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + days);
    return formatDate(date, 'YYYY-MM-DD');
}
