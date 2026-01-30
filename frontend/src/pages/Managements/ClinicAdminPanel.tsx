import React, { useState, useEffect, useCallback, useRef } from 'react';
import { IconUsers, IconActivity, IconSettings, IconLogout, IconMenu, IconX, IconPlus, IconEdit, IconTrash, IconShield, IconStethoscope, IconSitemap, IconSearch, IconFilter, IconAlertCircle, IconClipboardText, IconLayoutDashboard } from '@tabler/icons-react';
import { Box, Button, Flex, Group, Paper, Stack, Text, Title, TextInput, Checkbox, Select, Grid, useMantineTheme, DefaultMantineColor, Loader, Alert, Modal} from '@mantine/core'; 
import { useNavigate } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../../contexts/AuthContext';

import api from '../../services/api'; 

type ApiDataResponse<T> = T | { data: T }; 

const clinicApi = {
  getUsers: async (isMasterAdmin?: boolean): Promise<User[]> => {
    const endpoint = isMasterAdmin ? '/users/master/all-users' : '/users';
    const response = await api.get<ApiDataResponse<User[]>>(endpoint);
      
      if (Array.isArray(response.data)) {
          return response.data;
      }
      
      if (typeof response.data === 'object' && response.data !== null && 'data' in response.data && Array.isArray((response.data as any).data)) {
          return (response.data as any).data;
      }
      
      return response.data as unknown as User[]; 
  },
  
  getTenantInfo: async (): Promise<ClinicInfo> => {
      const response = await api.get('/auth/tenant-info');
      return response.data;
  },
  
  getLogs: async (params?: any, isMasterAdmin?: boolean): Promise<Log[]> => {
    const endpoint = isMasterAdmin ? '/logs/all-tenants' : '/logs';
    const response = await api.get<ApiDataResponse<Log[]>>(endpoint, { params });
      
      if (Array.isArray(response.data)) {
          return response.data;
      }
      
      if (typeof response.data === 'object' && response.data !== null && 'data' in response.data && Array.isArray((response.data as any).data)) {
          return (response.data as any).data;
      }
      
      return response.data as unknown as Log[];
  },
  
  createUser: async (userData: any): Promise<User> => (await api.post<User>('/users', userData)).data,
  updateUser: async (userId: number, userData: any): Promise<{ message: string }> => (await api.put<{ message: string }>(`/users/${userId}`, userData)).data,
  deleteUser: async (userId: number): Promise<{ message: string }> => (await api.delete<{ message: string }>(`/users/${userId}`)).data,  toggleUserStatus: async (userId: number): Promise<{ message: string }> => (await api.patch<{ message: string }>(`/users/${userId}/toggle-status`)).data,
  getLogConfig: async (): Promise<LogConfig> => (await api.get<LogConfig>('/logs/config')).data,
  updateLogConfig: async (config: any): Promise<{ message: string }> => (await api.put<{ message: string }>('/logs/config', config)).data,
  logout: async (): Promise<{ message: string }> => (await api.post<{ message: string }>('/auth/logout')).data,
};

type UserRole = 'doctor' | 'assistant' | 'secretary' | 'clinic_admin' | 'master_admin';

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

interface ClinicInfo {
  name: string;
  admin: string;
  tenantEmail: string;
  userEmail: string;
}

interface Log {
  id: number;
  user_id: number;
  action_type: string;
  created_at: string;
  action_details?: any;
  user_name?: string;
  user_email?: string;
  clinic_name?: string;
}

interface LogConfig {
  login_logout_logging_enabled: boolean;
  patient_access_logging_enabled: boolean;
  appointment_action_logging_enabled: boolean;
  treatment_action_logging_enabled: boolean;
  transaction_action_logging_enabled: boolean;
  invoice_action_logging_enabled: boolean;
  user_action_logging_enabled: boolean;
}

interface Stats {
  totalUsers: number;
  activeUsers: number;
  doctors: number;
  secretary: number;
}

interface NavButtonProps {
  tab: string;
  label: string;
  icon: React.ElementType; 
  activeTab: string;
  setActiveTab: (tab: string) => void;
  sidebarOpen: boolean;
}

interface StatsCardProps {
    title: string;
    value: number;
    icon: React.ElementType;
    color: DefaultMantineColor;
    border: DefaultMantineColor;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon: Icon, color, border }) => {
    const theme = useMantineTheme();
    return (
        <Paper 
            shadow="lg" 
            p="xl" 
            radius="xl" 
            withBorder
            style={{ 
                borderTop: `4px solid ${theme.colors[border][6]}`,
                transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = theme.shadows.xl;
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = theme.shadows.lg;
            }}
        >
            <Group justify="space-between">
                <Box>
                    <Text c="gray.6" size="sm" fw={500}>{title}</Text>
                    <Text size="30px" fw={800} mt={3} c={`${color}.7`}>{value}</Text>
                </Box>
                <Box w={48} h={48} bg={`${color}.0`} style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={28} color={theme.colors[color][6]} />
                </Box>
            </Group>
        </Paper>
    );
};

interface LogSettingProps {
    title: string;
    description: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled: boolean;
}

