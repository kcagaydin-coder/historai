import axios from 'axios';
import api from './api';



export interface Patient {
  id: number;
  first_name: string;
  last_name: string;
  phone_number: string;
  identity_number?: string;
  birth_date: string;
  birth_place?: string;
  sms_permission?: boolean | null;
  nationality?: string;
  protocol_number?: string;
  doctor_id?: number | null;
  patient_group?: string;
  important_note?: string;
  profession?: string;
  reference?: string;
  gender: 'male' | 'female' | 'other';
  blood_type?: string;
  face_shape?: string;
  patient_type?: string;
  health_type?: string;
  discount_percentage?: string;
  email?: string;
  created_at: string;
  updated_at: string;
  insurance_provider?: string;
  insurance_number?: string;
  title?: string;
  how_found?:string;
  referred_by_patient_id?: number;
  referred_by_patient?: {
    first_name: string;
    last_name: string;
    identity_number?: string;
  };

  // İlişkili veriler
  doctor?: {
    id: number;
    first_name: string;
    last_name: string;
  } | null;
  
  emergency_contact?: {
    id: number;
    patient_id: number;
    first_name: string;
    last_name: string;
    phone_number: string;
    relationship: string;
    created_at: string;
    updated_at: string;
  } | null;
  
  anamnesis?: {
    id: number;
    patient_id: number;
    current_treatment: boolean;
    current_medication?: string;
    has_disease: boolean;
    disease_details?: string;
    radiotherapy: boolean;
    bleeding_problem: boolean;
    drug_allergy: boolean;
    allergy_details?: string;
    other_medical_issues?: string;
    pregnancy_info?: string;
    bad_habits?: string;
    last_dental_visit?: string;
    allergies?: string;
    chronic_diseases?: string;
    bad_habits_details?: string;
    previous_dentist?: string;
    dental_complaint?: string;
    previoustreatments?: string;
    created_at: string;
    updated_at: string;
  } | null;
  
  contact_info?: {
    id: number;
    patient_id: number;
    secondary_phone: string;
    work_phone: string;
    fax: string;
    home_phone: string;
    email: string;
    home_address: string;
    city: string;
    district: string;
    neighborhood: string;
    work_address: string;
    created_at: string;
    updated_at: string;
  } | null;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  phone_number: string;
  identity_number: string;
  email?: string;
  birth_date?: string;
  birth_place?: string;
  gender: 'male' | 'female' | 'other';
  protocol_number?: string;
  doctor_id?: number | null;
  patient_group?: string;
  important_note?: string;
  profession?: string;
  reference?: string;
  face_shape?: string;
  patient_type?: string;
  health_type?: string;
  discount_percentage?: number;
  sms_permission?: boolean;
  nationality?: string;
  blood_type?: string;
  how_found?:string;
  title?:string;
  referred_by_patient_id?: number;
  height?:string;
  weight?:string;
  previoustreatments?:string

  // İletişim
  address?: string;
  city?: string;
  district?: string;
  neighborhood?: string;
  secondary_phone?: string;
  work_phone?: string;
  home_phone?: string;
  fax?: string;
  work_address?: string;

  // Anamnez
  current_treatment?: boolean;
  current_medication?: string;
  has_disease?: boolean;
  disease_details?: string;
  radiotherapy?: boolean;
  bleeding_problem?: boolean;
  drug_allergy?: boolean;
  allergy_details?: string;
  other_medical_issues?: string;
  pregnancy_info?: string;
  bad_habits?: string;
  has_dental_history?: boolean;
  previous_dentist?: string;
  last_dental_visit?: string | null;
  dental_complaint?: string;

  // Acil durum
  emergency_contact_name?: string;
  emergency_contact_last_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;

  // Sigorta ve ek bilgiler
  insurance_provider?: string;
  insurance_number?: string;
  notes?: string;
  agrees_to_terms?: boolean;
  
  send_anamnesis_link?:string;
}

export interface PatientUpdate {
  patient?: {
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    email?: string;
    birth_date?: string | null;
    gender?: "male" | "female" | "other" | "";
    important_note?: string;
    blood_type?: string; // <-- ekledik
    identity_number?: string; // <-- ekledik
    insurance_provider?:string;
    insurance_number?:string;
    how_found?:string;
    title?:string;
    referred_by_patient_id?: number;
    height?:string;
    weight?:string;
  };
  contact_info?: {
    home_address?: string;
    email?: string;
    city?: string;
  };
  anamnesis?: {
    current_medication?: string;
    disease_details?: string;
    allergy_details?: string;
    last_dental_visit?: string | null;
    previous_dentist?:string;
    bad_habits?: string;
    bad_habits_details?: string;
    dental_complaint?: string;
    previoustreatments?:string;
  };
  emergency_contact?: {
    first_name?: string;
    phone_number?: string;
  };
}

