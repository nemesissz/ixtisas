// src/services/api.js

import axios from 'axios';

// Dynamic API Base URL - localStorage-dən götür və ya default istifadə et
const getApiBaseUrl = () => {
  const savedUrl = localStorage.getItem('API_BASE_URL');
  if (savedUrl) {
    return `${savedUrl}/api`;
  }
  
  // Konfigurasiya səhifəsindən gələn URLləri yoxla
  const savedConfigs = localStorage.getItem('serverConfigs');
  if (savedConfigs) {
    try {
      const configs = JSON.parse(savedConfigs);
      if (configs.length > 0) {
        // İlk mövcud konfiqurasiyanı istifadə et
        return `${configs[0]}/api`;
      }
    } catch (error) {
      console.warn('Server konfiqurasiyalarını oxumaq mümkün olmadı:', error);
    }
  }
  
  // Heç konfiqurasiya yoxdursa null qaytar
  return null;
};

// API Base URL-ni dinamik götür
let API_BASE_URL = getApiBaseUrl();

// URL dəyişdirəndə axios instanslarını yenilə
export const updateApiBaseUrl = () => {
  API_BASE_URL = getApiBaseUrl();
  
  // Mövcud instansların baseURL-ini yenilə
  publicApi.defaults.baseURL = API_BASE_URL;
  api.defaults.baseURL = API_BASE_URL;
  
  console.log('API Base URL yeniləndi:', API_BASE_URL);
};

// Global əlçatanlıq üçün window obyektinə əlavə et
window.updateApiBaseUrl = updateApiBaseUrl;

// Yeni, tokensiz axios instansiyası
const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Axios instance yarad
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Form API-ləri
export const formAPI = {
  // Step A: Identify user by FIN & pagon and return full user (with id)
  identifyUser: (payload) => publicApi.post('/forms/identify-user', payload),
  // Yeni: seçim preferensiyalarını göndər
  // payload: { userId, troopTypeId, preferences: [{ civilSpecialtyId, militarySpecialtyId, rank }, ...] }
  submitPreferences: (payload) => publicApi.post('/forms/submit', payload),
  // Geri uyğunluq üçün köhnə ad (tezliklə silinəcək)
  submitForm: (payload) => publicApi.post('/forms/submit', payload),
  getMilitarySpecialties: () => publicApi.get('/admin/military-specialties'),

  // Yeni dinamik forma üçün: istifadəçi statusunu yoxla
  // Yeni məntiq: { userId } ilə statusu yoxla
  checkUserStatus: (data) => publicApi.post('/forms/check-status', data),

  // İstifadəçinin seçimlərini yenilə (military/civil və ya digər mərhələlər)
  updateUserSelection: (data) => {
    // Geri uyğunluq üçün saxlanılıb; backend yeni final-submit modelində bunu rədd edə bilər
    return api.post('/forms/submit', data);
  },
  // (Əgər kursant tərəfdə qoşun növləri lazım olarsa)
  getTroopTypes: () => publicApi.get('/forms/troop-types'),
  // Qoşun növünə görə ixtisasları gətir
  getSpecialtiesByTroop: (troopTypeId) => publicApi.get(`/forms/specialties/${troopTypeId}`),
  // Back-compat alias used in some pages
  getRankingOptions: (troopTypeId) => publicApi.get(`/forms/specialties/${troopTypeId}`),
};

