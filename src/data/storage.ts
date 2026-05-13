import {
  mockDeliveryOrders,
  mockDrugBatches,
  mockTemperatureNodes,
  mockRouteStatuses,
  mockTemperatureAlarms,
  mockSignOffReviews,
  mockRejectionReasons,
  mockQualityControls,
  mockUsers
} from './mockData';
import type {
  DeliveryOrder,
  DrugBatch,
  TemperatureNode,
  RouteStatus,
  TemperatureAlarm,
  SignOffReview,
  RejectionReason,
  QualityControl,
  User
} from '@/types';

const STORAGE_KEY = 'cold_chain_storage_v1';
const INIT_KEY = 'cold_chain_initialized';

interface StorageData {
  deliveryOrders: DeliveryOrder[];
  drugBatches: DrugBatch[];
  temperatureNodes: TemperatureNode[];
  routeStatuses: RouteStatus[];
  temperatureAlarms: TemperatureAlarm[];
  signOffReviews: SignOffReview[];
  rejectionReasons: RejectionReason[];
  qualityControls: QualityControl[];
  users: User[];
}

const defaultData: StorageData = {
  deliveryOrders: [...mockDeliveryOrders],
  drugBatches: [...mockDrugBatches],
  temperatureNodes: [...mockTemperatureNodes],
  routeStatuses: [...mockRouteStatuses],
  temperatureAlarms: [...mockTemperatureAlarms],
  signOffReviews: [...mockSignOffReviews],
  rejectionReasons: [...mockRejectionReasons],
  qualityControls: [...mockQualityControls],
  users: [...mockUsers]
};

function initializeStorage(): void {
  const isInitialized = localStorage.getItem(INIT_KEY);
  if (!isInitialized) {
    saveData(defaultData);
    localStorage.setItem(INIT_KEY, 'true');
  }
}

function saveData(data: StorageData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save data to localStorage:', e);
  }
}

function loadData(): StorageData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load data from localStorage:', e);
  }
  return { ...defaultData };
}

export const storage = {
  init: (): void => {
    initializeStorage();
  },

  reset: (): void => {
    localStorage.removeItem(INIT_KEY);
    localStorage.removeItem(STORAGE_KEY);
    initializeStorage();
  },

  getAll: (): StorageData => {
    initializeStorage();
    return loadData();
  },

  getDeliveryOrders: (): DeliveryOrder[] => {
    initializeStorage();
    return loadData().deliveryOrders;
  },
  setDeliveryOrders: (orders: DeliveryOrder[]): void => {
    initializeStorage();
    const data = loadData();
    data.deliveryOrders = orders;
    saveData(data);
  },

  getDrugBatches: (): DrugBatch[] => {
    initializeStorage();
    return loadData().drugBatches;
  },
  setDrugBatches: (batches: DrugBatch[]): void => {
    initializeStorage();
    const data = loadData();
    data.drugBatches = batches;
    saveData(data);
  },

  getTemperatureNodes: (): TemperatureNode[] => {
    initializeStorage();
    return loadData().temperatureNodes;
  },
  setTemperatureNodes: (nodes: TemperatureNode[]): void => {
    initializeStorage();
    const data = loadData();
    data.temperatureNodes = nodes;
    saveData(data);
  },

  getRouteStatuses: (): RouteStatus[] => {
    initializeStorage();
    return loadData().routeStatuses;
  },
  setRouteStatuses: (routes: RouteStatus[]): void => {
    initializeStorage();
    const data = loadData();
    data.routeStatuses = routes;
    saveData(data);
  },

  getTemperatureAlarms: (): TemperatureAlarm[] => {
    initializeStorage();
    return loadData().temperatureAlarms;
  },
  setTemperatureAlarms: (alarms: TemperatureAlarm[]): void => {
    initializeStorage();
    const data = loadData();
    data.temperatureAlarms = alarms;
    saveData(data);
  },

  getSignOffReviews: (): SignOffReview[] => {
    initializeStorage();
    return loadData().signOffReviews;
  },
  setSignOffReviews: (reviews: SignOffReview[]): void => {
    initializeStorage();
    const data = loadData();
    data.signOffReviews = reviews;
    saveData(data);
  },

  getRejectionReasons: (): RejectionReason[] => {
    initializeStorage();
    return loadData().rejectionReasons;
  },
  setRejectionReasons: (reasons: RejectionReason[]): void => {
    initializeStorage();
    const data = loadData();
    data.rejectionReasons = reasons;
    saveData(data);
  },

  getQualityControls: (): QualityControl[] => {
    initializeStorage();
    return loadData().qualityControls;
  },
  setQualityControls: (controls: QualityControl[]): void => {
    initializeStorage();
    const data = loadData();
    data.qualityControls = controls;
    saveData(data);
  },

  getUsers: (): User[] => {
    initializeStorage();
    return loadData().users;
  }
};
