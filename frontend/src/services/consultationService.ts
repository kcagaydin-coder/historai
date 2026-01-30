import api from './api';

// Type Definitions
export interface ConsultationRequest {
  id: number;
  patient_id: number;
  from_doctor_id: number;
  to_doctor_id: number;
  consultation_type: 'internal' | 'external';
  template_id: string;
  template_name: string;
  from_specialty?: string;
  to_specialty?: string;
  content: string;
  status: 'pending' | 'responded' | 'cancelled' | 'completed';
  response?: string;
  response_date?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  notes?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  patient_first_name?: string;
  patient_last_name?: string;
  patient_tc?: string;
  from_doctor_first_name?: string;
  from_doctor_last_name?: string;
  to_doctor_first_name?: string;
  to_doctor_last_name?: string;
  direction: 'sent' | 'received';
}

export interface ConsultationRequestCreate {
  patient_id: number;
  to_doctor_id: number;
  consultation_type: 'internal' | 'external';
  template_id: string;
  template_name: string;
  from_specialty?: string;
  to_specialty?: string;
  content: string;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  notes?: string;
}

export interface ConsultationRequestUpdate {
  status?: 'pending' | 'responded' | 'cancelled' | 'completed';
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  notes?: string;
  content?: string;
}

export interface ConsultationResponse {
  response: string;
}

