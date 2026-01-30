import api from './api'; // ✅ axios yerine api import et

// Type definitions (aynı kalacak)
export interface Test {
  id: number;
  name: string;
  description?: string;
  category: string;
  price?: number;
  unit?: string;
  preparation_instructions?: string;
  result_time?: string;
  reference_range?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TestCreate {
  name: string;
  description?: string;
  category: string;
  price?: number;
  unit?: string;
  preparation_instructions?: string;
  result_time?: string;
  reference_range?: string;
}

export interface TestUpdate {
  name?: string;
  description?: string;
  category?: string;
  price?: number;
  unit?: string;
  preparation_instructions?: string;
  result_time?: string;
  reference_range?: string;
  is_active?: boolean;
}

export interface LaboratoryRequest {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_tc: string;
  doctor_id: number;
  doctor_name: string;
  request_date: string;
  status: "pending" | "sample_taken" | "processing" | "completed" | "cancelled";
  notes?: string;
  test_count: number;
  completed_count: number;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface LaboratoryRequestCreate {
  patient_id: number;
  test_ids: number[];
  notes?: string;
}

export interface LaboratoryRequestDetail {
  id: number;
  request_id: number;
  test_id: number;
  test_name: string;
  test_description?: string;
  category: string;
  reference_range?: string;
  result_value?: string;
  result_unit?: string;
  result_date?: string;
  status: "pending" | "processing" | "completed";
  notes?: string;
  is_abnormal: boolean;
  approved: boolean;
  approved_by?: number;
  approved_at?: string;
  updated_by?: number;
  created_at: string;
  updated_at: string;
}

export interface TestResultUpdate {
  result_value?: string;
  result_unit?: string;
  notes?: string;
  is_abnormal?: boolean;
}

export interface Patient {
  id: number;
  name: string;
  tc_no: string;
  first_name?: string;
  last_name?: string;
  identity_number?: string;
}

export interface RequestFilters {
  status?: string;
  start_date?: string;
  end_date?: string;
}

export interface Statistics {
  total_requests: number;
  total_tests: number;
  completed_requests: number;
  pending_requests: number;
  processing_requests: number;
  abnormal_results: number;
  unique_patients: number;
}

export interface PatientReport {
  request_id: number;
  request_date: string;
  request_status: string;
  detail_id: number;
  test_name: string;
  category: string;
  reference_range?: string;
  result_value?: string;
  result_unit?: string;
  is_abnormal: boolean;
  result_date?: string;
  notes?: string;
  doctor_name: string;
}

export interface LaboratoryUnit {
  id: number;
  unit_code: string;
  unit_name: string;
  unit_type: string;
  description?: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface UnitCreate {
  unit_code: string;
  unit_name: string;
  unit_type: string;
  description?: string;
  sort_order?: number;
}

export interface UnitUpdate {
  unit_code?: string;
  unit_name?: string;
  unit_type?: string;
  description?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface UnitType {
  unit_type: string;
  unit_count: number;
}

// ❌ API_URL artık gerekli değil çünkü api instance zaten baseURL'i biliyor
// const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5001/api";

export const laboratoryService = {
  // Test Yönetimi
  getAllTests: async (category?: string, is_active?: boolean): Promise<Test[]> => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (is_active !== undefined) params.append('is_active', String(is_active));
    
    const res = await api.get(`/laboratory/tests?${params.toString()}`); // ✅
    return res.data.data;
  },

  getTestById: async (id: number): Promise<Test> => {
    const res = await api.get(`/laboratory/tests/${id}`); // ✅
    return res.data.data;
  },

  getTestsByCategory: async (category: string): Promise<Test[]> => {
    const res = await api.get(`/laboratory/tests/category/${category}`); // ✅
    return res.data.data;
  },

  createTest: async (data: TestCreate): Promise<Test> => {
    const res = await api.post(`/laboratory/tests`, data); // ✅
    return res.data.data;
  },

  updateTest: async (id: number, data: TestUpdate): Promise<Test> => {
    const res = await api.put(`/laboratory/tests/${id}`, data); // ✅
    return res.data.data;
  },

  deleteTest: async (id: number): Promise<void> => {
    await api.delete(`/laboratory/tests/${id}`); // ✅
  },

  // Laboratuvar İstekleri
  getAllRequests: async (filters?: RequestFilters): Promise<LaboratoryRequest[]> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.start_date) params.append('start_date', filters.start_date);
    if (filters?.end_date) params.append('end_date', filters.end_date);
    
    const res = await api.get(`/laboratory/requests?${params.toString()}`); // ✅
    return res.data.data;
  },

  getRequestById: async (id: number): Promise<LaboratoryRequest> => {
    const res = await api.get(`/laboratory/requests/${id}`); // ✅
    return res.data.data;
  },

  getRequestsByPatient: async (patientId: number): Promise<LaboratoryRequest[]> => {
    const res = await api.get(`/laboratory/requests/patient/${patientId}`); // ✅
    return res.data.data;
  },

  getRequestsByStatus: async (status: string): Promise<LaboratoryRequest[]> => {
    const res = await api.get(`/laboratory/requests/status/${status}`); // ✅
    return res.data.data;
  },

  createRequest: async (data: LaboratoryRequestCreate): Promise<LaboratoryRequest> => {
    const res = await api.post(`/laboratory/requests`, data); // ✅
    return res.data.data;
  },

