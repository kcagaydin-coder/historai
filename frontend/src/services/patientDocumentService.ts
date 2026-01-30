import api from './api';

// Belge türü
export interface PatientDocument {
  id: number;
  patient_id: number;
  name: string;
  type: 'image' | 'document';
  date: string;
  url: string;
  file_type: string;
  description?: string;
  file_size: number;
  uploaded_by: number;
  created_at: string;
  updated_at: string;
  uploader_name?: string;
}

// Belge yükleme için DTO
export interface UploadDocumentDTO {
  patient_id: number;
  name: string;
  description?: string;
  file: File;
}

// Tüm belgeleri getir (hasta ID'ye göre)
export const getDocumentsByPatient = async (patientId: number): Promise<PatientDocument[]> => {
  const response = await api.get(`/documents/patient/${patientId}`);
  return response.data.data;
};

// ID'ye göre belge getir
export const getDocumentById = async (id: number): Promise<PatientDocument> => {
  const response = await api.get(`/documents/${id}`);
  return response.data.data;
};

// Belge yükle
export const uploadDocument = async (documentData: UploadDocumentDTO): Promise<PatientDocument> => {
  const formData = new FormData();
  formData.append('patient_id', documentData.patient_id.toString());
  formData.append('name', documentData.name);
  if (documentData.description) {
    formData.append('description', documentData.description);
  }
  formData.append('file', documentData.file);

  const response = await api.post('/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data.data;
};

// Belge güncelle (sadece metadata)
export const updateDocument = async (
  id: number,
  updateData: { name?: string; description?: string }
): Promise<PatientDocument> => {
  const response = await api.put(`/documents/${id}`, updateData);
  return response.data.data;
};

// Belge sil
export const deleteDocument = async (id: number): Promise<any> => {
  const response = await api.delete(`/documents/${id}`);
  return response.data;
};

// Belge indir
export const downloadDocument = async (id: number): Promise<Blob> => {
  const response = await api.get(`/documents/${id}/view?download=true`, {
    responseType: 'blob',
  });
  return response.data;
};

// Belge görüntüle (blob olarak getir)
export const viewDocument = async (id: number): Promise<Blob> => {
  const response = await api.get(`/documents/${id}/view`, {
    responseType: 'blob',
  });
  return response.data;
};

// Belge URL'si oluştur (blob URL)
export const getDocumentUrl = async (document: PatientDocument): Promise<string> => {
  try {
    const blob = await viewDocument(document.id);
    const url = window.URL.createObjectURL(blob);
    return url;
  } catch (error) {
    console.error('Belge URL oluşturulurken hata:', error);
    throw error;
  }
};

export const patientDocumentService = {
  getByPatient: getDocumentsByPatient,
  getById: getDocumentById,
  upload: uploadDocument,
  update: updateDocument,
  delete: deleteDocument,
  download: downloadDocument,
  view: viewDocument,
  getUrl: getDocumentUrl,
};