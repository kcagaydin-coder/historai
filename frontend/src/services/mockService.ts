import { Patient, PatientCreate, PatientUpdate } from './patientService';

// Mock hasta verileri - yeni Patient interface'ine uygun
export const mockPatients: Patient[] = [
  {
    id: 12345,
    first_name: "Ahmet",
    last_name: "Yılmaz",
    email: "ahmet.yilmazoglu@gmail.com",
    phone_number: "05551234567",
    birth_date: "1985-07-15",
    gender: "male",
    created_at: "2023-05-10T09:00:00.000Z",
    updated_at: "2023-11-22T14:30:00.000Z",
    // İlişkili veriler
    contact_info: {
      id: 1,
      patient_id: 12345,
      secondary_phone: "",
      work_phone: "",
      fax: "",
      home_phone: "",
      email: "ahmet.yilmazoglu@gmail.com",
      home_address: "Bahçelievler Mah. Çiçek Sok. No:42 D:5, Kadıköy/İstanbul",
      city: "İstanbul",
      district: "Kadıköy",
      neighborhood: "Bahçelievler",
      work_address: "",
      created_at: "2023-05-10T09:00:00.000Z",
      updated_at: "2023-11-22T14:30:00.000Z"
    },
    anamnesis: {
      id: 1,
      patient_id: 12345,
      current_treatment: true,
      current_medication: "Hipertansiyon ilacı",
      has_disease: true,
      disease_details: "Hipertansiyon (kontrol altında)",
      radiotherapy: false,
      bleeding_problem: false,
      drug_allergy: true,
      allergy_details: "Penisilin, Lateks",
      other_medical_issues: "",
      pregnancy_info: "",
      bad_habits: "",
      last_dental_visit: undefined,
      created_at: "2023-05-10T09:00:00.000Z",
      updated_at: "2023-11-22T14:30:00.000Z"
    },
    emergency_contact: {
      id: 1,
      patient_id: 12345,
      first_name: "Fatma",
      last_name: "Yılmaz",
      phone_number: "05551111111",
      relationship: "Eşi",
      created_at: "2023-05-10T09:00:00.000Z",
      updated_at: "2023-11-22T14:30:00.000Z"
    },
  },
  {
    id: 12346,
    first_name: "Ayşe",
    last_name: "Demir",
    email: "ayse.demir@gmail.com",
    phone_number: "05559876543",
    birth_date: "1990-03-25",
    gender: "female",
    created_at: "2023-06-21T10:15:00.000Z",
    updated_at: "2023-10-18T11:45:00.000Z",
    contact_info: {
      id: 2,
      patient_id: 12346,
      secondary_phone: "",
      work_phone: "",
      fax: "",
      home_phone: "",
      email: "ayse.demir@gmail.com",
      home_address: "Atatürk Cad. Gül Sok. No:15 D:3, Beşiktaş/İstanbul",
      city: "İstanbul",
      district: "Beşiktaş",
      neighborhood: "",
      work_address: "",
      created_at: "2023-06-21T10:15:00.000Z",
      updated_at: "2023-10-18T11:45:00.000Z"
    },
    anamnesis: {
      id: 2,
      patient_id: 12346,
      current_treatment: false,
      current_medication: "",
      has_disease: true,
      disease_details: "Alerjik rinit",
      radiotherapy: false,
      bleeding_problem: false,
      drug_allergy: true,
      allergy_details: "Aspirin",
      other_medical_issues: "",
      pregnancy_info: "",
      bad_habits: "",
      last_dental_visit: undefined,
      created_at: "2023-06-21T10:15:00.000Z",
      updated_at: "2023-10-18T11:45:00.000Z"
    },
    emergency_contact: null,
  },
  {
    id: 12347,
    first_name: "Mehmet",
    last_name: "Kaya",
    email: "mehmet.kaya@gmail.com",
    phone_number: "05554567890",
    birth_date: "1975-11-12",
    gender: "male",
    created_at: "2023-07-05T13:30:00.000Z",
    updated_at: "2023-09-28T15:20:00.000Z",
    contact_info: {
      id: 3,
      patient_id: 12347,
      secondary_phone: "",
      work_phone: "",
      fax: "",
      home_phone: "",
      email: "mehmet.kaya@gmail.com",
      home_address: "Cumhuriyet Mah. Lale Sok. No:7, Şişli/İstanbul",
      city: "İstanbul",
      district: "Şişli",
      neighborhood: "Cumhuriyet",
      work_address: "",
      created_at: "2023-07-05T13:30:00.000Z",
      updated_at: "2023-09-28T15:20:00.000Z"
    },
    anamnesis: {
      id: 3,
      patient_id: 12347,
      current_treatment: true,
      current_medication: "Metformin",
      has_disease: true,
      disease_details: "Diyabet tip 2",
      radiotherapy: false,
      bleeding_problem: false,
      drug_allergy: false,
      allergy_details: "",
      other_medical_issues: "",
      pregnancy_info: "",
      bad_habits: "",
      last_dental_visit: undefined,
      created_at: "2023-07-05T13:30:00.000Z",
      updated_at: "2023-09-28T15:20:00.000Z"
    },
    emergency_contact: null,
  }
];

