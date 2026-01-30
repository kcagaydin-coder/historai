import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Box, 
  Button, 
  Flex, 
  Group, 
  Paper, 
  Stack, 
  Text, 
  Title, 
  TextInput, 
  Table, 
  ScrollArea, 
  Grid,
  useMantineTheme,
  Loader,
  Alert,
  Select,
  Switch,
  Badge,
  Tooltip,
  Modal
} from '@mantine/core';

import { 
  IconBell, 
  IconUsers, 
  IconBuilding, 
  IconActivity, 
  IconCheck, 
  IconX, 
  IconClock, 
  IconSearch, 
  IconFilter, 
  IconLogout, 
  IconSettings, 
  IconMenu,
  IconAlertCircle,
  IconDatabase,
  IconLayoutDashboard,
  IconTrash
} from '@tabler/icons-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface PendingClinic {
    id: string;
    clinic_name: string;
    contact_email: string;
    contact_phone: string;
    admin_name: string;
    created_at: string;
}

interface Clinic {
    id: string;
    clinic_name: string;
    contact_email: string;
    status: 'active' | 'pending' | 'rejected';
    user_count: number;
    created_at: string;
}

interface Stats {
    total: number;
    active: number;
    pending: number;
    rejected: number;
    totalUsers: number;
}

interface ActivityLog {
    id: number;
    tenant_id: string;
    user_id: number;
    action_type: string;
    action_details: Record<string, any>;
    target_id: string | number | null;
    target_type: string | null;
    ip_address: string;
    user_agent: string;
    created_at: string;
    user_name: string;
    user_email: string;
    clinic_name: string;
}

interface MasterLogConfig {
  login_logout_logging_enabled: boolean;
  patient_access_logging_enabled: boolean;
  appointment_action_logging_enabled: boolean;
  treatment_action_logging_enabled: boolean;  
  transaction_action_logging_enabled: boolean;
  invoice_action_logging_enabled: boolean;
  user_action_logging_enabled: boolean;
}

interface ApiListResponse<T> {
    data: T[];
}

const masterApi = {
  getPendingClinics: async (): Promise<PendingClinic[]> => {
    try {
        const response = await api.get<ApiListResponse<PendingClinic>>('/master-admin/pending-clinics');
        return response.data.data || []; 
    } catch (error) {
        throw error;
    }
  },

  approveClinic: async (tenantId: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>(`/master-admin/approve-clinic/${tenantId}`);
    return response.data;
  },

  rejectClinic: async (tenantId: string): Promise<{ message: string }> => {
    const response = await api.delete<{ message: string }>(`/master-admin/reject-clinic/${tenantId}`);
    return response.data;
  },

  getAllClinics: async (): Promise<Clinic[]> => {
    try {
        const response = await api.get<ApiListResponse<Clinic>>('/master-admin/clinics');
        return response.data.data || [];
    } catch (error) {
        throw error;
    }
  },

  deleteClinic: async (tenantId: string): Promise<{ message: string }> => {
    const response = await api.delete<{ message: string }>(`/master-admin/delete-clinic/${tenantId}`);
    return response.data;
  },

  updateClinic: async (tenantId: string, data: Partial<Clinic>): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>(`/master-admin/update-clinic/${tenantId}`, data);
    return response.data;
  },

  logout: async (): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/logout');
    return response.data;
  },
  
  getAllTenantLogs: async (filters: { 
    tenant_id?: string; 
    action_type?: string; 
    user_id?: number | string; 
    user_name?: string;
    start_date?: string;
    end_date?: string;
    limit?: number 
  }): Promise<ActivityLog[]> => {
    try {
      const params = new URLSearchParams();
  
      if (filters.tenant_id) params.append('tenant_id', filters.tenant_id);
      if (filters.action_type) params.append('action_type', filters.action_type);
      if (filters.user_id) params.append('user_id', String(filters.user_id));
      if (filters.user_name) params.append('user_name', filters.user_name);
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
  
      if (filters.limit && filters.limit > 0) {
        params.append('limit', String(filters.limit));
      }
  
      const response = await api.get<ApiListResponse<ActivityLog>>(
        `/logs/all-tenants?${params.toString()}`
      );
  
      return response.data.data || [];
    } catch (error) {
      console.error('Master admin logları getirme hatası:', error);
      throw error;
    }
  },  
  
  getMasterLogConfig: async (): Promise<MasterLogConfig> => {
    const response = await api.get<MasterLogConfig>('/logs/config');
    return response.data;
  },

  updateMasterLogConfig: async (config: MasterLogConfig): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>('/logs/config', config);
    return response.data;
  },
};

interface NavButtonProps {
    tab: string;
    label: string;
    icon: React.ElementType; 
    activeTab: string;
    setActiveTab: (tab: string) => void;
    sidebarOpen: boolean;
    count: number;
}

interface StatsCardProps {
    title: string;
    value: number | string;
    icon: React.ElementType;
    color: 'blue' | 'green' | 'orange' | 'red' | 'grape';
}

const NavButton: React.FC<NavButtonProps> = ({ tab, label, icon: Icon, activeTab, setActiveTab, sidebarOpen, count }) => {
    const theme = useMantineTheme();
    const isActive = activeTab === tab;
    return (
        <Button
            fullWidth
            variant={isActive ? 'filled' : 'subtle'}
            color={isActive ? 'blue' : 'dark'}
            onClick={() => setActiveTab(tab)}
            leftSection={<Icon size={20} />}
            style={{
                padding: '12px 16px',
                borderRadius: theme.radius.xl,
                justifyContent: sidebarOpen ? 'flex-start' : 'center',
                minWidth: sidebarOpen ? 'auto' : 0,
                backgroundColor: isActive ? theme.colors.blue[6] : 'transparent',
                color: 'white',
            }}
        >
            <Flex justify="space-between" align="center" style={{ width: '100%' }}>
                {sidebarOpen && <Text span fw={500} style={{ flexGrow: 1, textAlign: 'left' }}>{label}</Text>}
                {sidebarOpen && count > 0 && (
                    <Box 
                        bg="red.6" 
                        c="white" 
                        px={6} 
                        py={2} 
                        style={{ borderRadius: theme.radius.xl, fontSize: theme.fontSizes.xs, fontWeight: 'bold' }}
                    >
                        {count}
                    </Box>
                )}
            </Flex>
        </Button>
    );
};

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon: Icon, color }) => {
    const theme = useMantineTheme();
    return (
        <Paper 
            shadow="lg" 
            p="xl" 
            radius="xl" 
            style={{ 
                borderTop: `4px solid ${theme.colors[color][6]}`,
                transition: 'transform 0.3s, box-shadow 0.3s',
                cursor: 'pointer',
            }}
        >
            <Group justify="space-between" align="flex-start">
                <Box>
                    <Text c="gray.6" size="sm" fw={500} mb={3}>{title}</Text>
                    <Text size="30px" fw={800} c={`${color}.7`}>{value}</Text>
                </Box>
                <Box w={48} h={48} bg={`${color}.0`} style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={28} color={theme.colors[color][6]} />
                </Box>
            </Group>
        </Paper>
    );
};