// Admin API-ləri
export const adminAPI = {



resetUserAssignments: () => {
    return api.post('/admin/reset-user-assignments');
},
resetUserPreferences: (id) => api.delete(`/admin/users/${id}/preferences`),
getQuotaUtilization: () => api.get('/admin/quota-utilization'),

  resetAllocationResults: () => api.delete('/admin/allocation-results'),
 getUsersByTroopType: (id) => api.get(`/admin/troop-types/${id}/users`),

  register: (credentials) => api.post('/admin/register', credentials),
  login: (credentials) => api.post('/admin/login', credentials),
  validateToken: () => api.get('/admin/validate-token'),
  getForms: (params) => api.get('/admin/forms', { params }),
    getPreAllocationStats: () => api.get('/admin/pre-allocation-stats'), // BU SƏTRİ ƏLAVƏ EDİN
getUsersByMilitarySpecialty: (id) => api.get(`/admin/military-specialties/${id}/users`),
  getUsersByCivilSpecialty: (id) => api.get(`/admin/civil-specialties/${id}/users`),
resetAllPreferences: () => api.post('/admin/reset-all-preferences'),
  verifyAndDeleteAllUsers: (password) => api.post('/admin/users/delete-all-with-verification', { password }),

  getUser: (id) => api.get(`/admin/users/${id}`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  deleteAllUsers: () => api.delete('/admin/users/delete-all'), // Yeni endpoint
  // İdxal (import) üçün — Excel/CSV faylı
  importUsers: (formData) => api.post('/admin/import-users', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getMilitarySpecialties: () => api.get('/admin/military-specialties'),
  createMilitarySpecialty: (data) => api.post('/admin/military-specialties', data),
  updateMilitarySpecialty: (id, data) => api.put(`/admin/military-specialties/${id}`, data),
  deleteMilitarySpecialty: (id) => api.delete(`/admin/military-specialties/${id}`),
  getCivilSpecialties: () => api.get('/admin/civil-specialties'),
  createCivilSpecialty: (data) => api.post('/admin/civil-specialties', data),
  updateCivilSpecialty: (id, data) => api.put(`/admin/civil-specialties/${id}`, data),
  deleteCivilSpecialty: (id) => api.delete(`/admin/civil-specialties/${id}`),
  // 3-pilləli asılılıq endpointləri (backend: /admin/dependencies)
  getDependencies: () => api.get('/admin/dependencies'),
  createDependency: (data) => api.post('/admin/dependencies', data),
  deleteDependency: (id) => api.delete(`/admin/dependencies/${id}`),
  // Backward-compat aliases (temporarily kept if components still call *V2)
  getDependenciesV2: () => api.get('/admin/dependencies'),
  createDependencyV2: (data) => api.post('/admin/dependencies', data),
  deleteDependencyV2: (id) => api.delete(`/admin/dependencies/${id}`),
  // Persist three-level ordering (troop -> civil -> military)
  reorderDependencies: (data) => api.post('/admin/update-ratings', data), // DÜZƏLİŞ
  getUsersByMilitarySpecialty: (specialtyId) =>
    api.get(`/admin/military-specialties/${specialtyId}/users`),
  getUsersByCivilSpecialty: (specialtyId) =>
    api.get(`/admin/civil-specialties/${specialtyId}/users`),
  getStatistics: () => api.get('/admin/statistics'),
  // Yerləşdirməni işə sal (yenilənmiş endpoint)
  // DİQQƏT: Artıq mode ilə yanaşı stage parametri də göndərilməlidir.
  runAllocation: (data) => api.post('/admin/run-allocation', data), // data: { mode, stage }

  getUserDetails: (id) => api.get(`/admin/users/${id}`), 
  exportAllUsers: () => api.get('/admin/export-users'),

  // Qoşun növləri (troop types) üçün CRUD
  getTroopTypes: () => api.get('/admin/troop-types'),
  createTroopType: (data) => api.post('/admin/troop-types', data), // data: { name, isActive, quota? }
  updateTroopType: (id, data) => api.put(`/admin/troop-types/${id}`, data), // data: { name, isActive, quota? }
  deleteTroopType: (id) => api.delete(`/admin/troop-types/${id}`),
  
  // Mülki ixtisaslar üçün CRUD
  getCivilSpecialties: () => api.get('/admin/civil-specialties'),
  createCivilSpecialty: (data) => api.post('/admin/civil-specialties', data),
  updateCivilSpecialty: (id, data) => api.put(`/admin/civil-specialties/${id}`, data),
  deleteCivilSpecialty: (id) => api.delete(`/admin/civil-specialties/${id}`),
  
  // Hərbi ixtisaslar üçün CRUD
  getMilitarySpecialties: () => api.get('/admin/military-specialties'),
  createMilitarySpecialty: (data) => api.post('/admin/military-specialties', data),
  updateMilitarySpecialty: (id, data) => api.put(`/admin/military-specialties/${id}`, data),
  deleteMilitarySpecialty: (id) => api.delete(`/admin/military-specialties/${id}`),
  
  // Dependencies (asılılıqlar) üçün CRUD
  getDependencies: () => api.get('/admin/dependencies'),
  createDependency: (data) => api.post('/admin/dependencies', data),
  updateDependency: (id, data) => api.put(`/admin/dependencies/${id}`, data),
  deleteDependency: (id) => api.delete(`/admin/dependencies/${id}`),
  
  updateRatings: (data) => api.post('/admin/update-ratings', data), // BU SƏTRİ ƏLAVƏ EDİN

  // Yerləşdirmə nəticələrini və istifadəçi qərarlarını əldə et
  getAllocationResults: (params) => api.get('/admin/allocation-results', { params }),
  getUserDecisionLogs: (userId) => api.get(`/admin/users/${userId}/decision-logs`),

  // Admin idarəetməsi
  getAdmins: () => api.get('/admin/admins'),
  createAdmin: (data) => api.post('/admin/register', data),
  updateAdmin: (id, data) => api.put(`/admin/admins/${id}`, data),
  deleteAdmin: (id) => api.delete(`/admin/admins/${id}`),
  getRoles: () => api.get('/admin/roles'),
  getPermissionsMatrix: () => api.get('/admin/permissions'),
  updateRolePermissions: (role, permissions) => api.put(`/admin/role-permissions/${role}`, { permissions }),

  // Seçim prioritet statistikaları 
  getPreferenceStatistics: () => api.get('/admin/preference-statistics'),

  // Çap edilməyən materialları əldə et
  getUnprintedMaterials: () => api.get('/admin/unprinted-materials'),
  
  // Material çap statusunu yenilə
  markMaterialPrinted: (userId) => api.post(`/admin/mark-material-printed/${userId}`),

// Əvvəlki yerləşdirmə statistikalarını əldə et

};

export const healthAPI = {
  check: () => api.get('/health'),
};

// Named Form helpers for the new two-step flow
export const getTroopTypesForForm = () => publicApi.get('/forms/troop-types');
export const getDependenciesForForm = () => publicApi.get('/forms/dependencies');
export const getFilteredSpecialties = (troopType, dependency) =>
  publicApi.get(`/forms/filtered-specialties?troopType=${encodeURIComponent(troopType)}&dependency=${encodeURIComponent(dependency)}`); // <-- Bu sətri də düzəltməyiniz məsləhətdir
export const submitForm = (data) => publicApi.post('/forms/submit', data); // <-- DÜZƏLİŞ

export { api };
export default api;