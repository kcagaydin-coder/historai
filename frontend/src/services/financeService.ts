// services/financeService.ts
import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios';
import api from './api';

// Type definitions
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
  count?: number;
}
type TransactionType = 'gelir' | 'gider' | 'income' | 'expense';

interface Transaction {
  id: number;
  type: TransactionType;
  date: string;
  description: string;
  category: string;
  amount: number;
  payment_method: string;
  status: string;
  related_id?: string;
  notes?: string;
  tax_rate?: number;
  discount?: number;
  user_id?: number;
  net_amount?: number;
  created_at?: string;
  updated_at?: string;
}

interface TransactionCreateData {
  type: 'gelir' | 'gider';
  date: string;
  description: string;
  category: string;
  amount: number;
  payment_method: string;
  status: 'tamamlandı' | 'beklemede' | 'iptaEdildi';
  related_id?: string | null;
  notes?: string | null;
  tax_rate?: number;
  discount?: number;
  net_amount?:number;
  treatment_id?: string;
}

interface TransactionFilters {
  search?: string;
  startDate?: string;
  endDate?: string;
  category?: string;
  paymentMethod?: string;
  type?: string;
  status?: string;
}

export interface Treatment {
  id: number;
  patient_id: number;
  doctor_id?: number;
  treatment_type_id?: number;
  treatment_name?: string;
  description?: string;
  tooth_number?: string | null;
  tooth_count?: number;
  quantity?: number;
  price?: number | string;
  status?: 'billed' | 'completed' | 'cancelled' | 'pending';
  treatment_date?: string;
  control_date?: string | null;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

interface Invoice {
  id: number;
  patient_id: number;
  invoice_date: string;
  due_date?: string;
  total_amount: number;
  discount?: number;
  tax?: number;
  notes?: string;
  status: 'pending' | 'partially_paid' | 'paid' | 'cancelled';
  user_id?: number;
  patient_first_name?: string;
  patient_last_name?: string;
  user_first_name?: string;
  user_last_name?: string;
  payments?: Payment[];
  treatments?: Treatment[];
  created_at?: string;
  updated_at?: string;
}

interface InvoiceCreateData {
  patient_id: number;
  invoice_date?: string;
  due_date?: string;
  total_amount: number;
  discount?: number;
  tax?: number;
  notes?: string;
  status?: 'pending' | 'partially_paid' | 'paid' | 'cancelled';
  treatment_ids?: number[];
  paid_amount?: number;
  payment_method?: string;
}

interface Payment {
  id: number;
  invoice_id: number;
  amount: number;
  payment_date: string;
  payment_method: 'cash' | 'credit_card' | 'bank_transfer' | 'insurance';
  reference?: string;
  notes?: string;
  user_id?: number;
  invoice_date?: string;
  invoice_total?: number;
  patient_id?: number;
  patient_first_name?: string;
  patient_last_name?: string;
  user_first_name?: string;
  user_last_name?: string;
  created_at?: string;
  updated_at?: string;
}

interface PaymentCreateData {
  invoice_id: number;
  amount: number;
  payment_date?: string;
  payment_method: 'cash' | 'credit_card' | 'bank_transfer' | 'insurance';
  reference?: string;
  notes?: string;
}

interface PaymentResponse {
  payment: Payment;
  invoice: Invoice;
}

interface FinancialSummary {
  total_invoiced?: number;
  total_received?: number;
  total_pending?: number;
  paid_invoice_count?: number;
  pending_invoice_count?: number;
  partially_paid_invoice_count?: number;
  overdue_invoice_count?: number;
}

interface IncomeReport {
  total_income?: number;
  payment_count?: number;
  invoice_count?: number;
  patient_count?: number;
  payment_methods?: any[];
  daily_income?: any[];
  treatment_type_income?: any[];
}

interface ApiError {
  message: string;
  details?: string[];
  status?: number;
  type: 'api_error' | 'network_error' | 'unknown_error';
}

// Finance API Service Class
class FinanceApiService {
  // Utility method for error handling
  private handleError(error: unknown): ApiError {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<{message?: string, errors?: string[]}>;
      
      if (axiosError.response) {
        // Server responded with error status
        const errorMessage = axiosError.response.data?.message || 'Bir hata oluştu';
        const errorDetails = axiosError.response.data?.errors || [];
        
        return {
          message: errorMessage,
          details: errorDetails,
          status: axiosError.response.status,
          type: 'api_error'
        };
      } else if (axiosError.request) {
        // Network error
        return {
          message: 'Sunucuya bağlanılamıyor. Lütfen internet bağlantınızı kontrol edin.',
          type: 'network_error'
        };
      }
    }
    
    // Other error
    const message = error instanceof Error ? error.message : 'Beklenmeyen bir hata oluştu';
    return {
      message,
      type: 'unknown_error'
    };
  }

  // Transaction methods
  async getAllTransactions(filters: TransactionFilters = {}): Promise<ApiResponse<Transaction[]>> {
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.category) queryParams.append('category', filters.category);
      if (filters.paymentMethod) queryParams.append('payment_method', filters.paymentMethod);
      if (filters.startDate) queryParams.append('start_date', filters.startDate);
      if (filters.endDate) queryParams.append('end_date', filters.endDate);
      if (filters.search) queryParams.append('search', filters.search);
      if (filters.status) queryParams.append('status', filters.status);

      const url = queryParams.toString() 
        ? `/finance/transactions?${queryParams.toString()}`
        : '/finance/transactions';