// Mock servis fonksiyonları
export const mockPatientService = {
  getAllPatients: (): Promise<Patient[]> => Promise.resolve(mockPatients),

  getPatientById: (id: number): Promise<Patient> => {
    const patient = mockPatients.find(p => p.id === id);
    return patient ? Promise.resolve(patient) : Promise.reject(new Error('Hasta bulunamadı'));
  },

  searchPatients: (query: string): Promise<Patient[]> => {
    const lowercasedQuery = query.toLowerCase();
    const filtered = mockPatients.filter(
      (patient) =>
        patient.first_name.toLowerCase().includes(lowercasedQuery) ||
        patient.last_name.toLowerCase().includes(lowercasedQuery) ||
        (patient.email?.toLowerCase() ?? '').includes(lowercasedQuery) ||
        patient.phone_number.includes(query)
    );
    return Promise.resolve(filtered);
  },

  createPatient: (patientData: any): Promise<Patient> => {
    const newId = Math.max(...mockPatients.map(p => p.id)) + 1;
    const now = new Date().toISOString();

    let gender: 'male' | 'female' | 'other' = 'other';
    if (typeof patientData.gender === 'string') {
      if (patientData.gender === 'erkek' || patientData.gender === 'male') gender = 'male';
      else if (patientData.gender === 'kadın' || patientData.gender === 'female') gender = 'female';
    }

    const newPatient: Patient = {
      id: newId,
      first_name: patientData.first_name,
      last_name: patientData.last_name,
      email: patientData.email,
      phone_number: patientData.phone_number,
      birth_date: patientData.birth_date,
      gender,
      created_at: now,
      updated_at: now,
      // Yeni yapıya uygun isteğe bağlı alanlar
      contact_info: patientData.address ? {
        id: newId,
        patient_id: newId,
        secondary_phone: "",
        work_phone: "",
        fax: "",
        home_phone: "",
        email: patientData.email || "",
        home_address: patientData.address || "",
        city: "",
        district: "",
        neighborhood: "",
        work_address: "",
        created_at: now,
        updated_at: now
      } : null,
      anamnesis: patientData.medical_history ? {
        id: newId,
        patient_id: newId,
        current_treatment: false,
        current_medication: patientData.medical_history || "",
        has_disease: false,
        disease_details: "",
        radiotherapy: false,
        bleeding_problem: false,
        drug_allergy: false,
        allergy_details: patientData.allergies || "",
        other_medical_issues: "",
        pregnancy_info: "",
        bad_habits: "",
        last_dental_visit: undefined,
        created_at: now,
        updated_at: now
      } : null,
      emergency_contact: null,
    };

    mockPatients.push(newPatient);
    return Promise.resolve(newPatient);
  },

  updatePatient: (id: number, patientData: PatientUpdate): Promise<Patient> => {
    const index = mockPatients.findIndex(p => p.id === id);
    if (index === -1) return Promise.reject(new Error('Hasta bulunamadı'));

    const currentPatient = mockPatients[index];
    const now = new Date().toISOString();

    // Ana hasta bilgilerini güncelle
    if (patientData.patient) {
      Object.keys(patientData.patient).forEach(key => {
        if (patientData.patient && patientData.patient[key as keyof typeof patientData.patient] !== undefined) {
          (currentPatient as any)[key] = patientData.patient[key as keyof typeof patientData.patient];
        }
      });
    }

    // İletişim bilgilerini güncelle
    if (patientData.contact_info) {
      if (currentPatient.contact_info) {
        Object.assign(currentPatient.contact_info, patientData.contact_info, { updated_at: now });
      } else {
        currentPatient.contact_info = {
          id: id,
          patient_id: id,
          secondary_phone: "",
          work_phone: "",
          fax: "",
          home_phone: "",
          email: patientData.contact_info.email || "",
          home_address: patientData.contact_info.home_address || "",
          city: "",
          district: "",
          neighborhood: "",
          work_address: "",
          created_at: now,
          updated_at: now
        };
      }
    }

    // Anamnez bilgilerini güncelle
    if (patientData.anamnesis) {
      if (currentPatient.anamnesis) {
        Object.assign(currentPatient.anamnesis, patientData.anamnesis, { updated_at: now });
      } else {
        currentPatient.anamnesis = {
          id: id,
          patient_id: id,
          current_treatment: false,
          current_medication: patientData.anamnesis.current_medication || "",
          has_disease: false,
          disease_details: "",
          radiotherapy: false,
          bleeding_problem: false,
          drug_allergy: false,
          allergy_details: "",
          other_medical_issues: "",
          pregnancy_info: "",
          bad_habits: "",
          last_dental_visit: undefined,
          created_at: now,
          updated_at: now
        };
      }
    }

    // Acil durum kişisini güncelle
    if (patientData.emergency_contact) {
      if (currentPatient.emergency_contact) {
        Object.assign(currentPatient.emergency_contact, patientData.emergency_contact, { updated_at: now });
      } else {
        currentPatient.emergency_contact = {
          id: id,
          patient_id: id,
          first_name: patientData.emergency_contact.first_name || "",
          last_name: "",
          phone_number: patientData.emergency_contact.phone_number || "",
          relationship: "",
          created_at: now,
          updated_at: now
        };
      }
    }

    currentPatient.updated_at = now;
    mockPatients[index] = currentPatient;
    return Promise.resolve(currentPatient);
  },

  deletePatient: (id: number): Promise<void> => {
    const index = mockPatients.findIndex(p => p.id === id);
    if (index === -1) return Promise.reject(new Error('Hasta bulunamadı'));

    mockPatients.splice(index, 1);
    return Promise.resolve();
  }
};

export default mockPatientService;