const LogSetting: React.FC<LogSettingProps> = ({ title, description, checked, onChange, disabled }) => {
    return (
        <Paper withBorder p="md" radius="lg" style={{ transition: 'background-color 0.2s' }}>
            <Group justify="space-between">
                <Box style={{ flex: 1 }}>
                    <Text fw={600}>{title}</Text>
                    <Text size="sm" c="gray.6">{description}</Text>
                </Box>
                <Checkbox 
                    checked={checked} 
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.currentTarget.checked)}
                    color="teal"
                    size="lg"
                    disabled={disabled}
                />
            </Group>
        </Paper>
    );
};

const NavButton: React.FC<NavButtonProps> = ({ tab, label, icon: Icon, activeTab, setActiveTab, sidebarOpen }) => {
    const theme = useMantineTheme();
    const isActive = activeTab === tab;
    
    return (
        <Button
          fullWidth
          variant={isActive ? 'filled' : 'subtle'}
          color={isActive ? 'teal' : 'white'}
          onClick={() => setActiveTab(tab)}
          leftSection={<Icon size={20} />}
          style={{
            padding: '12px 16px',
            borderRadius: theme.radius.xl,
            justifyContent: sidebarOpen ? 'flex-start' : 'center',
            opacity: sidebarOpen ? 1 : 0.8,
            minWidth: sidebarOpen ? 'auto' : 0,
            backgroundColor: isActive ? theme.colors.teal[6] : 'transparent',
            transition: 'all 0.2s ease',
          }}
        >
          {sidebarOpen ? label : ''}
        </Button>
    );
};