export interface PatientOption extends Patient {
  value: string;
  label: string;
  search: string;
}


export interface PatientNote {
  id: number;
  patient_id: number;
  created_by: number;
  note: string;
  created_at: string;
  creator_name?: string;
}

export interface PatientsResponse {
  success: boolean;
  data: {
    patients: Patient[];
    total: number;
    page: number;
    limit: number;
  };
}

export interface EditPatientFormData {
  // Temel bilgiler
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  identity_number: string;
  birth_date: Date | null;
  gender: 'male' | 'female' | 'other' | '';
  blood_type: string;
  important_note: string;
  insurance_provider?: string;
  insurance_number?: string;
  title?: string;
  how_found?: string;
  referred_by_patient_id?: string;
  height?: string;
  weight?: string;

  // İletişim bilgileri
  home_address: string;
  city: string;

  // Acil durum iletişim
  emergency_contact_first_name: string;
  emergency_contact_phone: string;

  // Anamnez bilgileri
  current_medication: string[];
  disease_details: string;
  allergy_details: string;
  last_dental_visit: Date | null;
  previous_dentist: string;
  dental_complaint: string;
  previoustreatments?: string;

  // MultiSelect alanları
  allergies: string[];
  chronicDiseases: string[];
  bad_habits: string[];
  bad_habits_details?: string;
  hasDentalHistory: boolean;
  previousDentist?: string;
}


const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

export const patientService = {
  getAllPatients: async (): Promise<Patient[]> => {
    try {
      const response = await api.get(`${API_URL}/patients`);
      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Hastalar getirilirken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  getPatientById: async (id: number): Promise<Patient> => {
    try {
      const response = await api.get(`${API_URL}/patients/${id}`);
      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Hasta getirilirken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  searchPatients: async (query: string): Promise<Patient[]> => {
    try {
      const response = await api.get(`${API_URL}/patients/search?q=${query}`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Hasta araması yapılırken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  createPatient: async (patientData: PatientCreate): Promise<Patient> => {
    try {
      const response = await api.post(`${API_URL}/patients`, patientData);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Hasta oluşturulurken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  updatePatient: async (id: number, patientData: PatientUpdate): Promise<Patient> => {
    try {
      const response = await api.put(`${API_URL}/patients/${id}`, patientData);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Hasta güncellenirken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  deletePatient: async (id: number): Promise<void> => {
    try {
      await api.delete(`${API_URL}/patients/${id}`);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Hasta silinirken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  getDropdownOptions: async (): Promise<{ id: number; category: string; value: string; label: string }[]> => {
    try {
      const response = await api.get(`${API_URL}/patients/dropdown-options`);
      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Dropdown seçenekleri getirilirken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },
  getPatientNotes: async (patientId: number): Promise<PatientNote[]> => {
    try {
      const response = await api.get(`${API_URL}/patients/${patientId}/notes`);
      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Notlar getirilirken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  addPatientNote: async (patientId: number, note: string): Promise<PatientNote> => {
    try {
      const response = await api.post(`${API_URL}/patients/${patientId}/notes`, { note });
      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Not eklenirken bir hata oluştu');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },
    // getPatients metodunu da kontrol edin
    getPatients: async (params: { 
      page?: number; 
      limit?: number; 
      search?: string 
    }): Promise<{ patients: Patient[]; total: number; page: number; limit: number }> => {
      try {
        const response = await api.get<PatientsResponse>(`${API_URL}/patients`, { params });
        return response.data.data;
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          throw new Error(error.response.data.message || 'Hastalar getirilirken bir hata oluştu');
        }
        throw new Error('Sunucuya bağlanırken bir hata oluştu');
      }
    },
};

// Bugün doğan hastaları getir
export const getBirthdayPatients = async (): Promise<Patient[]> => {
  const response = await api.get(`${API_URL}/patients/birthdays`);
  return response.data.data;
};

// Kontrol tarihi geçen hastaları getir
export const getOverduePatients = async (): Promise<Patient[]> => {
  const response = await api.get(`${API_URL}/patients/overdue`);
  return response.data.data;
}; 

// Doğum Günü Hesaplamaları İçeren Genişletilmiş Tip
export interface BirthdayPatient extends Patient {
  daysUntilBirthday: number;
  upcomingAge: number;
  birthdayDate: Date;
  isToday: boolean;
}