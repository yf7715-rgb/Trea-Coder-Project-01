class StateService {
    constructor() {
        this.state = {
            currentUser: null,
            currentPage: 'dashboard',
            selectedResident: null,
            loading: false,
            sidebarOpen: true
        };
        this.listeners = new Set();
        this.loadCurrentUser();
    }

    loadCurrentUser() {
        const savedUser = localStorage.getItem('current_user');
        if (savedUser) {
            this.state.currentUser = JSON.parse(savedUser);
        } else {
            this.state.currentUser = {
                id: 'user_001',
                name: '李明',
                role: 'head_nurse',
                avatar: '李'
            };
        }
    }

    get(key) {
        return this.state[key];
    }

    set(key, value) {
        this.state[key] = value;
        this.notify();
    }

    setMultiple(updates) {
        this.state = { ...this.state, ...updates };
        this.notify();
    }

    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    notify() {
        this.listeners.forEach(listener => listener(this.state));
    }

    getCurrentUserRole() {
        return this.state.currentUser?.role || 'nurse';
    }

    isHeadNurse() {
        return this.getCurrentUserRole() === 'head_nurse';
    }

    isNurse() {
        return ['nurse', 'head_nurse'].includes(this.getCurrentUserRole());
    }

    isSocialWorker() {
        return this.getCurrentUserRole() === 'social_worker';
    }

    isAdmin() {
        return this.getCurrentUserRole() === 'admin';
    }
}

const stateService = new StateService();
