import api from './api';

// Randevu türü
export interface Appointment {
  id: number;
  patient_id?: number;
  patient_name?: string;        // Hızlı randevu için
  phone_number?: string;         // Hızlı randevu için
  is_quick_appointment?: boolean; // Hızlı randevu flag
  doctor_id: number;
  appointment_type: string;
  appointment_date: string;
  duration: number;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
  patient_first_name?: string;
  patient_last_name?: string;
  patient_phone?: string;
  patient_identity_number?: string;
  doctor_first_name?: string;
  doctor_last_name?: string;
  patient_condition: string;
  tooth_count?: number;
  tooth_number?: string;
}

// Normal randevu için DTO
export interface CreateAppointmentDTO {
  patient_id: number;
  doctor_id: number;
  appointment_type: string;
  appointment_date: string;
  duration: number;
  status: string;
  notes?: string;
  patient_condition: string;
  tooth_count?: number;
  tooth_number?: string;
}

// Hızlı randevu için DTO
export interface CreateQuickAppointmentDTO {
  first_name: string;
  last_name: string;
  identity_number: string;
  phone_number: string;
  doctor_id: number;
  appointment_type: string;
  appointment_date: string;
}

// Tüm randevuları getir
export const getAllAppointments = async (): Promise<Appointment[]> => {
  const response = await api.get('/appointments');
  return response.data.data;
};

// ID'ye göre randevu getir
export const getAppointmentById = async (id: number): Promise<Appointment> => {
  const response = await api.get(`/appointments/${id}`);
  return response.data.data;
};

// Doktora göre randevuları getir
export const getAppointmentsByDoctor = async (doctorId: number): Promise<Appointment[]> => {
  const response = await api.get(`/appointments/doctor/${doctorId}`);
  return response.data.data;
};

// Hastaya göre randevuları getir
export const getAppointmentsByPatient = async (patientId: number): Promise<Appointment[]> => {
  const response = await api.get(`/appointments/patient/${patientId}`);
  return response.data.data;
};

// Tarih aralığına göre randevuları getir
export const getAppointmentsByDateRange = async (startDate: string, endDate: string): Promise<Appointment[]> => {
  const response = await api.get(`/appointments/range?start_date=${startDate}&end_date=${endDate}`);
  return response.data.data;
};

// Normal randevu oluştur (mevcut hasta için)
export const createAppointment = async (
  appointmentData: CreateAppointmentDTO
): Promise<Appointment> => {
  const response = await api.post('/appointments', appointmentData);
  return response.data.data;
};

//  Hızlı randevu oluştur (yeni hasta + randevu)
export const createQuickAppointment = async (
  quickAppointmentData: CreateQuickAppointmentDTO
): Promise<Appointment> => {
  const response = await api.post('/appointments/quick', quickAppointmentData);
  return response.data.data;
};

// Randevu güncelle
export const updateAppointment = async (id: number, appointmentData: Partial<Appointment>): Promise<Appointment> => {
  const response = await api.put(`/appointments/${id}`, appointmentData);
  return response.data.data;
};

// Randevu durumunu güncelle
export const updateAppointmentStatus = async (id: number, status: string): Promise<Appointment> => {
  const response = await api.patch(`/appointments/${id}/status`, { status });
  return response.data.data;
};

// Randevu sil
export const deleteAppointment = async (id: number): Promise<any> => {
  const response = await api.delete(`/appointments/${id}`);
  return response.data;
};

// Bugün randevusu olan hastaları getir
export const getTodaysAppointments = async (): Promise<Appointment[]> => {
  const response = await api.get('/appointments/today');
  return response.data.data;
}; 

export const treatmentTypeService = {
  getAll: async () => {
    const response = await api.get('/treatments/types');
    return response.data.data;
  },
  create: async (data: any) => {
    const response = await api.post('/treatments/types', data);
    return response.data.data;
  },
  update: async (id: number, data: any) => {
    const response = await api.put(`/treatments/types/${id}`, data);
    return response.data.data;
  },
  delete: async (id: number) => {
    const response = await api.delete(`/treatments/types/${id}`);
    return response.data;
  }
};