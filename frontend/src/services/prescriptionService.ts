import api from './api';

// Type definitions
export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  otherName?: string;
  form?: string;
  box_count?: number;
  usage_frequency_code?: string;
}

export interface Prescription {
  id: number;
  patient_name: string;
  patient_id?: number | null;
  doctor_name: string;
  doctor_id?: number | null;
  diagnosis?: string | null;
  medications: Medication[];
  notes?: string | null;
  prescription_date: string;
  status: "active" | "completed" | "cancelled";
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PrescriptionCreate {
  patient_name: string;
  patient_id?: number;
  doctor_name: string;
  doctor_id?: number;
  diagnosis?: string;
  medications?: Medication[];
  notes?: string;
  prescription_date?: string;
  status?: "active" | "completed" | "cancelled";
  created_by?: string;
}

export interface PrescriptionUpdate {
  patient_name?: string;
  patient_id?: number;
  doctor_name?: string;
  doctor_id?: number;
  diagnosis?: string;
  medications?: Medication[];
  notes?: string;
  prescription_date?: string;
  status?: "active" | "completed" | "cancelled";
}

export interface Doctor {
  id: number;
  full_name: string;
  email: string;
  phone_number: string;
}

export interface Patient {
  id: number;
  full_name: string;
  protocol_number?: string;
  identity_number?: string;
  phone_number: string;
  height?:string;
  weight?:string;
}

export interface MedicationOption {
  value: string;
  label: string;
}

export interface DosageTable {
  id: number;
  medication_name: string;
  dosage_type: 'weight-based' | 'age-based' | 'fixed';
  min_dose?: number;
  max_dose?: number;
  unit: string;
  min_age?: number;
  max_age?: number;
  min_weight?: number;
  max_weight?: number;
  frequencies: string[];
  default_frequency: string;
  duration: string;
  notes?: string;
  contraindications?: string;
  warnings?: string;
  age_ranges?: AgeRange[];
}

export interface AgeRange {
  id?: number;
  age_min: number;
  age_max?: number;
  dose: number;
  max_daily_dose?: number;
  frequency: string;
  notes?: string;
}

export interface DosageCalculation {
  medication: string;
  patient_info: {
    weight: number;
    age?: number;
    height?: number;
  };
  calculation: {
    type: string;
    dose?: string;
    min_dose?: string;
    recommended_dose?: string;
    max_dose?: string;
    max_daily_dose?: string;
    frequency: string;
    frequencies?: string[];
    duration: string;
    notes?: string;
    age_range?: string;
    calculation_base?: string;
  };
  contraindications?: string;
  warnings?: string;
}

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5001/api";

export const prescriptionService = {
  getAllPrescriptions: async (): Promise<Prescription[]> => {
    const res = await api.get(`${API_URL}/prescriptions`);
    return res.data.data;
  },

  getPrescriptionById: async (id: number): Promise<Prescription> => {
    const res = await api.get(`${API_URL}/prescriptions/${id}`);
    return res.data.data;
  },

  getPrescriptionsByPatientId: async (patientId: number): Promise<Prescription[]> => {
    const res = await api.get(`${API_URL}/prescriptions/by-patient/${patientId}`);
    return res.data.data;
  },

  createPrescription: async (data: PrescriptionCreate): Promise<Prescription> => {
    const res = await api.post(`${API_URL}/prescriptions`, data);
    return res.data.data;
  },

  updatePrescription: async (id: number, data: PrescriptionUpdate): Promise<Prescription> => {
    const res = await api.put(`${API_URL}/prescriptions/${id}`, data);
    return res.data.data;
  },

  deletePrescription: async (id: number): Promise<void> => {
    await api.delete(`${API_URL}/prescriptions/${id}`);
  },

  getDoctors: async (): Promise<Doctor[]> => {
    const res = await api.get(`${API_URL}/prescriptions/doctors`);
    return res.data.data;
  },

  getPatients: async (): Promise<Patient[]> => {
    const res = await api.get(`${API_URL}/prescriptions/patients`);
    return res.data.data;
  },

  getMedications: async (): Promise<MedicationOption[]> => {
    const res = await api.get(`${API_URL}/prescriptions/medications`);
    return res.data.data;
  },
    // Doz tablosu metodları
    getDosageTables: async (): Promise<DosageTable[]> => {
      const response = await api.get(`${API_URL}/dosage-tables`);
      return response.data.data;
    },
  
    getDosageTableByMedication: async (medicationName: string): Promise<DosageTable | null> => {
      try {
        const response = await api.get(`/api/dosage-tables/medication/${encodeURIComponent(medicationName)}`);
        return response.data.data;
      } catch (error: any) {
        if (error.response?.status === 404) {
          return null;
        }
        throw error;
      }
    },
  
    calculateDosage: async (data: {
      medication_name: string;
      weight: number;
      age?: number;
      height?: number;
    }): Promise<DosageCalculation> => {
      const response = await api.post(`${API_URL}/dosage-tables/calculate`, data);
      return response.data.data;
    },
};