const MasterPanel = () => {
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const [activeTab, setActiveTab] = useState<string>('pending');
  const [pendingClinics, setPendingClinics] = useState<PendingClinic[]>([]);
  const [allClinics, setAllClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [processingId, setProcessingId] = useState<string>('');
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [clinicToDelete, setClinicToDelete] = useState<string | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState<boolean>(false);
  const [clinicToUpdate, setClinicToUpdate] = useState<Clinic | null>(null);
  const [updateFormData, setUpdateFormData] = useState<Partial<Clinic>>({});
  
  const [searchLoading, setSearchLoading] = useState(false);

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [logFilters, setLogFilters] = useState({
    tenant_id: '',
    action_type: '',
    user_id: '',
    user_name: '',
    start_date: '',
    end_date: '',
  });

  useEffect(() => {
    if (activeTab === "dashboard") {
      navigate("/dashboard");
    }
  }, [activeTab]);

  const [masterConfig, setMasterConfig] = useState<MasterLogConfig>({ 
    login_logout_logging_enabled: true, 
    patient_access_logging_enabled: true, 
    appointment_action_logging_enabled: false,
    treatment_action_logging_enabled: false,
    transaction_action_logging_enabled: false,
    invoice_action_logging_enabled: false,
    user_action_logging_enabled: false,
  });
  const [configLoading, setConfigLoading] = useState<boolean>(false);
  const [configSuccess, setConfigSuccess] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<{
    first_name: string;
    last_name: string;
    email: string;
  } | null>(null);

  const loadCurrentUser = useCallback(async () => {
    try {
      const response = await api.get('/auth/me');
      if (response.data.success && response.data.user) {
        setCurrentUser({
          first_name: response.data.user.first_name,
          last_name: response.data.user.last_name,
          email: response.data.user.email
        });
      }
    } catch (err: any) {
      console.error('Kullanıcı bilgileri yüklenemedi:', err);
    }
  }, []);

  const loadPendingClinics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await masterApi.getPendingClinics();
      setPendingClinics(data);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Bekleyen klinikler yüklenirken bir hata oluştu.';
      setError(errorMessage);
      setPendingClinics([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpenUpdateModal = (clinic: Clinic) => {
  setClinicToUpdate(clinic);
  setUpdateFormData({
    clinic_name: clinic.clinic_name,
    contact_email: clinic.contact_email,
    status: clinic.status
  });
  setUpdateModalOpen(true);
};

  const handleUpdateClinic = async () => {
    if (!clinicToUpdate) return;
    
    try {
      setProcessingId(clinicToUpdate.id);
      
      const payload: Partial<Clinic> = {};
      if (updateFormData.clinic_name !== clinicToUpdate.clinic_name) payload.clinic_name = updateFormData.clinic_name;
      if (updateFormData.contact_email !== clinicToUpdate.contact_email) payload.contact_email = updateFormData.contact_email;
      if (updateFormData.status !== clinicToUpdate.status) payload.status = updateFormData.status;
      
      if (Object.keys(payload).length === 0) {
        alert("Hiçbir değişiklik yapılmadı.");
        setUpdateModalOpen(false);
        return;
      }

      await masterApi.updateClinic(clinicToUpdate.id, payload);
      
      await loadAllClinics();
      
      alert('Klinik bilgileri başarıyla güncellendi.');
      setUpdateModalOpen(false);
      
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Güncelleme işleminde hata oluştu.';
      alert(`Hata: ${errorMessage}`);
    } finally {
      setProcessingId('');
      setClinicToUpdate(null);
    }
  };

  const handleDeleteClinic = (clinicId: string) => {
    setClinicToDelete(clinicId);
    setDeleteModalOpen(true);
  };

  const confirmDeleteClinic = async () => {
    if (!clinicToDelete) return;

    try {
      setProcessingId(clinicToDelete);
      setDeleteModalOpen(false); // Modalı kapat
      
      await masterApi.deleteClinic(clinicToDelete);
      
      await loadAllClinics(); // Listeyi yenile
      
      alert(`Klinik (${clinicToDelete}) başarıyla silindi.`);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Klinik silinirken hata oluştu.';
      alert(`Hata: ${errorMessage}`);
    } finally {
      setProcessingId('');
      setClinicToDelete(null);
    }
  };

  const loadAllClinics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await masterApi.getAllClinics();
      setAllClinics(data);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Tüm klinikler yüklenirken bir hata oluştu.';
      setError(errorMessage);
      setAllClinics([]);
    } finally {
      setLoading(false);
    }
  }, []);
  
  const loadAllTenantLogs = useCallback(async () => {
    if (activeTab !== 'logs') return;
    try {
        setLoading(true);
        setError('');
        const data = await masterApi.getAllTenantLogs(logFilters);
        setLogs(data);
    } catch (err: any) {
        const errorMessage = err.response?.data?.message || err.message || 'Sistem logları yüklenirken bir hata oluştu.';
        setError(errorMessage);
        setLogs([]);
    } finally {
        setLoading(false);
    }
}, [activeTab])

  const loadMasterLogConfig = useCallback(async () => {
    if (activeTab !== 'settings') return;
    try {
        setConfigLoading(true);
        setError('');
        const config = await masterApi.getMasterLogConfig();
        setMasterConfig(config);
    } catch (err: any) {
        const errorMessage = err.response?.data?.message || err.message || 'Merkezi log ayarları yüklenirken bir hata oluştu.';
        setError(errorMessage);
    } finally {
        setConfigLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'logs') return;
    
    // İlk yükleme
    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await masterApi.getAllTenantLogs(logFilters);
        setLogs(data);
      } catch (err: any) {
        const errorMessage = err.response?.data?.message || err.message || 'Sistem logları yüklenirken bir hata oluştu.';
        setError(errorMessage);
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  
    // 60 saniyede bir otomatik yenileme
    const interval = setInterval(() => {
      masterApi.getAllTenantLogs(logFilters).then(data => setLogs(data)).catch(() => {});
    }, 60000);
    
    return () => clearInterval(interval);
  }, [activeTab]); // Sadece activeTab

  useEffect(() => {
      loadPendingClinics();
      loadAllClinics();
      loadMasterLogConfig();
      loadCurrentUser();
  }, [loadPendingClinics, loadAllClinics, loadMasterLogConfig, loadCurrentUser]);

  const approveClinic = async (clinicId: string) => {
    if (processingId) return;
    
    try {
      setProcessingId(clinicId);
      await masterApi.approveClinic(clinicId);
      
      await Promise.all([loadPendingClinics(), loadAllClinics()]);
      
      alert('Klinik başarıyla onaylandı!');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Onaylama işleminde hata oluştu.';
      alert(`Hata: ${errorMessage}`);
    } finally {
      setProcessingId('');
    }
  };

  const rejectClinic = async (clinicId: string) => {
    if (processingId) return;
    if (!window.confirm('Bu klinik başvurusunu reddetmek istediğinize emin misiniz?')) return;
    
    try {
      setProcessingId(clinicId);
      await masterApi.rejectClinic(clinicId);
      
      await loadPendingClinics();
      
      alert('Başvuru reddedildi.');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Reddetme işleminde hata oluştu.';
      alert(`Hata: ${errorMessage}`);
    } finally {
      setProcessingId('');
    }
  };
  
  const handleLogConfigUpdate = async () => {
    try {
        setConfigLoading(true);
        setError('');
        setConfigSuccess('');
        const response = await masterApi.updateMasterLogConfig(masterConfig);
        setConfigSuccess(response.message || 'Merkezi Log Ayarları başarıyla güncellendi.');
        setTimeout(() => setConfigSuccess(''), 3000); 
    } catch (err: any) {
        const errorMessage = err.response?.data?.message || err.message || 'Ayarlar güncellenirken bir hata oluştu.';
        setError(errorMessage);
    } finally {
        setConfigLoading(false);
    }
};

const { logout } = useAuth();
  
  const handleLogout = async () => {
    try {
      await masterApi.logout();
      await logout(); // AuthContext
      delete api.defaults.headers.common['Authorization'];
      window.location.href = '/master-admin-login';
    } catch (err) {
      await logout();
      delete api.defaults.headers.common['Authorization'];
      window.location.href = '/master-admin-login';
    }
  };
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const getLogColor = (actionType: string) => {
      if (actionType.includes('login') || actionType.includes('create')) return 'green';
      if (actionType.includes('update')) return 'blue';
      if (actionType.includes('delete') || actionType.includes('reject')) return 'red';
      if (actionType.includes('approve')) return 'grape';
      if (actionType.includes('logout') || actionType.includes('view')) return 'gray';
      return 'orange';
  };

  const filteredClinics: Clinic[] = allClinics.filter(clinic =>
    clinic.clinic_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    clinic.contact_email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats: Stats = {
    total: allClinics.length,
    active: allClinics.filter(c => c.status === 'active').length,
    pending: pendingClinics.length,
    rejected: allClinics.filter(c => c.status === 'rejected').length,
    totalUsers: allClinics.reduce((sum, c) => sum + Number(c.user_count), 0)
  };
  
  const clinicOptions = allClinics.map(c => ({ 
      value: c.id, 
      label: c.clinic_name 
  }));
  clinicOptions.unshift({ value: '', label: 'Tüm Klinikler' });

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  const handleUserNameChange = (value: string) => {
    setLogFilters(prev => ({ ...prev, user_name: value }));
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(async () => {
      try {
        setSearchLoading(true); 
        const currentFilters = {
          tenant_id: logFilters.tenant_id,
          action_type: logFilters.action_type,
          user_id: logFilters.user_id,
          user_name: value,
          start_date: logFilters.start_date,
          end_date: logFilters.end_date,
        };
        const data = await masterApi.getAllTenantLogs(currentFilters);
        setLogs(data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Arama hatası');
      } finally {
        setSearchLoading(false);
      }
    }, 500);
  };
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);


  return (
    <Flex style={{ height: '100vh', backgroundColor: theme.colors.gray[0] }}>
      
      {/* Sidebar */}
      <Box style={{
        backgroundImage: `linear-gradient(to bottom right, ${theme.colors.blue[7]}, ${theme.colors.blue[9]})`,
        color: theme.white,
        transition: 'width 0.3s ease-in-out',
        height: '100vh',
        flexShrink: 0,
        boxShadow: theme.shadows.xl,
        width: sidebarOpen ? 256 : 80,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10,
      }}>
        <Flex p="md" direction="column" align="center" style={{ borderBottom: `1px solid ${theme.colors.blue[6]}` }}>
          <Group justify="space-between" style={{ width: '100%' }}>
            {sidebarOpen && <Title order={3} c="white" fw={800} style={{ letterSpacing: '0.5px' }}>MASTER PANEL</Title>}
            
            <Button 
              onClick={() => setSidebarOpen(!sidebarOpen)} 
              variant="transparent" 
              color="white"
              style={{ minWidth: 32, padding: 8, marginLeft: sidebarOpen ? theme.spacing.xl : 0 }}
            >
              {sidebarOpen ? <IconX size={20} /> : <IconMenu size={20} />}
            </Button>
          </Group>
           {!sidebarOpen && (
              <Box mt="sm">
                  <IconActivity size={32} color={theme.white} />
              </Box>
          )}
        </Flex>

        <Stack component="nav" p="md" gap="sm" style={{ flexGrow: 1 }}>
          {[
            { tab: 'pending', label: 'Bekleyen Başvurular', icon: IconClock, count: pendingClinics.length },
            { tab: 'clinics', label: 'Tüm Klinikler', icon: IconBuilding, count: 0 },
            { tab: 'logs', label: 'Sistem Logları', icon: IconActivity, count: 0 },
            { tab: 'dashboard', label: "Dashboard'a Git", icon: IconLayoutDashboard, count: 0 },
            { tab: 'settings', label: 'Ayarlar', icon: IconSettings, count: 0 }
          ].map((item) => (
            <NavButton 
                key={item.tab} 
                {...item} 
                activeTab={activeTab} 
                setActiveTab={setActiveTab} 
                sidebarOpen={sidebarOpen}
            />
          ))}
        </Stack>

        <Box p="md" style={{ borderTop: `1px solid ${theme.colors.blue[6]}` }}>
          <Button
            fullWidth
            variant="subtle"
            color="dark"
            leftSection={<IconLogout size={20} />}
            onClick={handleLogout}
            style={{
              justifyContent: sidebarOpen ? 'flex-start' : 'center',
              backgroundColor: 'transparent',
              color: 'white',
            }}
          >
            {sidebarOpen ? 'Çıkış Yap' : ''}
          </Button>
        </Box>
      </Box>

      {/* Main Content */}
      <Flex direction="column" style={{ flexGrow: 1, overflow: 'hidden' }}>
        {/* Header */}
        <Box component="header" bg="white" px="xl" py="md" style={{ borderBottom: `1px solid ${theme.colors.gray[2]}`, boxShadow: theme.shadows.xs }}>
          <Group justify="space-between">
            <Box>
              <Title order={2} c="gray.8" fw={700}>
                {activeTab === 'pending' && 'Bekleyen Başvurular'}
                {activeTab === 'clinics' && 'Tüm Klinikler'}
                {activeTab === 'logs' && 'Sistem Logları'}
                {activeTab === 'settings' && 'Merkezi Loglama Ayarları'}
              </Title>
              <Text c="gray.6" size="sm" mt={3}>
                {activeTab === 'pending' && `${pendingClinics.length} başvuru onay bekliyor`}
                {activeTab === 'clinics' && `${stats.total} klinik kayıtlı`}
                {activeTab === 'logs' && `${logs.length} aktivite logu görüntüleniyor`}
              </Text>
            </Box>
            <Group gap="md">
              <Button component="div" variant="subtle" color="gray" p={8} style={{ position: 'relative', borderRadius: '50%' }}>
                <IconBell size={20} />
                {pendingClinics.length > 0 && (
                  <Box 
                    bg="red.6" 
                    c="white" 
                    w={20} 
                    h={20} 
                    style={{ 
                      borderRadius: '50%', 
                      position: 'absolute', 
                      top: -4, 
                      right: -4, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      fontSize: theme.fontSizes.xs,
                      fontWeight: 'bold',
                    }}
                  >
                    {pendingClinics.length}
                  </Box>
                )}
              </Button>
              <Group gap="sm">
                <Box w={40} h={40} bg="blue.6" style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', boxShadow: theme.shadows.sm }}>
                {currentUser ? `${currentUser.first_name.charAt(0)}${currentUser.last_name.charAt(0)}` : 'MA'}
                </Box>
                <Box>
                  <Text size="sm" fw={600}>
                    {currentUser ? `${currentUser.first_name} ${currentUser.last_name}` : 'Master Admin'}
                  </Text>
                  <Text size="xs" c="gray.5">
                    {currentUser?.email || 'master@system.com'}
                  </Text>
                </Box>
              </Group>
            </Group>
          </Group>
        </Box>

        {/* Error Alert */}
        {error && (
          <Box px="xl" pt="md">
            <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" onClose={() => setError('')}>
              {error}
            </Alert>
          </Box>
        )}
        
        {/* Success Alert */}
        {configSuccess && (
          <Box px="xl" pt="md">
            <Alert icon={<IconCheck size={16} />} title="Başarılı" color="green" onClose={() => setConfigSuccess('')}>
              {configSuccess}
            </Alert>
          </Box>
        )}

        {/* Stats Cards */}
        {activeTab === 'clinics' && (
          <Box px="xl" py="lg">
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Toplam Klinik" value={stats.total} icon={IconBuilding} color="blue" />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Aktif Klinik" value={stats.active} icon={IconCheck} color="green" />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Bekleyen" value={stats.pending} icon={IconClock} color="orange" />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Reddedilen" value={stats.rejected} icon={IconClock} color="red" />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Toplam Kullanıcı" value={stats.totalUsers} icon={IconUsers} color="grape" />
              </Grid.Col>
            </Grid>
          </Box>
        )}

        {/* Content Area */}
        <ScrollArea style={{ flexGrow: 1, padding: theme.spacing.xl }}>
          
          {/* Loading State */}
          {loading && (
            <Flex justify="center" align="center" py="xl">
              <Loader size="lg" />
            </Flex>
          )}

          {/* Pending Clinics */}
          {!loading && activeTab === 'pending' && (
            <Stack gap="md">
              {pendingClinics.length === 0 ? (
                <Paper radius="xl" shadow="lg" p="xl" style={{ textAlign: 'center' }}>
                  <IconClock size={48} style={{ margin: '0 auto', color: theme.colors.blue[4] }} />
                  <Title order={3} fw={600} c="gray.7" mt="md">Bekleyen Başvuru Yok</Title>
                  <Text c="gray.5">Tüm başvurular işlenmiş durumda.</Text>
                </Paper>
              ) : (
                pendingClinics.map(clinic => (
                  <Paper 
                    key={clinic.id} 
                    radius="xl" 
                    shadow="lg" 
                    p="xl"
                    style={{ borderLeft: `4px solid ${theme.colors.orange[5]}` }}
                  >
                    <Flex align="flex-start" justify="space-between">
                      <Box style={{ flexGrow: 1 }}>
                        <Group gap="md" align="center" mb="lg">
                          <Box w={48} h={48} bg="orange.1" c="orange.6" style={{ borderRadius: theme.radius.md, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '20px', boxShadow: theme.shadows.sm }}>
                            {clinic.clinic_name.charAt(0)}
                          </Box>
                          <Box>
                            <Title order={3} c="gray.8" fw={700}>{clinic.clinic_name}</Title>
                            <Text c="gray.5" size="sm" mt={3} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <IconClock size={14} /> Başvuru: {formatDate(clinic.created_at)}
                            </Text>
                          </Box>
                        </Group>

                        <Grid mt="lg" gutter="xl">
                            <Grid.Col span={4}>
                                <Text size="xs" c="gray.5" fw={500} tt="uppercase" mb={3}>Admin</Text>
                                <Text size="md" fw={600} c="gray.7">{clinic.admin_name}</Text>
                            </Grid.Col>
                            <Grid.Col span={4}>
                                <Text size="xs" c="gray.5" fw={500} tt="uppercase" mb={3}>Email</Text>
                                <Text size="md" fw={600} c="gray.7">{clinic.contact_email}</Text>
                            </Grid.Col>
                            <Grid.Col span={4}>
                                <Text size="xs" c="gray.5" fw={500} tt="uppercase" mb={3}>Telefon</Text>
                                <Text size="md" fw={600} c="gray.7">{clinic.contact_phone}</Text>
                            </Grid.Col>
                        </Grid>
                      </Box>

                      <Stack gap="sm" ml="xl">
                        <Button
                          onClick={() => approveClinic(clinic.id)}
                          disabled={!!processingId}
                          loading={processingId === clinic.id}
                          color="green"
                          leftSection={<IconCheck size={18} />}
                          radius="xl"
                          miw={120}
                        >
                          Onayla
                        </Button>
                        <Button
                          onClick={() => rejectClinic(clinic.id)}
                          disabled={!!processingId}
                          loading={processingId === clinic.id}
                          color="red"
                          leftSection={<IconX size={18} />}
                          radius="xl"
                          miw={120}
                        >
                          Reddet
                        </Button>
                      </Stack>
                    </Flex>
                  </Paper>
                ))
              )}
            </Stack>
          )}

          {/* All Clinics */}
          {!loading && activeTab === 'clinics' && (
            <Paper radius="xl" shadow="lg">
              <Box p="md" style={{ borderBottom: `1px solid ${theme.colors.gray[1]}` }}>
                <Group gap="md">
                  <TextInput
                    leftSection={<IconSearch size={20} />}
                    placeholder="Klinik adına veya e-posta adresine göre ara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ flexGrow: 1 }}
                    radius="xl"
                    size="md"
                  />
                  <Button variant="default" leftSection={<IconFilter size={20} />} radius="xl" size="md">
                    Filtrele
                  </Button>
                </Group>
              </Box>
              <ScrollArea>
                <Table miw={800} verticalSpacing="md" striped highlightOnHover> {/* strip/highlight eklendi */}
                  <Table.Thead bg="gray.0" style={{ borderBottom: `1px solid ${theme.colors.gray[2]}` }}>
                    <Table.Tr>
                      <Table.Th>Klinik</Table.Th>
                      <Table.Th>Email</Table.Th>
                      <Table.Th>Durum</Table.Th>
                      <Table.Th>Kullanıcı Sayısı</Table.Th>
                      <Table.Th>Kayıt Tarihi</Table.Th>
                      <Table.Th style={{ textAlign: 'center' }}>İşlemler</Table.Th> {/* Hizalama için style eklendi */}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {filteredClinics.map(clinic => (
                      <Table.Tr key={clinic.id}>
                        
                        {/* 1. Klinik (İsim ve İkon) */}
                        <Table.Td>
                          <Group gap="sm">
                            <Box w={40} h={40} bg="blue.1" c="blue.6" style={{ borderRadius: theme.radius.md, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                              {clinic.clinic_name.charAt(0)}
                            </Box>
                            <Text fw={600} c="gray.8">{clinic.clinic_name}</Text>
                          </Group>
                        </Table.Td>
                        
                        {/* 2. Email */}
                        <Table.Td c="gray.6">{clinic.contact_email}</Table.Td>
                        
                        {/* 3. Durum (Badge kullanımı önerilir) */}
                        <Table.Td>
                          <Text 
                            span 
                            size="xs" 
                            fw={600} 
                            style={{ 
                              padding: '4px 10px', 
                              borderRadius: theme.radius.xl,
                              backgroundColor: 
                                clinic.status === 'active' ? theme.colors.green[1] :
                                clinic.status === 'pending' ? theme.colors.orange[1] :
                                theme.colors.red[1],
                              color: 
                                clinic.status === 'active' ? theme.colors.green[7] :
                                clinic.status === 'pending' ? theme.colors.orange[7] :
                                theme.colors.red[7],
                            }}
                          >
                            {clinic.status === 'active' ? 'Aktif' : clinic.status === 'pending' ? 'Beklemede' : 'Reddedildi'}
                          </Text>
                        </Table.Td>
                        
                        {/* 4. Kullanıcı Sayısı */}
                        <Table.Td c="gray.6">{clinic.user_count}</Table.Td>
                        
                        {/* 5. Kayıt Tarihi */}
                        <Table.Td c="gray.6">{formatDate(clinic.created_at)}</Table.Td>
                        
                        {/* 6. İŞLEMLER (Butonlar buraya taşındı) */}
                        <Table.Td style={{ textAlign: 'center' }}>
                          <Group justify="center" gap="xs"> {/* İşlemleri gruplamak için Group eklendi */}
                            
                            {/* Düzenle Butonu */}
                            <Tooltip label="Düzenle">
                              <Button 
                                variant="light" 
                                size="sm" 
                                onClick={() => handleOpenUpdateModal(clinic)}
                                disabled={!!processingId}
                              >
                                <IconSettings size={16} />
                              </Button>
                            </Tooltip>
                            
                            {/* Sil Butonu */}
                            <Tooltip label="Sil">
                              <Button 
                                variant="light" 
                                color="red" 
                                size="sm" 
                                onClick={() => handleDeleteClinic(clinic.id)}
                                disabled={!!processingId}
                              >
                                <IconTrash size={16} />
                              </Button>
                            </Tooltip>
                            
                          </Group>
                        </Table.Td>
                        
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
            </Paper>
          )}
          
          {/* Logs */}
          {!loading && activeTab === 'logs' && (
            <Stack gap="md">
              <Paper radius="xl" shadow="lg" p="md">
                <Stack gap="md">
                  <Group gap="md">
                    <Select
                      placeholder="Klinik Seç"
                      data={clinicOptions}
                      value={logFilters.tenant_id}
                      onChange={async (value) => {
                        setLogFilters(prev => ({ ...prev, tenant_id: value || '' }));
                        try {
                          setLoading(true);
                          const data = await masterApi.getAllTenantLogs({ ...logFilters, tenant_id: value || '' });
                          setLogs(data);
                        } catch (err: any) {
                          setError(err.response?.data?.message || 'Arama hatası');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      style={{ flex: 1 }}
                      radius="xl"
                      clearable
                    />
                    <Select
                      placeholder="Aksiyon Tipi"
                      data={[
                        { value: '', label: 'Tüm Aksiyonlar' },
                        
                        // Kimlik Doğrulama
                        { value: 'login', label: 'Giriş' },
                        { value: 'logout', label: 'Çıkış' },
                        { value: 'login_failed', label: 'Başarısız Giriş' },
                        { value: 'password_reset_requested', label: 'Şifre Sıfırlama Talebi' },
                        { value: 'password_changed', label: 'Şifre Değiştirildi' },
                        
                        // E-posta İşlemleri
                        { value: 'email_verified', label: 'E-posta Doğrulandı' },
                        { value: 'email_verification_failed', label: 'E-posta Doğrulama Hatası' },
                        { value: 'email_change_verification_sent', label: 'E-posta Değişiklik Doğrulaması Gönderildi' },
                        
                        // Profil İşlemleri
                        { value: 'profile_updated', label: 'Profil Güncellendi' },
                        { value: 'notification_preferences_updated', label: 'Bildirim Tercihleri Güncellendi' },
                        
                        // Hasta İşlemleri
                        { value: 'view_patient', label: 'Hasta Görüntüleme' },
                        { value: 'create_patient', label: 'Hasta Oluşturma' },
                        { value: 'update_patient', label: 'Hasta Güncelleme' },
                        { value: 'delete_patient', label: 'Hasta Silme' },
                        
                        // Hasta Dokümanları
                        { value: 'create_patient_document', label: 'Hasta Dokümanı Ekleme' },
                        { value: 'delete_patient_document', label: 'Hasta Dokümanı Silme' },
                        
                        // Randevu İşlemleri
                        { value: 'create_appointment', label: 'Randevu Oluşturma' },
                        { value: 'update_appointment', label: 'Randevu Güncelleme' },
                        { value: 'delete_appointment', label: 'Randevu Silme' },
                        { value: 'create_quick_appointment', label: 'Hızlı Randevu Oluşturma' },
                        
                        // Tedavi İşlemleri
                        { value: 'create_treatment', label: 'Tedavi Oluşturma' },
                        { value: 'update_treatment', label: 'Tedavi Güncelleme' },
                        { value: 'delete_treatment', label: 'Tedavi Silme' },
                        
                        // Finansal İşlemler
                        { value: 'create_transaction', label: 'İşlem Oluşturma' },
                        { value: 'update_transaction', label: 'İşlem Güncelleme' },
                        { value: 'delete_transaction', label: 'İşlem Silme' },
                        
                        // Fatura İşlemleri
                        { value: 'create_invoice', label: 'Fatura Oluşturma' },
                        { value: 'update_invoice', label: 'Fatura Güncelleme' },
                        { value: 'delete_invoice', label: 'Fatura Silme' },
                        
                        // Anamnez İşlemleri
                        { value: 'submit_anamnesis', label: 'Anamnez Gönderme' },
                        { value: 'approve_anamnesis', label: 'Anamnez Onaylama' },
                        { value: 'reject_anamnesis', label: 'Anamnez Reddetme' },
                        
                        // AI Chat İşlemleri
                        { value: 'create_chat_conversation', label: 'Chat Konuşması Başlatma' },
                        { value: 'send_chat_message', label: 'Chat Mesajı Gönderme' },
                        
                        // Klinik Yönetimi
                        { value: 'clinic_signup_verification_email_sent', label: 'Klinik Kayıt E-postası Gönderildi' },
                        { value: 'clinic_approved', label: 'Klinik Onaylandı' },
                        
                        // Kullanıcı Yönetimi
                        { value: 'user_created', label: 'Kullanıcı Oluşturma' },
                        { value: 'user_updated', label: 'Kullanıcı Güncelleme' },
                        { value: 'user_deleted', label: 'Kullanıcı Silme' },
                      ]}
                      value={logFilters.action_type}
                      onChange={async (value) => {
                        setLogFilters(prev => ({ ...prev, action_type: value || '' }));
                        try {
                          setLoading(true);
                          const data = await masterApi.getAllTenantLogs({ ...logFilters, action_type: value || '' });
                          setLogs(data);
                        } catch (err: any) {
                          setError(err.response?.data?.message || 'Arama hatası');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      style={{ flex: 1 }}
                      radius="xl"
                      clearable
                      searchable
                    />
                    <TextInput
                      placeholder="Kullanıcı Adı Ara... (örn: Aslı, Çap)"
                      value={logFilters.user_name}
                      onChange={(e) => handleUserNameChange(e.target.value)}
                      style={{ flex: 1 }}
                      radius="xl"
                      leftSection={<IconUsers size={16} />}
                      rightSection={
                        logFilters.user_name && (
                          <Button
                            variant="transparent"
                            size="xs"
                            onClick={() => {
                              setLogFilters(prev => ({ ...prev, user_name: '' }));
                              loadAllTenantLogs();
                            }}
                            style={{ padding: 0, minWidth: 'auto' }}
                          >
                            <IconX size={16} />
                          </Button>
                        )
                      }
                    />
                  </Group>
                  <Group gap="md">
                    <TextInput
                      type="date"
                      label="Başlangıç Tarihi"
                      placeholder="Başlangıç tarihi seçin"
                      value={logFilters.start_date}
                      onChange={(e) => setLogFilters(prev => ({ ...prev, start_date: e.target.value }))}
                      style={{ flex: 1 }}
                      radius="xl"
                    />
                    <TextInput
                      type="date"
                      label="Bitiş Tarihi"
                      placeholder="Bitiş tarihi seçin"
                      value={logFilters.end_date}
                      onChange={(e) => setLogFilters(prev => ({ ...prev, end_date: e.target.value }))}
                      style={{ flex: 1 }}
                      radius="xl"
                    />
                    <Button 
                        onClick={async () => {
                          try {
                            setLoading(true);
                            const data = await masterApi.getAllTenantLogs(logFilters);
                            setLogs(data);
                          } catch (err: any) {
                            setError(err.response?.data?.message || 'Arama hatası');
                          } finally {
                            setLoading(false);
                          }
                        }}
                      leftSection={<IconSearch size={20} />} 
                      radius="xl" 
                      disabled={loading}
                      style={{ alignSelf: 'flex-end' }}
                    >
                      Logları Getir
                    </Button>
                  </Group>
                  
                  {/* Aktif filtreler göstergesi */}
                  {(logFilters.user_name || logFilters.tenant_id || logFilters.action_type || logFilters.start_date || logFilters.end_date) && (
                    <Group gap="xs">
                      <Text size="sm" c="gray.6">Aktif Filtreler:</Text>
                      {logFilters.user_name && (
                        <Badge 
                          variant="light" 
                          color="blue"
                          rightSection={
                            <IconX 
                              size={12} 
                              style={{ cursor: 'pointer' }}
                              onClick={() => {
                                setLogFilters(prev => ({ ...prev, user_name: '' }));
                                loadAllTenantLogs();
                              }}
                            />
                          }
                        >
                          Kullanıcı: {logFilters.user_name}
                        </Badge>
                      )}
                      {logFilters.tenant_id && (
                        <Badge 
                          variant="light" 
                          color="grape"
                          rightSection={
                            <IconX 
                              size={12} 
                              style={{ cursor: 'pointer' }}
                              onClick={() => {
                                setLogFilters(prev => ({ ...prev, tenant_id: '' }));
                                loadAllTenantLogs();
                              }}
                            />
                          }
                        >
                          Klinik: {clinicOptions.find(c => c.value === logFilters.tenant_id)?.label}
                        </Badge>
                      )}
                      {logFilters.action_type && (
                        <Badge 
                          variant="light" 
                          color="orange"
                          rightSection={
                            <IconX 
                              size={12} 
                              style={{ cursor: 'pointer' }}
                              onClick={() => {
                                setLogFilters(prev => ({ ...prev, action_type: '' }));
                                loadAllTenantLogs();
                              }}
                            />
                          }
                        >
                          Aksiyon: {logFilters.action_type}
                        </Badge>
                      )}
                      <Button
                        variant="subtle"
                        size="xs"
                        color="red"
                        onClick={() => {
                          setLogFilters({
                            tenant_id: '',
                            action_type: '',
                            user_id: '',
                            user_name: '',
                            start_date: '',
                            end_date: '',
                          });
                          loadAllTenantLogs();
                        }}
                      >
                        Tüm Filtreleri Temizle
                      </Button>
                    </Group>
                  )}
                </Stack>
              </Paper>
                
                <Paper radius="xl" shadow="lg">
                    <ScrollArea style={{ height: 600 }}>
                        <Table miw={1000} verticalSpacing="md" striped highlightOnHover>
                            <Table.Thead bg="gray.0">
                                <Table.Tr>
                                    <Table.Th>Tarih</Table.Th>
                                    <Table.Th>Klinik</Table.Th>
                                    <Table.Th>Kullanıcı</Table.Th>
                                    <Table.Th>Aksiyon</Table.Th>
                                    <Table.Th>Detaylar</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {logs.length === 0 ? (
                                    <Table.Tr>
                                        <Table.Td colSpan={5} style={{ textAlign: 'center' }}>Log kaydı bulunamadı.</Table.Td>
                                    </Table.Tr>
                                ) : (
                                    logs.map(log => (
                                        <Table.Tr key={log.id}>
                                            <Table.Td>
                                                <Text size="sm" c="gray.6">{formatDate(log.created_at)}</Text>
                                            </Table.Td>
                                            <Table.Td>
                                                <Text fw={600} c="gray.8">{log.clinic_name || 'MASTER SYSTEM'}</Text>
                                            </Table.Td>
                                            <Table.Td>
                                                <Tooltip label={log.user_email} openDelay={300}>
                                                    <Text size="sm" fw={500}>{log.user_name || 'Sistem'}</Text>
                                                </Tooltip>
                                            </Table.Td>
                                            <Table.Td>
                                                <Badge 
                                                    color={getLogColor(log.action_type)} 
                                                    variant="light" 
                                                    radius="md"
                                                >
                                                    {log.action_type}
                                                </Badge>
                                            </Table.Td>
                                            <Table.Td>
                                                <Tooltip label={JSON.stringify(log.action_details, null, 2)} multiline w={300} openDelay={300}>
                                                    <Text size="sm" style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {log.target_type && log.target_id ? `Hedef: ${log.target_type} ID: ${log.target_id}` : 'Detaylar mevcut...'}
                                                    </Text>
                                                </Tooltip>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                )}
                            </Table.Tbody>
                        </Table>
                    </ScrollArea>
                </Paper>
            </Stack>
          )}

          {/* Settings */}
          {!loading && activeTab === 'settings' && (
            <Paper radius="xl" shadow="lg" p="xl">
                <Title order={3} fw={700} c="gray.8" mb="xl" style={{ borderBottom: `1px solid ${theme.colors.gray[2]}`, paddingBottom: 10 }}>
                    <IconSettings size={24} style={{ marginRight: 8, verticalAlign: 'middle' }} /> Merkezi Loglama Ayarları
                </Title>
                
                {configLoading ? (
                    <Flex justify="center" p="xl"><Loader /></Flex>
                ) : (
                    <Stack gap="xl">
                        <Alert 
                            icon={<IconAlertCircle size={16} />} 
                            title="Önemli Bilgi" 
                            color="orange"
                            variant="light"
                        >
                            Buradaki ayarlar, **tüm kliniklerin** loglama davranışını merkezi olarak etkilemektedir.
                        </Alert>

                        <Group justify="space-between" align="center" style={{ padding: '15px 0', borderBottom: `1px dashed ${theme.colors.gray[2]}` }}>
                            <Box>
                                <Title order={4} fw={600}>Kullanıcı Giriş/Çıkış Logları</Title>
                                <Text size="sm" c="gray.6">Tüm kiracılarda kullanıcıların sisteme giriş ve çıkış işlemlerinin loglanmasını etkinleştirir.</Text>
                            </Box>
                            <Switch
                                checked={masterConfig.login_logout_logging_enabled}
                                onChange={(event) => setMasterConfig(prev => ({ 
                                    ...prev, 
                                    login_logout_logging_enabled: event.currentTarget.checked 
                                }))}
                                size="lg"
                                onLabel={<IconCheck size={20} />}
                                offLabel={<IconX size={20} />}
                                color="blue"
                            />
                        </Group>
                        
                        <Group justify="space-between" align="center" style={{ padding: '15px 0', borderBottom: `1px dashed ${theme.colors.gray[2]}` }}>
                            <Box>
                                <Title order={4} fw={600}>Hasta Verilerine Erişim Logları</Title>
                                <Text size="sm" c="gray.6">Hasta dosyalarının görüntülenmesi, oluşturulması ve güncellenmesi gibi hassas erişimlerin loglanmasını sağlar.</Text>
                            </Box>
                            <Switch
                                checked={masterConfig.patient_access_logging_enabled}
                                onChange={(event) => setMasterConfig(prev => ({ 
                                    ...prev, 
                                    patient_access_logging_enabled: event.currentTarget.checked 
                                }))}
                                size="lg"
                                onLabel={<IconCheck size={20} />}
                                offLabel={<IconX size={20} />}
                                color="blue"
                            />
                        </Group>
                        
                        <Group justify="space-between" align="center" style={{ padding: '15px 0' }}>
                            <Box>
                                <Title order={4} fw={600}>Randevu İşlemleri Logları</Title>
                                <Text size="sm" c="gray.6">Randevu oluşturma, güncelleme ve silme gibi tüm aksiyonların loglanmasını kontrol eder.</Text>
                            </Box>
                            <Switch
                                checked={masterConfig.appointment_action_logging_enabled}
                                onChange={(event) => setMasterConfig(prev => ({ 
                                    ...prev, 
                                    appointment_action_logging_enabled: event.currentTarget.checked 
                                }))}
                                size="lg"
                                onLabel={<IconCheck size={20} />}
                                offLabel={<IconX size={20} />}
                                color="blue"
                            />
                        </Group>
                        
                        <Group justify="space-between" align="center" style={{ padding: '15px 0' }}>
                            <Box>
                                <Title order={4} fw={600}>Tedavi İşlemleri Logları</Title>
                                <Text size="sm" c="gray.6">Tedavi oluşturma, güncelleme ve silme gibi tüm aksiyonların loglanmasını kontrol eder.</Text>
                            </Box>
                            <Switch
                                checked={masterConfig.treatment_action_logging_enabled}
                                onChange={(event) => setMasterConfig(prev => ({ 
                                    ...prev, 
                                    treatment_action_logging_enabled: event.currentTarget.checked 
                                }))}
                                size="lg"
                                onLabel={<IconCheck size={20} />}
                                offLabel={<IconX size={20} />}
                                color="blue"
                            />
                        </Group>

                        <Group justify="space-between" align="center" style={{ padding: '15px 0' }}>
                            <Box>
                                <Title order={4} fw={600}>İşlem Logları</Title>
                                <Text size="sm" c="gray.6">İşlem oluşturma, güncelleme ve silme gibi tüm aksiyonların loglanmasını kontrol eder.</Text>
                            </Box>
                            <Switch
                                checked={masterConfig.transaction_action_logging_enabled}
                                onChange={(event) => setMasterConfig(prev => ({ 
                                    ...prev, 
                                    transaction_action_logging_enabled: event.currentTarget.checked 
                                }))}
                                size="lg"
                                onLabel={<IconCheck size={20} />}
                                offLabel={<IconX size={20} />}
                                color="blue"
                            />
                        </Group>

                        <Group justify="space-between" align="center" style={{ padding: '15px 0' }}>
                            <Box>
                                <Title order={4} fw={600}>Fatura İşlemleri Logları</Title>
                                <Text size="sm" c="gray.6">Fatura oluşturma, güncelleme ve silme gibi tüm aksiyonların loglanmasını kontrol eder.</Text>
                            </Box>
                            <Switch
                                checked={masterConfig.invoice_action_logging_enabled}
                                onChange={(event) => setMasterConfig(prev => ({ 
                                    ...prev, 
                                    invoice_action_logging_enabled: event.currentTarget.checked 
                                }))}
                                size="lg"
                                onLabel={<IconCheck size={20} />}
                                offLabel={<IconX size={20} />}
                                color="blue"
                            />
                        </Group>

                        <Group justify="space-between" align="center" style={{ padding: '15px 0' }}>
                            <Box>
                                <Title order={4} fw={600}>User Logları</Title>
                                <Text size="sm" c="gray.6">User oluşturma, güncelleme ve silme gibi tüm aksiyonların loglanmasını kontrol eder.</Text>
                            </Box>
                            <Switch
                                checked={masterConfig.user_action_logging_enabled}
                                onChange={(event) => setMasterConfig(prev => ({ 
                                    ...prev, 
                                    user_action_logging_enabled: event.currentTarget.checked 
                                }))}
                                size="lg"
                                onLabel={<IconCheck size={20} />}
                                offLabel={<IconX size={20} />}
                                color="blue"
                            />
                        </Group>
                    </Stack>
                )}
                
                <Flex justify="flex-end" mt="xl">
                    <Button
                        onClick={handleLogConfigUpdate}
                        loading={configLoading}
                        color="blue"
                        leftSection={<IconSettings size={20} />}
                        radius="xl"
                        size="lg"
                        disabled={configLoading}
                    >
                        Ayarları Kaydet
                    </Button>
                </Flex>
            </Paper>
          )}
        </ScrollArea>
      </Flex>
      {/* Silme Onay Modalı */}
      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={<Text fw={700} c="red">Klinik Silme Onayı</Text>}
        centered
      >
        <Text>
          <Text span fw={700}>{clinicToDelete}</Text> ID'li kliniği **kalıcı olarak silmek** istediğinizden emin misiniz? 
          Bu işlem kliniğin durumunu 'deleted' olarak değiştirecek ve kullanıcılarını deaktif edecektir.
        </Text>
        <Group justify="flex-end" mt="xl">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>İptal</Button>
          <Button 
            color="red" 
            onClick={confirmDeleteClinic} 
            loading={processingId === clinicToDelete}
            disabled={!!processingId && processingId !== clinicToDelete}
          >
            Kliniği Sil
          </Button>
        </Group>
      </Modal>

      {/* Güncelleme Modalı */}
      <Modal
        opened={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        title={<Title order={3}>Klinik Düzenle: {clinicToUpdate?.clinic_name}</Title>}
        centered
      >
        {clinicToUpdate && (
          <Stack gap="md">
            <TextInput
              label="Klinik Adı"
              placeholder="Klinik Adı"
              value={updateFormData.clinic_name || ''}
              onChange={(event) => setUpdateFormData(prev => ({ ...prev, clinic_name: event.currentTarget.value }))}
            />
            <TextInput
              label="İletişim E-mail"
              placeholder="Email"
              value={updateFormData.contact_email || ''}
              onChange={(event) => setUpdateFormData(prev => ({ ...prev, contact_email: event.currentTarget.value }))}
            />
            <Select
              label="Durum"
              placeholder="Klinik Durumu Seç"
              data={[
                { value: 'active', label: 'Aktif' },
                { value: 'pending', label: 'Beklemede' },
                { value: 'rejected', label: 'Reddedildi' },
              ]}
              value={updateFormData.status || ''}
              onChange={(value) => setUpdateFormData(prev => ({ ...prev, status: value as Clinic['status'] }))}
            />
            
            <Group justify="flex-end" mt="lg">
              <Button variant="outline" onClick={() => setUpdateModalOpen(false)}>İptal</Button>
              <Button 
                onClick={handleUpdateClinic} 
                loading={processingId === clinicToUpdate.id}
                disabled={!!processingId && processingId !== clinicToUpdate.id}
              >
                Kaydet ve Güncelle
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Flex>
  );
};

export default MasterPanel;