const ClinicPanel: React.FC = () => {
  const navigate = useNavigate();
  const theme = useMantineTheme();

  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<string>('users');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showAddUser, setShowAddUser] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [editingError, setEditingError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false); // Güncelleme yüklenme durumu

  // Veri State'leri
  const [clinicInfo, setClinicInfo] = useState<ClinicInfo>({ name: '', admin: '', tenantEmail: '',userEmail: ''}); 
  const [users, setUsers] = useState<User[]>([]); 
  const [logs, setLogs] = useState<Log[]>([]);
  const [logConfig, setLogConfig] = useState<LogConfig>({ 
    login_logout_logging_enabled: false, 
    patient_access_logging_enabled: false, 
    appointment_action_logging_enabled: false,
    treatment_action_logging_enabled: false,
    transaction_action_logging_enabled: false,
    invoice_action_logging_enabled: false,
    user_action_logging_enabled: false,
  });

  // Yeni Kullanıcı Form State
  const [newUser, setNewUser] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password:'',
    role: '' as UserRole | '',
  });
  const [newUserError, setNewUserError] = useState<string | null>(null);
  const [isCreatingUser, setIsCreatingUser] = useState<boolean>(false);

  // Rol kontrolü ve yetkilendirme
  const checkAuthorization = useCallback(async () => {
    try {
        const response = await api.get<any>('/auth/me'); 
        const role = response.data?.user?.role || response.data?.role;
        
        setUserRole(role);

        if (role === 'clinic_admin' || role === 'master_admin') {
            setIsAuthorized(true);
        } else {
            setIsAuthorized(false);
            navigate('/dashboard', { replace: true }); 
            notifications.show({
                title: 'Yetkisiz Erişim',
                message: 'Bu sayfaya erişim yetkiniz bulunmamaktadır.',
                color: 'red',
            });
        }
    } catch (e) {
        console.error("Yetkilendirme Kontrol Hatası:", e);
        setIsAuthorized(false);
        navigate('/login', { replace: true }); 
    }
  }, [navigate]);

  // Veri Çekme İşlemleri
  const fetchClinicInfo = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      const data = await clinicApi.getTenantInfo();
      setClinicInfo(data);
    } catch (e) {
      console.error("Fetch Clinic Info Error:", e);
      setClinicInfo({ 
        name: 'Bilinmeyen Klinik', 
        admin: 'N/A', 
        tenantEmail: 'N/A',
        userEmail: 'N/A' 
      });
    }
  }, [isAuthorized]);

  const fetchUsers = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      setLoading(true);
      const isMasterAdmin = userRole === 'master_admin';
      const data = await clinicApi.getUsers(isMasterAdmin); 
  
      const filteredUsers = data.filter((user: any) => user.role !== 'master_admin');
  
      setUsers(filteredUsers); 
      setError(null);
    } catch (e) {
      setError("Kullanıcılar yüklenirken hata oluştu. Token geçerliliğini veya Backend durumunu kontrol edin.");
      console.error("Fetch Users Error:", e);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthorized]);  

  const fetchLogsAndConfig = useCallback(async () => {
    if (!isAuthorized) return;
    try {
        setLoading(true);
        if (activeTab === 'logs') {
            const isMasterAdmin = userRole === 'master_admin';
            const logsData = await clinicApi.getLogs({}, isMasterAdmin);
            setLogs(logsData || []);
        } else if (activeTab === 'settings') {
            const configData = await clinicApi.getLogConfig();
            setLogConfig(configData); 
        }
        setError(null);
    } catch (e) {
        setError(`${activeTab === 'logs' ? 'Log' : 'Ayar'} verileri yüklenirken hata oluştu. Backend'i kontrol edin.`);
        console.error(`Fetch ${activeTab} Error:`, e);
        if (activeTab === 'logs') setLogs([]);
    } finally {
        setLoading(false);
    }
  }, [activeTab,isAuthorized, userRole]);

  useEffect(() => {
    if (isAuthorized) {
      fetchClinicInfo();
    }
  }, [isAuthorized, fetchClinicInfo]);

  useEffect(() => {
    if (isAuthorized) {
      if (activeTab === 'users') {
          fetchUsers();
      } else {
          fetchLogsAndConfig();
      }
    }
  }, [activeTab, isAuthorized, fetchUsers, fetchLogsAndConfig]);

  useEffect(() => {
    checkAuthorization();
  }, [checkAuthorization]);

  useEffect(() => {
    if (!isAuthorized) return;

    const interval = setInterval(() => {
      fetchLogsAndConfig();
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchLogsAndConfig, isAuthorized]);

  useEffect(() => {
    if (activeTab === "dashboard") {
      navigate("/dashboard");
    }
  }, [activeTab]);

  const roleLabels: Record<UserRole, string> = {
    doctor: 'Doktor',
    assistant: 'Asistan',
    secretary: 'Sekreter',
    clinic_admin: 'Klinik Admin',
    master_admin: 'Master Admin'
  };

  const deleteUser = async (userId: number) => {
    if (!window.confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return;
    try {
        await clinicApi.deleteUser(userId); 
        setUsers(prev => prev.filter(u => u.id !== userId)); 
        alert('Kullanıcı başarıyla silindi');
    } catch (e) {
        console.error('Delete user error:', e);
        alert('Silme işleminde hata oluştu: ' + (e as Error).message);
    }
  };

  const toggleUserStatus = async (userId: number) => {
    const originalUsers = [...users];
    try {
        setUsers(prev => prev.map(u => 
          u.id === userId ? {...u, is_active: !u.is_active} : u
        ));
        await clinicApi.toggleUserStatus(userId);
    } catch (e) {
        setUsers(originalUsers);
        console.error('Toggle status error:', e);
        alert('Durum güncelleme işleminde hata oluştu: ' + (e as Error).message);
    }
  };

  const handleCreateUser = async () => {
    setNewUserError(null);
    if (!newUser.first_name || !newUser.last_name || !newUser.email || !newUser.password || !newUser.role) {
        setNewUserError('Lütfen tüm alanları doldurun.');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newUser.email)) {
        setNewUserError('Geçerli bir email adresi girin.');
        return;
    }

    setIsCreatingUser(true);
    try {
        await clinicApi.createUser(newUser);
        await fetchUsers();
        setNewUser({ first_name: '', last_name: '', email: '', password:'', role: '' });
        setShowAddUser(false);
        alert('Yeni kullanıcı başarıyla oluşturuldu.');
    } catch (e) {
        console.error('Create user error:', e);
        setNewUserError('Kullanıcı oluşturulurken bir hata oluştu: ' + (e as Error).message);
    } finally {
        setIsCreatingUser(false);
    }
};

  const handleLogConfigChange = async (key: keyof LogConfig, value: boolean) => {
    const oldConfig = { ...logConfig };
    const newConfig = { ...logConfig, [key]: value };
    
    setLogConfig(newConfig);
    
    try {
      await clinicApi.updateLogConfig(newConfig);
    } catch (e) {
      console.error('Log ayarı güncellenemedi:', e);
      setLogConfig(oldConfig);
      alert('Log ayarı güncellenirken hata oluştu: ' + (e as Error).message);
    }
  };
  const startEditUser = (user: User) => {
    setEditingUser({ 
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role,
      // Şifre alanı güncelleme formunda boş kalır
    });
    setEditingError(null);
    setIsEditing(true);
  };

const handleUpdateUser = async (updateData: { first_name: string; last_name: string; email: string; role: UserRole }) => {
  setEditingError(null);
  
  if (!editingUser?.id || !updateData.first_name || !updateData.last_name || !updateData.email || !updateData.role) {
      setEditingError('Lütfen tüm zorunlu alanları doldurun.');
      return;
  }

  setIsUpdating(true);

  try {
      await clinicApi.updateUser(editingUser.id, updateData);
      
      setUsers(prev => prev.map(u => 
          u.id === editingUser.id ? { ...u, ...updateData, is_active: u.is_active } : u
      ));

      setIsEditing(false);
      setEditingUser(null);
      alert('Kullanıcı bilgileri başarıyla güncellendi.');
  } catch (e) {
      console.error('Update user error:', e);
      setEditingError('Kullanıcı güncellenirken bir hata oluştu: ' + (e as Error).message);
  } finally {
      setIsUpdating(false);
  }
};

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Geçersiz Tarih';
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getLogActionDescription = (log: Log, currentUsers: User[]) => {
    const safeUsers = currentUsers || [];

    // Backend gelen isim varsa onu kullan
    const backendName = log.user_name;

    const user = safeUsers.find(u => u.id === log.user_id) || { 
        first_name: 'Bilinmeyen', 
        last_name: 'Kullanıcı', 
        email: 'N/A' 
    };

    const username = backendName || `${user.first_name} ${user.last_name}`;


    let action = 'Bilinmeyen Eylem';
    let type = log.action_type;

    switch (log.action_type) {
        case 'login': action = 'Giriş yaptı'; break;
        case 'logout': action = 'Çıkış yaptı'; break;
        case 'view_patient': action = `Hasta kaydı görüntüledi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'update_patient': action = `Hasta bilgisi güncelledi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'create_appointment': action = `Randevu oluşturdu${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'update_appointment': action = `Randevu bilgisini güncelledi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'delete_appointment': action = `Randevu sildi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'create_treatment': action = `Tedavi oluşturdu${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'update_treatment': action = `Tedavi bilgisini güncelledi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'delete_treatment': action = `Tedavi sildi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'create_transaction': action = `İşlem oluşturdu${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'update_transaction': action = `İşlem bilgisini güncelledi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'delete_transaction': action = `İşlem sildi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'create_invoice': action = `Fatura oluşturdu${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'update_invoice': action = `Fatura bilgisini güncelledi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'delete_invoice': action = `Fatura sildi${log.action_details?.identity_number ? ` (TC: ${log.action_details.identity_number})` : ''}`; break;
        case 'user_created': action = `Kişi Oluşturdu${log.action_details?.created_user_id ? ` (ID: ${log.action_details.created_user_id})` : ''}`; break;
        case 'user_updated': action = `Kişi Güncelledi${log.action_details?.created_user_id ? ` (ID: ${log.action_details.created_user_id})` : ''}`; break;
        case 'user_deleted': action = `Kişi Sildi${log.action_details?.created_user_id ? ` (ID: ${log.action_details.created_user_id})` : ''}`; break;
        default: action = log.action_type;
    }

    const timeAgo = (dateString: string) => {
        const seconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
        let interval = seconds / 31536000;
        if (interval > 1) return Math.floor(interval) + " yıl önce";
        interval = seconds / 2592000;
        if (interval > 1) return Math.floor(interval) + " ay önce";
        interval = seconds / 86400;
        if (interval > 1) return Math.floor(interval) + " gün önce";
        interval = seconds / 3600;
        if (interval > 1) return Math.floor(interval) + " saat önce";
        interval = seconds / 60;
        if (interval > 1) return Math.floor(interval) + " dakika önce";
        return Math.floor(seconds) + " saniye önce";
    };

    const time = timeAgo(log.created_at);
    return { user: username, action, type, time };
  };
  
  const filteredUsers = users.filter(user =>
    `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    roleLabels[user.role].toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats: Stats = {
    totalUsers: users.length,
    activeUsers: users.filter(u => u.is_active).length,
    doctors: users.filter(u => u.role === 'doctor').length,
    secretary: users.filter(u => u.role === 'assistant' || u.role === 'secretary').length
  };

  const tealGradientStyle = {
      backgroundImage: `linear-gradient(180deg, ${theme.colors.teal[7]}, ${theme.colors.teal[9]})`,
      color: 'white',
      transition: 'width 0.3s ease-in-out',
      height: '100vh',
      flexShrink: 0,
      boxShadow: theme.shadows.xl
  };

  const { logout } = useAuth();
  
  const handleLogout = async () => {
    if (!window.confirm('Çıkış yapmak istediğinize emin misiniz?')) return;
    
    try {
      await clinicApi.logout();
      await logout(); // AuthContext
      delete api.defaults.headers.common['Authorization'];
      navigate('/login', { replace: true });
    } catch (e) {
      await logout();
      delete api.defaults.headers.common['Authorization'];
      navigate('/login', { replace: true });
    }
  };
  
  const getInitials = (firstName?: string, lastName?: string): string => {
    const f = firstName?.trim()?.[0] || '';
    const l = lastName?.trim()?.[0] || '';
    return `${f}${l}`.toUpperCase();
  };

  const EditUserModal: React.FC = () => {
    const [localFormData, setLocalFormData] = useState({
      first_name: '',
      last_name: '',
      email: '',
      role: '' as UserRole | ''
    });

    useEffect(() => {
      if (editingUser && isEditing) {
        setLocalFormData({
          first_name: editingUser.first_name || '',
          last_name: editingUser.last_name || '',
          email: editingUser.email || '',
          role: editingUser.role || ''
        });
      }
    }, []);

    if (!editingUser) return null;

    const handleLocalUpdate = () => {
      if (!localFormData.role) {
        setEditingError('Lütfen bir rol seçin.');
        return;
      }

      const updateData = {
        first_name: localFormData.first_name,
        last_name: localFormData.last_name,
        email: localFormData.email,
        role: localFormData.role as UserRole
      };
      handleUpdateUser(updateData);
    };
    if (!userRole || (!['clinic_admin', 'master_admin'].includes(userRole) && !isAuthorized)) {
      // Eğer henüz rol kontrolü bitmediyse veya yetkisizse yükleniyor ekranı göster
      return (
        <Flex justify="center" align="center" style={{ height: '100vh', flexDirection: 'column' }}>
          <Loader size="lg" color="teal" />
          <Text mt="md">Yetkilendirme kontrol ediliyor...</Text>
        </Flex>
      );
  }
    return (
        <Modal
            opened={isEditing}
            onClose={() => setIsEditing(false)}
            title={<Title order={3}>Kullanıcı Düzenle: {editingUser.first_name} {editingUser.last_name}</Title>}
            centered
            size="lg"
            radius="xl"
        >
            <Stack gap="md">
                {editingError && (
                    <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" withCloseButton onClose={() => setEditingError(null)}>
                        {editingError}
                    </Alert>
                )}

                <Grid gutter="md">
                    <Grid.Col span={6}>
                        <TextInput
                            label="Ad"
                            placeholder="Adı"
                            value={localFormData.first_name}
                            onChange={(e) => setLocalFormData(prev => ({ ...prev, first_name: e.currentTarget.value }))}
                            radius="md"
                            required
                        />
                    </Grid.Col>
                    <Grid.Col span={6}>
                        <TextInput
                            label="Soyad"
                            placeholder="Soyadı"
                            value={localFormData.last_name}
                            onChange={(e) => setLocalFormData(prev => ({ ...prev, last_name: e.currentTarget.value }))}
                            radius="md"
                            required
                        />
                    </Grid.Col>
                    <Grid.Col span={6}>
                        <TextInput
                            label="Email"
                            placeholder="Email adresi"
                            type="email"
                            value={localFormData.email}
                            onChange={(e) => setLocalFormData(prev => ({ ...prev, email: e.currentTarget.value }))}
                            radius="md"
                            required
                        />
                    </Grid.Col>
                    <Grid.Col span={6}>
                        <Select
                            label="Rol"
                            placeholder="Kullanıcı Rolü"
                            value={localFormData.role}
                            onChange={(value) => setLocalFormData(prev => ({ ...prev, role: value as UserRole }))}
                            data={[
                                { value: 'doctor', label: 'Doktor' },
                                { value: 'assistant', label: 'Asistan' },
                                { value: 'secretary', label: 'Sekreter' },
                                { value: 'clinic_admin', label: 'Klinik Admin' },
                            ]}
                            radius="md"
                            required
                        />
                    </Grid.Col>
                </Grid>

                <Group mt="xl" justify="flex-end">
                    <Button variant="default" onClick={() => setIsEditing(false)} radius="xl">
                        İptal
                    </Button>
                    <Button 
                        onClick={handleLocalUpdate} 
                        leftSection={isUpdating ? <Loader color="white" size="xs" /> : <IconEdit size={20} />}
                        color="teal"
                        radius="xl"
                        disabled={isUpdating}
                    >
                        Güncelle
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
  };

  return (
    <>
    <Flex style={{ height: '100vh', backgroundColor: theme.colors.gray[0] }}>
      {/* Sidebar */}
      <Box
        style={{
          ...tealGradientStyle,
          width: sidebarOpen ? 256 : 80,
          display: 'flex',
          flexDirection: 'column',
          zIndex: 10,
        }}
      >
        <Flex p="md" align="center" justify="space-between" style={{ borderBottom: `1px solid ${theme.colors.teal[6]}` }}>
          {sidebarOpen && (
            <Box style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}>
              <Title order={3} c="white" fw={800} style={{ letterSpacing: '0.5px' }}>{clinicInfo.name || 'Klinik Paneli'}</Title>
              <Text size="xs" c="teal.2" mt={3}>Yönetim Paneli</Text>
            </Box>
          )}
          <Button 
            onClick={() => setSidebarOpen(!sidebarOpen)} 
            variant="transparent" 
            color="white"
            style={{ minWidth: 32, padding: 8 }}
            title={sidebarOpen ? 'Menüyü Daralt' : 'Menüyü Genişlet'}
          >
            {sidebarOpen ? <IconX size={20} /> : <IconMenu size={20} />}
          </Button>
        </Flex>

        <Stack p="md" gap="sm" style={{ flexGrow: 1 }}>
          <NavButton tab="users" label="Kullanıcı Yönetimi" icon={IconUsers} activeTab={activeTab} setActiveTab={setActiveTab} sidebarOpen={sidebarOpen} />
          <NavButton tab="logs" label="Aktivite Logları" icon={IconActivity} activeTab={activeTab} setActiveTab={setActiveTab} sidebarOpen={sidebarOpen} />
          <NavButton tab="dashboard" label="Dashboard'a Git" icon={IconLayoutDashboard} activeTab={activeTab} setActiveTab={setActiveTab} sidebarOpen={sidebarOpen} />
          <NavButton tab="settings" label="Ayarlar" icon={IconSettings} activeTab={activeTab} setActiveTab={setActiveTab} sidebarOpen={sidebarOpen} />
        </Stack>

        <Box p="md" style={{ borderTop: `1px solid ${theme.colors.teal[6]}` }}>
          <Button
            fullWidth
            variant="subtle"
            color="white"
            leftSection={<IconLogout size={20} />}
            onClick={handleLogout} 
            style={{
              padding: '12px 16px',
              borderRadius: theme.radius.xl,
              justifyContent: sidebarOpen ? 'flex-start' : 'center',
              backgroundColor: 'transparent',
              transition: 'all 0.2s ease',
            }}
            title="Çıkış Yap"
          >
            {sidebarOpen ? 'Çıkış Yap' : ''}
          </Button>
        </Box>
      </Box>
      
      {/* Ana İçerik */}
      <Flex direction="column" style={{ flexGrow: 1, overflow: 'hidden' }}>
        {/* Header */}
        <Box component="header" bg="white" p="md" style={{ borderBottom: `1px solid ${theme.colors.gray[2]}`, boxShadow: theme.shadows.xs }}>
          <Group justify="space-between">
            <Box>
              <Title order={2} c="gray.8" fw={700}>
                {activeTab === 'users' && 'Kullanıcı Yönetimi'}
                {activeTab === 'logs' && 'Aktivite Logları'}
                {activeTab === 'settings' && 'Ayarlar'}
              </Title>
              <Text c="gray.6" size="sm" mt={3}>
                {activeTab === 'users' && `${users.length} kullanıcı kayıtlı`}
                {activeTab === 'logs' && 'Son aktiviteleri görüntüleyin'}
                {activeTab === 'settings' && 'Sistem ayarlarını yönetin'}
              </Text>
            </Box>
            <Group gap="sm">
              <Box w={40} h={40} bg="teal.6" style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', boxShadow: theme.shadows.sm }}>
                {getInitials(clinicInfo.admin.split(' ')[0] || '', clinicInfo.admin.split(' ')[1] || '')}
              </Box>
              
              <Box>
                <Text size="sm" fw={600}>{clinicInfo.admin || 'Admin'}</Text>
                
                {/* 1. Kullanıcının E-posta Adresi (Oturum Açan) */}
                <Text size="xs" c="gray.5">Kullanıcı: {clinicInfo.userEmail || 'kullanici@clinic.com'}</Text> 
                
                {/* 2. Kliniğin E-posta Adresi (Tenant) */}
                <Text size="xs" c="gray.5">Klinik: {clinicInfo.tenantEmail || 'admin@clinic.com'}</Text> 
              </Box>
            </Group>
          </Group>
        </Box>

        {/* İçerik Alanı */}
        <Box style={{ flexGrow: 1, overflowY: 'auto', padding: theme.spacing.xl }}>
          
          {error && (
            <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mb="xl" withCloseButton onClose={() => setError(null)}>
                {error}
            </Alert>
          )}

          {/* Stats Cards (Sadece Kullanıcı Sekmesinde) */}
          {activeTab === 'users' && !loading && (
            <Grid mb="xl">
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Toplam Kullanıcı" value={stats.totalUsers} icon={IconUsers} color="teal" border="teal"/>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Aktif Kullanıcı" value={stats.activeUsers} icon={IconShield} color="green" border="green"/>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard title="Doktor" value={stats.doctors} icon={IconStethoscope} color="blue" border="blue"/>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <StatsCard   title={`Sekreter / Asistan`}  value={stats.secretary} icon={IconSitemap} color="orange" border="orange"/>
              </Grid.Col>
            </Grid>
          )}

          {/* Yeni Kullanıcı Ekleme Formu */}
          {activeTab === 'users' && showAddUser && (
            <Paper radius="xl" shadow="xl" p="xl" mb="xl" style={{ borderTop: `4px solid ${theme.colors.teal[6]}` }}>
              <Title order={3} mb="md">Yeni Kullanıcı Ekle</Title>
              <Grid gutter="md">
                <Grid.Col span={{ base: 12, sm: 6, lg: 2 }}>
                  <TextInput
                    label="Ad"
                    placeholder="Adı"
                    value={newUser.first_name}
                    onChange={(e) => setNewUser(prev => ({ ...prev, first_name: e.currentTarget.value }))}
                    radius="md"
                    required
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6, lg: 2 }}>
                  <TextInput
                    label="Soyad"
                    placeholder="Soyadı"
                    value={newUser.last_name}
                    onChange={(e) => setNewUser(prev => ({ ...prev, last_name: e.currentTarget.value }))}
                    radius="md"
                    required
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6, lg: 2 }}>
                  <TextInput
                    label="Email"
                    placeholder="Email adresi"
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser(prev => ({ ...prev, email: e.currentTarget.value }))}
                    radius="md"
                    required
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6, lg: 2 }}>
                  <TextInput
                    label="Şifre"
                    placeholder="Şifre"
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser(prev => ({ ...prev, password: e.currentTarget.value }))}
                    radius="md"
                    required
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6, lg: 2 }}>
                  <Select
                    label="Rol"
                    placeholder="Kullanıcı Rolü"
                    value={newUser.role}
                    onChange={(value) => setNewUser(prev => ({ ...prev, role: value as UserRole }))}
                    data={[
                      { value: 'doctor', label: 'Doktor' },
                      { value: 'assistant', label: 'Asistan' },
                      { value: 'secretary', label: 'Sekreter' },
                      { value: 'clinic_admin', label: 'Klinik Admin' },
                    ]}
                    radius="md"
                    required
                  />
                </Grid.Col>
              </Grid>

              {newUserError && (
                <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mt="md" withCloseButton onClose={() => setNewUserError(null)}>
                  {newUserError}
                </Alert>
              )}

              <Group mt="xl" justify="flex-end">
                <Button variant="default" onClick={() => {
                  setShowAddUser(false);
                  setNewUserError(null);
                  setNewUser({ first_name: '', last_name: '', email: '', password:'', role: '' });
                }} radius="xl">
                  İptal
                </Button>
                <Button 
                  onClick={handleCreateUser} 
                  leftSection={isCreatingUser ? <Loader color="white" size="xs" /> : <IconPlus size={20} />}
                  color="teal"
                  radius="xl"
                  disabled={isCreatingUser}
                >
                  Kullanıcı Oluştur
                </Button>
              </Group>
            </Paper>
          )}

          {/* Users Tablosu */}
          {activeTab === 'users' && (
            <Paper radius="xl" shadow="xl" p="md">
              <Stack gap="md">
                <Group justify="space-between">
                  <TextInput
                    leftSection={<IconSearch size={20} />}
                    placeholder="Kullanıcı ara..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.currentTarget.value)}
                    style={{ flexGrow: 1, maxWidth: 400 }}
                    radius="xl"
                  />
                  <Group gap="sm">
                    <Button variant="default" leftSection={<IconFilter size={20} />} radius="xl">Filtrele</Button>
                    <Button
                      onClick={() => { setShowAddUser(true); setNewUserError(null); setNewUser({first_name: '', last_name: '', email: '', password:'', role: 'doctor'}); }}
                      leftSection={<IconPlus size={20} />}
                      color="teal"
                      radius="xl"
                      fw={600}
                    >
                      Yeni Kullanıcı
                    </Button>
                  </Group>
                </Group>

                {loading ? (
                    <Flex justify="center" align="center" style={{ height: 200 }}><Loader color="teal" size="lg" /></Flex>
                ) : (
                    <Box style={{ overflowX: 'auto' }}>
                        <table style={{ minWidth: '800px', width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ backgroundColor: theme.colors.gray[1], borderBottom: `1px solid ${theme.colors.gray[3]}` }}>
                                <tr>
                                    <th style={{ textAlign: 'left', padding: theme.spacing.sm, fontSize: theme.fontSizes.xs, fontWeight: 'bold' }}>Kullanıcı</th>
                                    <th style={{ textAlign: 'left', padding: theme.spacing.sm, fontSize: theme.fontSizes.xs, fontWeight: 'bold' }}>Email</th>
                                    <th style={{ textAlign: 'left', padding: theme.spacing.sm, fontSize: theme.fontSizes.xs, fontWeight: 'bold' }}>Rol</th>
                                    <th style={{ textAlign: 'left', padding: theme.spacing.sm, fontSize: theme.fontSizes.xs, fontWeight: 'bold' }}>Durum</th>
                                    <th style={{ textAlign: 'left', padding: theme.spacing.sm, fontSize: theme.fontSizes.xs, fontWeight: 'bold' }}>Kayıt Tarihi</th>
                                    <th style={{ textAlign: 'left', padding: theme.spacing.sm, fontSize: theme.fontSizes.xs, fontWeight: 'bold' }}>İşlemler</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map(user => (
                                  <tr key={user.id} 
                                        style={{ borderBottom: `1px solid ${theme.colors.gray[1]}`, transition: 'background-color 0.2s' }}
                                    >
                                        <td style={{ padding: theme.spacing.sm }}>
                                            <Group gap="sm">
                                                <Box w={40} h={40} bg="teal.1" c="teal.6" style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                                                    {/* 👈 DÜZELTME: first_name ve last_name'in varlığını kontrol et */}
                                                    {user.first_name ? user.first_name[0] : '?'}{user.last_name ? user.last_name[0] : '?'}
                                                </Box>
                                                <Text fw={600}>{user.first_name} {user.last_name}</Text>
                                            </Group>
                                        </td>
                                        <td style={{ padding: theme.spacing.sm }}><Text size="sm" c="gray.6">{user.email}</Text></td>
                                        <td style={{ padding: theme.spacing.sm }}>
                                            <Text span size="xs" fw={600} style={{ padding: '4px 8px', borderRadius: theme.radius.xl, backgroundColor: theme.colors.blue[1], color: theme.colors.blue[8] }}>
                                                {roleLabels[user.role]}
                                            </Text>
                                        </td>
                                        <td style={{ padding: theme.spacing.sm }}>
                                            <Button
                                                size="xs"
                                                variant="light"
                                                color={user.is_active ? 'green' : 'gray'}
                                                onClick={() => toggleUserStatus(user.id)}
                                                radius="xl"
                                            >
                                                {user.is_active ? 'Aktif' : 'Pasif'}
                                            </Button>
                                        </td>
                                        <td style={{ padding: theme.spacing.sm }}><Text size="sm" c="gray.6">{formatDate(user.created_at)}</Text></td>
                                        <td style={{ padding: theme.spacing.sm }}>
                                            <Group gap="xs">
                                            <Button 
                                                    variant="subtle" 
                                                    color="blue" 
                                                    size="xs" 
                                                    style={{ borderRadius: '50%', padding: 6 }}
                                                    title="Düzenle" 
                                                    // 🆕 startEditUser fonksiyonunu çağırıyoruz
                                                    onClick={() => startEditUser(user)} 
                                                >
                                                    <IconEdit size={16} />
                                                </Button>
                                                <Button 
                                                    size="xs" 
                                                    variant="light" 
                                                    color="red"
                                                    onClick={() => deleteUser(user.id)}
                                                    leftSection={<IconTrash size={14} />}
                                                    radius="xl"
                                                >
                                                    Sil
                                                </Button>
                                            </Group>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Box>
                )}
              </Stack>
            </Paper>
          )}

          {/* Logs */}
          {activeTab === 'logs' && (
            <Paper radius="xl" shadow="xl" p="xl">
                <Title order={3} mb="md" style={{ borderBottom: `1px solid ${theme.colors.gray[2]}`, paddingBottom: theme.spacing.xs }}>Son Aktiviteler</Title>
                {loading ? (
                    <Flex justify="center" align="center" style={{ height: 200 }}><Loader color="teal" size="lg" /></Flex>
                ) : (
                    <Stack gap="md">
                        {(logs || []).map(log => {
                          const { user, action, type, time } = getLogActionDescription(log, users || []);
                            return (
                                <Paper key={log.id} withBorder p="md" radius="lg" 
                                    style={{ transition: 'background-color 0.2s', '&:hover': { backgroundColor: theme.colors.teal[0] } }}
                                >
                                    <Group justify="space-between">
                                        <Group gap="md">
                                            <Box w={40} h={40} bg="teal.1" c="teal.6" style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <IconClipboardText size={20} />
                                            </Box>
                                            <Box>
                                                <Text fw={600}>{user}</Text>
                                                <Text size="sm" c="gray.6">{action}</Text>
                                            </Box>
                                        </Group>
                                        <Box style={{ textAlign: 'right' }}>
                                            <Text size="sm" c="gray.5">{time}</Text>
                                            <Text size="xs" span style={{ padding: '2px 8px', borderRadius: theme.radius.xl, backgroundColor: theme.colors.gray[1], color: theme.colors.gray[6] }}>
                                                {type}
                                            </Text>
                                        </Box>
                                    </Group>
                                </Paper>
                            );
                        })}
                    </Stack>
                )}
            </Paper>
          )}

          {/* Settings */}
          {activeTab === 'settings' && (
            <Grid>
              <Grid.Col span={{ base: 12, lg: 6 }}>
                <Paper radius="xl" shadow="xl" p="xl">
                    <Title order={3} mb="md" style={{ borderBottom: `1px solid ${theme.colors.gray[2]}`, paddingBottom: theme.spacing.xs }}>Log Ayarları</Title>
                    {loading ? (
                        <Flex justify="center" align="center" style={{ height: 200 }}><Loader color="teal" size="sm" /></Flex>
                    ) : (
                        <Stack gap="md">
                            <LogSetting
                                title="Giriş/Çıkış Logları"
                                description="Kullanıcı giriş ve çıkışlarını kaydet"
                                checked={logConfig.login_logout_logging_enabled}
                                onChange={(checked) => handleLogConfigChange('login_logout_logging_enabled', checked)}
                                disabled={false}
                            />
                            <LogSetting
                                title="Hasta Erişim Logları"
                                description="Hasta bilgisi görüntüleme ve güncellemelerini kaydet"
                                checked={logConfig.patient_access_logging_enabled}
                                onChange={(checked) => handleLogConfigChange('patient_access_logging_enabled', checked)}
                                disabled={false}
                            />
                            <LogSetting
                                title="Randevu İşlem Logları"
                                description="Randevu oluşturma, güncelleme ve silme işlemlerini kaydet"
                                checked={logConfig.appointment_action_logging_enabled}
                                onChange={(checked) => handleLogConfigChange('appointment_action_logging_enabled', checked)}
                                disabled={false}
                            />
                              <LogSetting
                                title="Tedavi İşlem Logları"
                                description="Tedavi oluşturma, güncelleme ve silme işlemlerini kaydet"
                                checked={logConfig.treatment_action_logging_enabled}
                                onChange={(checked) => handleLogConfigChange('treatment_action_logging_enabled', checked)}
                                disabled={false}
                            />
                              <LogSetting
                                title="İşlem Logları"
                                description="İşlem oluşturma, güncelleme ve silme işlemlerini kaydet"
                                checked={logConfig.transaction_action_logging_enabled}
                                onChange={(checked) => handleLogConfigChange('transaction_action_logging_enabled', checked)}
                                disabled={false}
                            />
                              <LogSetting
                                title="Fatura İşlem Logları"
                                description="Fatura oluşturma, güncelleme ve silme işlemlerini kaydet"
                                checked={logConfig.invoice_action_logging_enabled}
                                onChange={(checked) => handleLogConfigChange('invoice_action_logging_enabled', checked)}
                                disabled={false}
                            />
                              <LogSetting
                                title="User Logları"
                                description="User oluşturma, güncelleme ve silme işlemlerini kaydet"
                                checked={logConfig.user_action_logging_enabled}
                                onChange={(checked) => handleLogConfigChange('user_action_logging_enabled', checked)}
                                disabled={false}
                            />
                        </Stack>
                    )}
                </Paper>
              </Grid.Col>              
            </Grid>
          )}

        </Box>
      </Flex>
    </Flex>
    <EditUserModal />
    </>
  );
};

export default ClinicPanel;