  updateRequestStatus: async (id: number, status: string): Promise<LaboratoryRequest> => {
    const res = await api.patch(`/laboratory/requests/${id}/status`, { status }); // ✅
    return res.data.data;
  },

  deleteRequest: async (id: number): Promise<void> => {
    await api.delete(`/laboratory/requests/${id}`); // ✅
  },

  // Test Sonuçları
  getRequestDetails: async (requestId: number): Promise<LaboratoryRequestDetail[]> => {
    const res = await api.get(`/laboratory/requests/${requestId}/details`); // ✅
    return res.data.data;
  },

  updateTestResult: async (detailId: number, data: TestResultUpdate): Promise<LaboratoryRequestDetail> => {
    const res = await api.patch(`/laboratory/results/${detailId}`, data); // ✅
    return res.data.data;
  },

  approveTestResult: async (detailId: number): Promise<LaboratoryRequestDetail> => {
    const res = await api.patch(`/laboratory/results/${detailId}/approve`); // ✅
    return res.data.data;
  },

  // Raporlama
  getPatientReport: async (
    patientId: number, 
    startDate?: string, 
    endDate?: string
  ): Promise<PatientReport[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const res = await api.get(
      `/laboratory/reports/patient/${patientId}?${params.toString()}` // ✅
    );
    return res.data.data;
  },

  getStatistics: async (startDate?: string, endDate?: string): Promise<Statistics> => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const res = await api.get(`/laboratory/reports/statistics?${params.toString()}`); // ✅
    return res.data.data;
  },

  getReportByDateRange: async (startDate: string, endDate: string): Promise<PatientReport[]> => {
    const res = await api.get(
      `/laboratory/reports/date-range?start_date=${startDate}&end_date=${endDate}` // ✅
    );
    return res.data.data;
  },

  // Yardımcı Fonksiyonlar
  getPatients: async (): Promise<Patient[]> => {
    const res = await api.get(`/patients`); // ✅
    return res.data.data;
  },

  // Tüm birimleri getir
  getAllUnits: async (unit_type?: string, is_active?: boolean): Promise<LaboratoryUnit[]> => {
    const params = new URLSearchParams();
    if (unit_type) params.append('unit_type', unit_type);
    if (is_active !== undefined) params.append('is_active', String(is_active));
    
    const res = await api.get(`/laboratory/units?${params.toString()}`); // ✅
    return res.data.data;
  },

  // ID'ye göre birim getir
  getUnitById: async (id: number): Promise<LaboratoryUnit> => {
    const res = await api.get(`/laboratory/units/${id}`); // ✅
    return res.data.data;
  },

  // Unit code'a göre birim getir
  getUnitByCode: async (code: string): Promise<LaboratoryUnit> => {
    const res = await api.get(`/laboratory/units/code/${code}`); // ✅
    return res.data.data;
  },

  // Birim tipine göre birimleri getir
  getUnitsByType: async (type: string): Promise<LaboratoryUnit[]> => {
    const res = await api.get(`/laboratory/units/type/${type}`); // ✅
    return res.data.data;
  },

  // Birim tiplerini getir
  getUnitTypes: async (): Promise<UnitType[]> => {
    const res = await api.get(`/laboratory/units/types`); // ✅
    return res.data.data;
  },

  // Test için izin verilen birimleri getir
  getAllowedUnitsForTest: async (testId: number): Promise<{
    default_unit: LaboratoryUnit | null;
    allowed_units: LaboratoryUnit[];
  }> => {
    const res = await api.get(`/laboratory/units/test/${testId}`); // ✅
    return res.data.data;
  },

  // Yeni birim oluştur
  createUnit: async (data: UnitCreate): Promise<LaboratoryUnit> => {
    const res = await api.post(`/laboratory/units`, data); // ✅
    return res.data.data;
  },

  // Birim güncelle
  updateUnit: async (id: number, data: UnitUpdate): Promise<LaboratoryUnit> => {
    const res = await api.put(`/laboratory/units/${id}`, data); // ✅
    return res.data.data;
  },

  // Birim sil
  deleteUnit: async (id: number): Promise<void> => {
    await api.delete(`/laboratory/units/${id}`); // ✅
  },

  // Test için varsayılan birim ayarla
  setDefaultUnitForTest: async (testId: number, unitId: number): Promise<void> => {
    await api.patch(`/laboratory/units/test/${testId}/default`, { unit_id: unitId }); // ✅
  },

  // Test için izin verilen birimleri ayarla
  setAllowedUnitsForTest: async (testId: number, unitIds: number[]): Promise<void> => {
    await api.patch(`/laboratory/units/test/${testId}/allowed`, { unit_ids: unitIds }); // ✅
  },

  // Yardımcı fonksiyon: Select için birim listesini formatla
  formatUnitsForSelect: (units: LaboratoryUnit[]): Array<{ value: string; label: string }> => {
    return units.map(unit => ({
      value: unit.unit_code,
      label: `${unit.unit_code} - ${unit.unit_name}`
    }));
  },

  // Yardımcı fonksiyon: Sadece unit_code'ları döndür
  getUnitCodesForSelect: (units: LaboratoryUnit[]): Array<{ value: string; label: string }> => {
    return units.map(unit => ({
      value: unit.unit_code,
      label: unit.unit_code
    }));
  }
};