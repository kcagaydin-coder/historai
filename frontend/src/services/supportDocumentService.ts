import api from './api';

export interface SupportDocument {
  id: number;
  support_id: number;
  tenant_id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  description?: string;
  created_at: string;
  support_title?: string;
}

export interface UploadSupportDocumentDTO {
  support_id: number;
  description?: string;
  file: File;
}

export const supportDocumentService = {
  // Belge yükle
  upload: async (data: UploadSupportDocumentDTO): Promise<SupportDocument> => {
    const formData = new FormData();
    formData.append('file', data.file);
    formData.append('support_id', data.support_id.toString());
    if (data.description) {
      formData.append('description', data.description);
    }

    const response = await api.post<{ data: SupportDocument }>(
      '/support-documents/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data;
  },

  // Destek talebine ait belgeleri getir
  getBySupportId: async (supportId: number): Promise<SupportDocument[]> => {
    const response = await api.get<{ data: SupportDocument[] }>(
      `/support-documents/support/${supportId}`
    );
    return response.data.data;
  },

  // Tüm belgeleri getir
  getAll: async (): Promise<SupportDocument[]> => {
    const response = await api.get<{ data: SupportDocument[] }>(
      '/support-documents'
    );
    return response.data.data;
  },

  // Belge indir
download: async (id: number): Promise<void> => {
    const response = await api.get(`/support-documents/download/${id}`, {
      responseType: 'blob',
    });
  
    // Content-Type'ı al
    const contentType = response.headers['content-type'];
    
    // Dosya adını header'dan al
    const contentDisposition = response.headers['content-disposition'];
    let fileName = 'document';
    
    if (contentDisposition) {
      const utf8Match = contentDisposition.match(/filename\*=UTF-8''(.+)/);
      if (utf8Match && utf8Match[1]) {
        fileName = decodeURIComponent(utf8Match[1]);
      } else {
        // Standart format
        const standardMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (standardMatch && standardMatch[1]) {
          fileName = standardMatch[1];
        }
      }
    }
  
    const blob = new Blob([response.data], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    
    // Cleanup
    setTimeout(() => {
      link.remove();
      window.URL.revokeObjectURL(url);
    }, 100);
  },

  // Belge sil
  delete: async (id: number): Promise<void> => {
    await api.delete(`/support-documents/${id}`);
  },
};