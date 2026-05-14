class ApiService {
    constructor() {
        this.delay = 300;
    }

    async simulateDelay() {
        return new Promise(resolve => setTimeout(resolve, this.delay));
    }

    getData() {
        const data = localStorage.getItem('eldercare_data');
        return data ? JSON.parse(data) : JSON.parse(JSON.stringify(MOCK_DATA));
    }

    saveData(data) {
        localStorage.setItem('eldercare_data', JSON.stringify(data));
    }

    async getAll(key) {
        await this.simulateDelay();
        const data = this.getData();
        return data[key] || [];
    }

    async getById(key, id) {
        await this.simulateDelay();
        const data = this.getData();
        return data[key]?.find(item => item.id === id) || null;
    }

    async create(key, item) {
        await this.simulateDelay();
        const data = this.getData();
        item.id = generateId();
        item.createdAt = now();
        item.updatedAt = now();
        if (!data[key]) {
            data[key] = [];
        }
        data[key].push(item);
        this.saveData(data);
        return item;
    }

    async update(key, id, updates) {
        await this.simulateDelay();
        const data = this.getData();
        const index = data[key]?.findIndex(item => item.id === id);
        if (index !== -1) {
            data[key][index] = { ...data[key][index], ...updates, updatedAt: now() };
            this.saveData(data);
            return data[key][index];
        }
        return null;
    }

    async delete(key, id) {
        await this.simulateDelay();
        const data = this.getData();
        if (data[key]) {
            data[key] = data[key].filter(item => item.id !== id);
            this.saveData(data);
            return true;
        }
        return false;
    }

    async search(key, filters) {
        await this.simulateDelay();
        const data = this.getData();
        let items = data[key] || [];
        
        for (const [field, value] of Object.entries(filters)) {
            if (value !== undefined && value !== null && value !== '') {
                items = items.filter(item => {
                    if (typeof item[field] === 'string') {
                        return item[field].toLowerCase().includes(value.toLowerCase());
                    }
                    return item[field] === value;
                });
            }
        }
        return items;
    }

    async getByResident(key, residentId) {
        await this.simulateDelay();
        const data = this.getData();
        return data[key]?.filter(item => item.residentId === residentId) || [];
    }

    async getStats() {
        await this.simulateDelay();
        const data = this.getData();
        return {
            totalResidents: data.residents?.length || 0,
            activeResidents: data.residents?.filter(r => r.status === 'active').length || 0,
            pendingTasks: data.dailyTasks?.filter(t => t.status === 'pending').length || 0,
            todayTasks: data.dailyTasks?.filter(t => t.scheduledDate === today()).length || 0,
            openIncidents: data.incidents?.filter(i => ['open', 'investigating'].includes(i.status)).length || 0,
            pendingReviews: data.planReviews?.filter(r => r.status === 'pending').length || 0
        };
    }

    async getActivityFeed(limit = 10) {
        await this.simulateDelay();
        const data = this.getData();
        const activities = [];
        
        data.dailyTasks?.forEach(task => {
            if (task.status === 'completed') {
                activities.push({
                    type: 'task',
                    title: `${task.residentName} - ${task.title}`,
                    subtitle: `已完成 by ${task.completedBy}`,
                    time: task.completedAt,
                    icon: 'check'
                });
            }
        });
        
        data.incidents?.forEach(incident => {
            activities.push({
                type: 'incident',
                title: `${incident.residentName} - ${getEnumLabel('INCIDENT_TYPE', incident.incidentType)}事件`,
                subtitle: getEnumLabel('INCIDENT_SEVERITY', incident.severity),
                time: incident.reportedAt,
                icon: 'alert'
            });
        });
        
        data.familyCommunications?.forEach(comm => {
            activities.push({
                type: 'communication',
                title: `${comm.residentName} - ${comm.subject}`,
                subtitle: `与${comm.familyMember}${getEnumLabel('COMMUNICATION_METHOD', comm.method)}沟通`,
                time: comm.createdAt,
                icon: 'message'
            });
        });
        
        activities.sort((a, b) => new Date(b.time) - new Date(a.time));
        return activities.slice(0, limit);
    }
}

const apiService = new ApiService();