export interface ExternalDoctor {
  id: number;
  title?: string;
  first_name: string;
  last_name: string;
  specialty: string;
  hospital?: string;
  department?: string;
  phone?: string;
  email?: string;
  is_active: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ExternalDoctorCreate {
  title?: string;
  first_name: string;
  last_name: string;
  specialty: string;
  hospital?: string;
  department?: string;
  phone?: string;
  email?: string;
  notes?: string;
}

export interface ExternalDoctorUpdate {
  title?: string;
  first_name?: string;
  last_name?: string;
  specialty?: string;
  hospital?: string;
  department?: string;
  phone?: string;
  email?: string;
  is_active?: boolean;
  notes?: string;
}

export interface ConsultationStatistics {
  total: number;
  pending: number;
  responded: number;
  completed: number;
  cancelled: number;
  internal: number;
  external: number;
}

export interface MyConsultations {
  sent: ConsultationRequest[];
  received: ConsultationRequest[];
  total: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  count?: number;
}

// Type Definitions
export interface TemplateField {
    key: string;
    label: string;
    type: string;
    placeholder?: string;
  }
  
export interface ConsultationTemplate {
    id: string;
    name: string;
    from: string;
    to: string;
    template: string;
    fields: TemplateField[];
  }
  
export interface Doctor {
    id: number;
    first_name: string;
    last_name: string;
    specialty: string;
    role: string;
    type: 'internal' | 'external';
  }
  
export interface Patient {
    id: number;
    first_name: string;
    last_name: string;
    identity_number: string;
  }
  
export type FormDataType = Record<string, string>;

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

export const consultationService = {
  // Tüm konsültasyonları getir
  getAllConsultations: async (): Promise<ConsultationRequest[]> => {
    try {
      const response = await api.get<ApiResponse<ConsultationRequest[]>>(
        `${API_URL}/consultation-requests`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get all consultations error:', error);
      throw error;
    }
  },

  // Giriş yapan kullanıcının konsültasyonları
  getMyConsultations: async (): Promise<MyConsultations> => {
    try {
      const response = await api.get<ApiResponse<MyConsultations>>(
        `${API_URL}/consultation-requests/my`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get my consultations error:', error);
      throw error;
    }
  },

  // ID'ye göre konsültasyon getir
  getConsultationById: async (id: number): Promise<ConsultationRequest> => {
    try {
      const response = await api.get<ApiResponse<ConsultationRequest>>(
        `${API_URL}/consultation-requests/${id}`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get consultation by ID error:', error);
      throw error;
    }
  },

  // Hastaya göre konsültasyonlar
  getConsultationsByPatient: async (patientId: number): Promise<ConsultationRequest[]> => {
    try {
      const response = await api.get<ApiResponse<ConsultationRequest[]>>(
        `${API_URL}/consultation-requests/patient/${patientId}`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get consultations by patient error:', error);
      throw error;
    }
  },

  // Gönderen doktora göre
  getConsultationsByFromDoctor: async (doctorId: number): Promise<ConsultationRequest[]> => {
    try {
      const response = await api.get<ApiResponse<ConsultationRequest[]>>(
        `${API_URL}/consultation-requests/from-doctor/${doctorId}`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get consultations by from doctor error:', error);
      throw error;
    }
  },

  // Alıcı doktora göre
  getConsultationsByToDoctor: async (doctorId: number): Promise<ConsultationRequest[]> => {
    try {
      const response = await api.get<ApiResponse<ConsultationRequest[]>>(
        `${API_URL}/consultation-requests/to-doctor/${doctorId}`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get consultations by to doctor error:', error);
      throw error;
    }
  },

  // Duruma göre
  getConsultationsByStatus: async (
    status: 'pending' | 'responded' | 'cancelled' | 'completed'
  ): Promise<ConsultationRequest[]> => {
    try {
      const response = await api.get<ApiResponse<ConsultationRequest[]>>(
        `${API_URL}/consultation-requests/status/${status}`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get consultations by status error:', error);
      throw error;
    }
  },

  // Yeni konsültasyon oluştur
  createConsultation: async (
    consultationData: ConsultationRequestCreate
  ): Promise<ConsultationRequest> => {
    try {
      const response = await api.post<ApiResponse<ConsultationRequest>>(
        `${API_URL}/consultation-requests`,
        consultationData
      );
      return response.data.data;
    } catch (error) {
      console.error('Create consultation error:', error);
      throw error;
    }
  },

  // Konsültasyon güncelle
  updateConsultation: async (
    id: number,
    consultationData: ConsultationRequestUpdate
  ): Promise<ConsultationRequest> => {
    try {
      const response = await api.put<ApiResponse<ConsultationRequest>>(
        `${API_URL}/consultation-requests/${id}`,
        consultationData
      );
      return response.data.data;
    } catch (error) {
      console.error('Update consultation error:', error);
      throw error;
    }
  },

  // Konsültasyona yanıt ver
  respondToConsultation: async (
    id: number,
    response: string
  ): Promise<ConsultationRequest> => {
    try {
      const result = await api.post<ApiResponse<ConsultationRequest>>(
        `${API_URL}/consultation-requests/${id}/respond`,
        { response }
      );
      return result.data.data;
    } catch (error) {
      console.error('Respond to consultation error:', error);
      throw error;
    }
  },

  // Konsültasyon sil
  deleteConsultation: async (id: number): Promise<void> => {
    try {
      await api.delete(`${API_URL}/consultation-requests/${id}`);
    } catch (error) {
      console.error('Delete consultation error:', error);
      throw error;
    }
  },

  // İstatistikler
  getConsultationStats: async (
    doctorId?: number | null
  ): Promise<ConsultationStatistics> => {
    try {
      const url = doctorId
        ? `${API_URL}/consultation-requests/stats?doctor_id=${doctorId}`
        : `${API_URL}/consultation-requests/stats`;
      const response = await api.get<ApiResponse<ConsultationStatistics>>(url);
      return response.data.data;
    } catch (error) {
      console.error('Get consultation stats error:', error);
      throw error;
    }
  },

  // Dış hekim işlemleri
  getAllExternalDoctors: async (): Promise<ExternalDoctor[]> => {
    try {
      const response = await api.get<ApiResponse<ExternalDoctor[]>>(
        `${API_URL}/consultation-requests/external-doctors`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get external doctors error:', error);
      throw error;
    }
  },

  getExternalDoctorsBySpecialty: async (specialty: string): Promise<ExternalDoctor[]> => {
    try {
      const response = await api.get<ApiResponse<ExternalDoctor[]>>(
        `${API_URL}/consultation-requests/external-doctors/specialty/${specialty}`
      );
      return response.data.data;
    } catch (error) {
      console.error('Get external doctors by specialty error:', error);
      throw error;
    }
  },

  createExternalDoctor: async (
    doctorData: ExternalDoctorCreate
  ): Promise<ExternalDoctor> => {
    try {
      const response = await api.post<ApiResponse<ExternalDoctor>>(
        `${API_URL}/consultation-requests/external-doctors`,
        doctorData
      );
      return response.data.data;
    } catch (error) {
      console.error('Create external doctor error:', error);
      throw error;
    }
  },

  updateExternalDoctor: async (
    id: number,
    doctorData: ExternalDoctorUpdate
  ): Promise<ExternalDoctor> => {
    try {
      const response = await api.put<ApiResponse<ExternalDoctor>>(
        `${API_URL}/consultation-requests/external-doctors/${id}`,
        doctorData
      );
      return response.data.data;
    } catch (error) {
      console.error('Update external doctor error:', error);
      throw error;
    }
  },

  deleteExternalDoctor: async (id: number): Promise<void> => {
    try {
      await api.delete(`${API_URL}/consultation-requests/external-doctors/${id}`);
    } catch (error) {
      console.error('Delete external doctor error:', error);
      throw error;
    }
  },

  // Yardımcı fonksiyon: Select için dış hekimleri formatla
  formatExternalDoctorsForSelect: (
    doctors: ExternalDoctor[]
  ): Array<{ value: string; label: string }> => {
    return doctors.map(doctor => ({
      value: doctor.id.toString(),
      label: `${doctor.title || ''} ${doctor.first_name} ${doctor.last_name} - ${doctor.specialty}`
    }));
  }
};

export default consultationService;