import api from './api';

export interface Support {
  id: number;
  title: string;
  content: string;
  category?: string | null;
  status: "open" | "closed";
  priority: "low" | "medium" | "high";
  assigned_to: string;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  replies?: SupportReply[]; 
}

export interface SupportCreate {
  title: string;
  content: string;
  category?: string;
  status?: "open" | "closed";
  priority?: "low" | "medium" | "high" |"critical";
  assigned_to?: string;
  created_by?: string;
}

export interface SupportUpdate {
  title?: string;
  content?: string;
  category?: string;
  status?: "open" | "closed";
  priority?: "low" | "medium" | "high" |"critical";
  assigned_to?: string;
  created_by?: string;
  replies?: SupportReply[]; 
}
export interface SupportReply {
  id: number;
  message: string;
  created_by: string;
  created_at: string;
}

  // Type definitions
  export interface DocumentationSection {
    title: string;
    content: string;
    icon?: React.ReactNode;
  }

  export interface DocumentationContent {
    title: string;
    description: string;
    sections: DocumentationSection[];
  }

  export type DocumentationCategories = {
    [key: string]: DocumentationContent;
  };

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5001/api";

export const supportService = {
  getAllSupports: async (): Promise<Support[]> => {
    const res = await api.get(`${API_URL}/supports`);
    return res.data.data;
  },
  getSupportById: async (id: number): Promise<Support> => {
    const res = await api.get(`${API_URL}/supports/${id}`);
    return res.data.data;
  },
  createSupport: async (data: SupportCreate): Promise<Support> => {
    const res = await api.post(`${API_URL}/supports`, data);
    return res.data.data;
  },
  updateSupport: async (id: number, data: SupportUpdate): Promise<Support> => {
    const res = await api.put(`${API_URL}/supports/${id}`, data);
    return res.data.data;
  },
  deleteSupport: async (id: number): Promise<void> => {
    await api.delete(`${API_URL}/supports/${id}`);
  },
  getAllFaqs: async () => {
    const res = await api.get(`${API_URL}/supports/faqs`);
    return res.data.data;    
  },
  deleteFaq: async (id: number): Promise<void> => {
    await api.delete(`${API_URL}/supports/faqs/${id}`);
  },
  getSupportCategories: async (): Promise<{ id: number; name: string }[]> => {
    const res = await api.get(`${API_URL}/supports/categories`);
    return res.data.data; // backend'den dönen kategori listesi
  },
  getSupportAssignees: async (): Promise<{ id: number; full_name: string; role: string }[]> => {
    const res = await api.get(`${API_URL}/supports/assignees`);
    return res.data.data;
  },
};