      const response = await api.get<ApiResponse<Transaction[]>>(url);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getTransactionById(id: number): Promise<ApiResponse<Transaction>> {
    try {
      const response = await api.get<ApiResponse<Transaction>>(`/finance/transactions/${id}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async createTransaction(transactionData: TransactionCreateData): Promise<ApiResponse<Transaction>> {
    try {
      const response = await api.post<ApiResponse<Transaction>>('/finance/transactions', transactionData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async updateTransaction(id: number, transactionData: Partial<TransactionCreateData>): Promise<ApiResponse<Transaction>> {
    try {
      const response = await api.put<ApiResponse<Transaction>>(`/finance/transactions/${id}`, transactionData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async deleteTransaction(id: number): Promise<ApiResponse<Transaction>> {
    try {
      const response = await api.delete<ApiResponse<Transaction>>(`/finance/transactions/${id}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
  // Finance category method
  async getAllCategories(): Promise<ApiResponse<{
    id: number;
    name: string;
    value: string;
    type: 'gelir' | 'gider';
    created_at?: string;
    updated_at?: string;
  }[]>> {
    try {
      const response = await api.get('/finance/transactions/categories');
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
   // Payment methods - veritabanından çek
   async getPaymentMethods(): Promise<ApiResponse<{ id: number; name: string; value: string }[]>> {
    try {
      const response = await api.get('/finance/transactions/payment-methods');
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
  // Invoice methods
  async getAllInvoices(): Promise<ApiResponse<Invoice[]>> {
    try {
      const response = await api.get<ApiResponse<Invoice[]>>('/finance/invoices');
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getInvoiceById(id: number): Promise<ApiResponse<Invoice>> {
    try {
      const response = await api.get<ApiResponse<Invoice>>(`/finance/invoices/${id}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getInvoicesByPatient(patientId: number): Promise<ApiResponse<Invoice[]>> {
    try {
      const response = await api.get<ApiResponse<Invoice[]>>(`/finance/invoices/patient/${patientId}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getInvoicesByStatus(status: string): Promise<ApiResponse<Invoice[]>> {
    try {
      const response = await api.get<ApiResponse<Invoice[]>>(`/finance/invoices/status/${status}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getInvoicesByDateRange(startDate: string, endDate: string): Promise<ApiResponse<Invoice[]>> {
    try {
      const response = await api.post<ApiResponse<Invoice[]>>('/finance/invoices/date-range', {
        start_date: startDate,
        end_date: endDate,
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getOverdueInvoices(): Promise<ApiResponse<Invoice[]>> {
    try {
      const response = await api.get<ApiResponse<Invoice[]>>('/finance/invoices/overdue');
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async createInvoice(invoiceData: InvoiceCreateData): Promise<ApiResponse<Invoice>> {
    try {
      const response = await api.post<ApiResponse<Invoice>>('/finance/invoices', invoiceData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async updateInvoice(id: number, invoiceData: Partial<InvoiceCreateData>): Promise<ApiResponse<Invoice>> {
    try {
      const response = await api.put<ApiResponse<Invoice>>(`/finance/invoices/${id}`, invoiceData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async updateInvoiceStatus(id: number, status: string): Promise<ApiResponse<Invoice>> {
    try {
      const response = await api.patch<ApiResponse<Invoice>>(`/finance/invoices/${id}/status`, { status });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async deleteInvoice(id: number): Promise<ApiResponse<Invoice>> {
    try {
      const response = await api.delete<ApiResponse<Invoice>>(`/finance/invoices/${id}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Payment methods
  async createPayment(paymentData: PaymentCreateData): Promise<ApiResponse<PaymentResponse>> {
    try {
      const response = await api.post<ApiResponse<PaymentResponse>>('/finance/payments', paymentData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getPaymentById(id: number): Promise<ApiResponse<Payment>> {
    try {
      const response = await api.get<ApiResponse<Payment>>(`/finance/payments/${id}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getPaymentsByInvoice(invoiceId: number): Promise<ApiResponse<Payment[]>> {
    try {
      const response = await api.get<ApiResponse<Payment[]>>(`/finance/payments/invoice/${invoiceId}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getPaymentsByDateRange(startDate: string, endDate: string): Promise<ApiResponse<Payment[]>> {
    try {
      const response = await api.post<ApiResponse<Payment[]>>('/finance/payments/date-range', {
        start_date: startDate,
        end_date: endDate,
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async updatePayment(id: number, paymentData: Partial<PaymentCreateData>): Promise<ApiResponse<PaymentResponse>> {
    try {
      const response = await api.put<ApiResponse<PaymentResponse>>(`/finance/payments/${id}`, paymentData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async deletePayment(id: number): Promise<ApiResponse<PaymentResponse>> {
    try {
      const response = await api.delete<ApiResponse<PaymentResponse>>(`/finance/payments/${id}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Reporting methods
  async getIncomeReport(startDate: string, endDate: string): Promise<ApiResponse<IncomeReport>> {
    try {
      const response = await api.post<ApiResponse<IncomeReport>>('/finance/reports/income', {
        start_date: startDate,
        end_date: endDate,
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getFinancialSummary(): Promise<ApiResponse<FinancialSummary>> {
    try {
      const response = await api.get<ApiResponse<FinancialSummary>>('/finance/summary');
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
}

// Create and export a singleton instance
const financeApiService = new FinanceApiService();
export default financeApiService;

// Export types for use in components
export type {
  Transaction,
  TransactionType,
  TransactionCreateData,
  TransactionFilters,
  Invoice,
  InvoiceCreateData,
  Payment,
  PaymentCreateData,
  PaymentResponse,
  FinancialSummary,
  IncomeReport,
  ApiResponse,
  ApiError
};