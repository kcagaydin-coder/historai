import api from './api';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

export interface NotificationSettings {
  appointment_reminder_enabled: boolean;
  appointment_reminder_hours: number;
  missed_appointment_enabled: boolean;
  birthday_notification_enabled: boolean;
  treatment_reminder_enabled: boolean;
  treatment_reminder_hours: number;
  promotions_enabled: boolean;
  send_email: boolean;
  send_sms: boolean;
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  smtp_from_email?: string;
  smtp_from_name?: string;
  smtp_use_ssl?: boolean;
  sms_api_key?: string;
  sms_api_hash?: string;
  sms_sender_name?: string;
}

export interface NotificationTemplate {
  id?: number;
  tenant_id?: string;
  name: string;
  type: 'email' | 'sms';
  subject?: string;
  content: string;
  category?: 'appointment' | 'treatment' | 'birthday' | 'missed' | 'promotion' | 'custom';
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  creator_name?: string;
}

export interface TestTemplatePayload {
  patientId?: number;
  appointmentId?: number;
  treatmentId?: number;
}

export interface TestTemplateResponse {
  success: boolean;
  message: string;
  data: {
    recipient: string;
    subject?: string;
    preview?: string;
    content?: string;
    length?: number;
    smsCount?: number;
  };
}

export interface SendCustomTemplatePayload {
  patientIds: number[];
}

export interface SendCustomTemplateResponse {
  success: boolean;
  message: string;
  data: {
    success: number;
    failed: number;
    errors: Array<{ patientId: number; error: string }>;
  };
}

export interface SendCustomTemplatePayload {
  patientIds: number[];
  scheduleDate?: string; // ISO string format
}

export interface ScheduledNotification {
  id: number;
  tenant_id: string;
  template_id: number;
  template_name: string;
  template_type: 'email' | 'sms';
  template_category: string;
  patient_ids: number[];
  scheduled_time: string;
  status: 'pending' | 'processing' | 'sent' | 'cancelled' | 'failed';
  sent_count: number;
  failed_count: number;
  created_at: string;
}

class NotificationSettingsService {
  // SETTINGS (Ayarlar)  
  async getSettings(): Promise<NotificationSettings> {
    const response = await api.get(`${API_URL}/notifications`);
    return response.data.data;
  }
  
  async updateSettings(settings: NotificationSettings): Promise<NotificationSettings> {
    const response = await api.put(`${API_URL}/notifications`, settings);
    return response.data.data;
  }
  
  async runManualTest(): Promise<void> {
    await api.post(`${API_URL}/notifications/test`);
  }
    
  // SMS Test Gönderimi
  async testSMS(phoneNumber: string): Promise<{ success: boolean; message: string }> {
    const response = await api.post(`${API_URL}/notifications/test-sms`, {
      phoneNumber
    });
    return response.data;
  }

  // TEMPLATES (Şablonlar)  
  async getTemplates(): Promise<NotificationTemplate[]> {
    const response = await api.get(`${API_URL}/notifications/templates`);
    return response.data.data;
  }
  
  async createTemplate(template: NotificationTemplate): Promise<NotificationTemplate> {
    const response = await api.post(`${API_URL}/notifications/templates`, template);
    return response.data.data;
  }
  
  async updateTemplate(id: number, template: NotificationTemplate): Promise<NotificationTemplate> {
    const response = await api.put(`${API_URL}/notifications/templates/${id}`, template);
    return response.data.data;
  }
  
  async deleteTemplate(id: number): Promise<void> {
    await api.delete(`${API_URL}/notifications/templates/${id}`);
  }
  
  async getTemplateById(id: number): Promise<NotificationTemplate> {
    const response = await api.get(`${API_URL}/notifications/templates/${id}`);
    return response.data.data;
  }

  /**
   * Şablonu gerçek hasta verileriyle test et ve email gönder
   * @param templateId - Şablon ID
   * @param payload - patientId, appointmentId veya treatmentId içermeli
   */
  async testTemplate(templateId: number, payload: TestTemplatePayload): Promise<TestTemplateResponse> {
    const response = await api.post(
      `${API_URL}/notifications/templates/${templateId}/test`, 
      payload
    );
    return response.data;
  }

  async sendCustomTemplate(
    templateId: number, 
    payload: SendCustomTemplatePayload
  ): Promise<SendCustomTemplateResponse> {
    const response = await api.post(
      `${API_URL}/notifications/templates/${templateId}/send`, 
      payload
    );
    return response.data;
  }
  
  //  Zamanlanmış bildirimleri getir
  async getScheduledNotifications(): Promise<ScheduledNotification[]> {
    const response = await api.get(`${API_URL}/notifications/scheduled`);
    return response.data.data;
  }
  
  //  Zamanlanmış gönderimi iptal et
  async cancelScheduledNotification(id: number): Promise<void> {
    await api.delete(`${API_URL}/notifications/scheduled/${id}`);
  }

}

export const notificationSettingsService = new NotificationSettingsService();