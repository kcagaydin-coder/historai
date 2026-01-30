import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Title,
  Button,
  Group,
  Table,
  Badge,
  ActionIcon,
  Menu,
  Loader,
  Text,
  Select,
  Flex,
  Tabs,
  Alert,
  Progress,
  ScrollArea,
  Modal,
  Stack
} from '@mantine/core';
import {
  IconPlus,
  IconEye,
  IconTrash,
  IconDotsVertical,
  IconAlertCircle,
  IconFlask,
  IconChartBar,
  IconFileText
} from '@tabler/icons-react';
import { DatePickerInput } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import { laboratoryService, LaboratoryRequest, Patient, Statistics } from '../../services/laboratoryService';
import LaboratoryRequestModal from './LaboratoryRequestModal';
import LaboratoryResultModal from './LaboratoryResultModal';

const LaboratoryPage: React.FC = () => {
  const [requests, setRequests] = useState<LaboratoryRequest[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<{ start: Date | null; end: Date | null }>({ 
    start: null, 
    end: null 
  });
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LaboratoryRequest | null>(null);
  const [activeTab, setActiveTab] = useState<string | null>('requests');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [requestToDelete, setRequestToDelete] = useState<number | null>(null);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [statusFilter, dateFilter]);

  useEffect(() => {
    if (activeTab === 'statistics') {
      fetchStatistics();
    }
  }, [activeTab, dateFilter]);
  
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [requestsData, patientsData] = await Promise.all([
        laboratoryService.getAllRequests({
          status: statusFilter || undefined,
          start_date: dateFilter.start ? dateFilter.start.toISOString().split('T')[0] : undefined,
          end_date: dateFilter.end ? dateFilter.end.toISOString().split('T')[0] : undefined
        }),
        laboratoryService.getPatients()
      ]);

      setRequests(requestsData);
      setPatients(patientsData);
    } catch (err: any) {
      console.error('Veriler yüklenirken hata:', err);
      setError(err.response?.data?.message || 'Veriler yüklenemedi');
      notifications.show({
        title: 'Hata',
        message: 'Veriler yüklenirken bir hata oluştu',
        color: 'red'
      });
    } finally {
      setLoading(false);
    }
  };

  // İstatistikleri çekme fonksiyonu
const fetchStatistics = async () => {
  setStatsLoading(true);
  try {
    const stats = await laboratoryService.getStatistics(
      dateFilter.start ? dateFilter.start.toISOString().split('T')[0] : undefined,
      dateFilter.end ? dateFilter.end.toISOString().split('T')[0] : undefined
    );
    setStatistics(stats);
  } catch (err) {
    console.error('İstatistikler yüklenirken hata:', err);
    setStatistics(null);
  } finally {
    setStatsLoading(false);
  }
};

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; color: string }> = {
      pending: { label: 'Beklemede', color: 'yellow' },
      sample_taken: { label: 'Numune Alındı', color: 'cyan' },
      processing: { label: 'İşleniyor', color: 'blue' },
      completed: { label: 'Tamamlandı', color: 'green' },
      cancelled: { label: 'İptal', color: 'red' }
    };
    const { label, color } = statusMap[status] || { label: status, color: 'gray' };
    return <Badge color={color}>{label}</Badge>;
  };

  const handleViewDetails = (request: LaboratoryRequest) => {
    setSelectedRequest(request);
    setIsResultModalOpen(true);
  };

  const handleStatusChange = async (requestId: number, newStatus: string) => {
    try {
      await laboratoryService.updateRequestStatus(requestId, newStatus);
      notifications.show({
        title: 'Başarılı',
        message: 'Durum güncellendi',
        color: 'green'
      });
      fetchData();
    } catch (err: any) {
      console.error('Durum güncellenirken hata:', err);
      notifications.show({
        title: 'Hata',
        message: 'Durum güncellenemedi',
        color: 'red'
      });
    }
  };

  const handleDeleteRequest = (requestId: number) => {
    setRequestToDelete(requestId);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!requestToDelete) return;
    
    try {
      await laboratoryService.deleteRequest(requestToDelete);
      notifications.show({
        title: 'Başarılı',
        message: 'İstek silindi',
        color: 'green'
      });
      fetchData();
    } catch (err: any) {
      console.error('İstek silinirken hata:', err);
      notifications.show({
        title: 'Hata',
        message: 'İstek silinemedi',
        color: 'red'
      });
    } finally {
      setDeleteModalOpen(false);
      setRequestToDelete(null);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleClearFilters = () => {
    setStatusFilter(null);
    setDateFilter({ start: null, end: null });
    setSelectedPatient(null);
  };

  const handleOpenRequestModal = () => {
    if (!selectedPatient) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen önce bir hasta seçin',
        color: 'orange',
        icon: <IconAlertCircle />
      });
      return;
    }
    setIsRequestModalOpen(true);
  };

  const filteredRequests = requests.filter(req => {
    if (selectedPatient && req.patient_id !== parseInt(selectedPatient)) {
      return false;
    }
    return true;
  });

  // Sonuçlar sekmesi için sadece tamamlanmış istekleri filtrele
  const completedRequests = filteredRequests.filter(req => 
    req.status === 'completed' || req.completed_count > 0
  );

  const patientSelectData = patients.map(patient => ({
    value: String(patient.id),
    label: `${patient.first_name || patient.name} ${patient.last_name || ''} ${
      (patient.identity_number || patient.tc_no) ? `- ${patient.identity_number || patient.tc_no}` : ''
    }`
  }));

  return (
    <Container size="xl" px="xs">
      <Paper p="md" withBorder>
        <Group mb="md" justify="space-between">
          <Title order={2}>Laboratuvar Yönetimi</Title>
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={handleOpenRequestModal}
            disabled={!selectedPatient}
          >
            Yeni İstek
          </Button>
        </Group>

        {!selectedPatient && (
          <Alert
            icon={<IconAlertCircle />}
            title="Hasta Seçimi Gerekli"
            color="yellow"
            mb="md"
          >
            Yeni laboratuvar isteği oluşturmak için lütfen aşağıdan bir hasta seçin.
          </Alert>
        )}

        <Tabs value={activeTab} onChange={setActiveTab} mb="md">
          <Tabs.List>
            <Tabs.Tab value="requests" leftSection={<IconFlask size={16} />}>
              İstekler
            </Tabs.Tab>
            <Tabs.Tab value="results" leftSection={<IconFileText size={16} />}>
              Sonuçlar
            </Tabs.Tab>
            <Tabs.Tab value="statistics" leftSection={<IconChartBar size={16} />}>
              İstatistikler
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>

        {/* Filtreler */}
        <Paper p="md" withBorder mb="md" bg="gray.0">
          <Group align="flex-end">
            <Select
              label="Hasta"
              placeholder="Hasta seçin"
              value={selectedPatient}
              onChange={setSelectedPatient}
              data={[{ value: '', label: 'Tüm Hastalar' }, ...patientSelectData]}
              searchable
              clearable
              style={{ flexGrow: 1, minWidth: 200 }}
            />

            <Select
              label="Durum"
              placeholder="Durum seçin"
              value={statusFilter}
              onChange={setStatusFilter}
              data={[
                { value: 'pending', label: 'Beklemede' },
                { value: 'sample_taken', label: 'Numune Alındı' },
                { value: 'processing', label: 'İşleniyor' },
                { value: 'completed', label: 'Tamamlandı' },
                { value: 'cancelled', label: 'İptal' },
              ]}
              clearable
              w={200}
            />

            <DatePickerInput
              label="Başlangıç"
              placeholder="Tarih seçin"
              value={dateFilter.start}
              onChange={(date) => setDateFilter(prev => ({ ...prev, start: date }))}
              clearable
              w={150}
            />

            <DatePickerInput
              label="Bitiş"
              placeholder="Tarih seçin"
              value={dateFilter.end}
              onChange={(date) => setDateFilter(prev => ({ ...prev, end: date }))}
              clearable
              w={150}
            />

            {(statusFilter || dateFilter.start || dateFilter.end || selectedPatient) && (
              <Button variant="outline" onClick={handleClearFilters}>
                Temizle
              </Button>
            )}
          </Group>
        </Paper>

        {/* İçerik */}
        {loading ? (
          <Flex justify="center" align="center" h={200}>
            <Loader />
          </Flex>
        ) : error ? (
          <Alert color="red" title="Hata">
            {error}
          </Alert>
        ) : (
          <>
          {activeTab === 'requests' && (
            <ScrollArea>
              {filteredRequests.length === 0 ? (
                <Flex justify="center" align="center" h={200}>
                  <Text c="dimmed">İstek bulunamadı</Text>
                </Flex>
              ) : (
                <Table striped highlightOnHover>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center' }}>ID</th>
                      <th style={{ textAlign: 'center' }}>Hasta</th>
                      <th style={{ textAlign: 'center' }}>Doktor</th>
                      <th style={{ textAlign: 'center' }}>Tarih</th>
                      <th style={{ textAlign: 'center' }}>Test Sayısı</th>
                      <th style={{ textAlign: 'center' }}>İlerleme</th>
                      <th style={{ textAlign: 'center' }}>Durum</th>
                      <th style={{ textAlign: 'center' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.map(request => {
                      const progress = request.test_count > 0
                        ? Math.round((request.completed_count / request.test_count) * 100)
                        : 0;

                      return (
                        <tr key={request.id}>
                          <td style={{ textAlign: 'center' }}>
                            <Text fw={500}>#{request.id}</Text>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div>
                              <Text fw={500}>{request.patient_name}</Text>
                              <Text size="xs" c="dimmed">{request.patient_tc}</Text>
                            </div>
                          </td>
                          <td style={{ textAlign: 'center' }}>{request.doctor_name}</td>
                          <td style={{ textAlign: 'center' }}>{formatDate(request.request_date)}</td>
                          <td style={{ textAlign: 'center' }}>{request.test_count}</td>
                          <td style={{ textAlign: 'center' }}>
                            <Flex justify="center" align="center" gap="xs">
                              <Progress
                                value={progress}
                                size="lg"
                                style={{ width: 120 }}
                              />
                              <Text size="sm" c="dimmed">
                                {request.completed_count}/{request.test_count}
                              </Text>
                            </Flex>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <Flex justify="center">
                              <Select
                                value={request.status}
                                onChange={(value) => value && handleStatusChange(request.id, value)}
                                data={[
                                  { value: 'pending', label: 'Beklemede' },
                                  { value: 'sample_taken', label: 'Numune Alındı' },
                                  { value: 'processing', label: 'İşleniyor' },
                                  { value: 'completed', label: 'Tamamlandı' },
                                  { value: 'cancelled', label: 'İptal' },
                                ]}
                                size="xs"
                                w={150}
                              />
                            </Flex>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <Flex justify="center">
                              <Menu position="bottom-end" withinPortal>
                                <Menu.Target>
                                  <ActionIcon variant="subtle">
                                    <IconDotsVertical size={16} />
                                  </ActionIcon>
                                </Menu.Target>
                                <Menu.Dropdown>
                                  <Menu.Item
                                    leftSection={<IconEye size={16} />}
                                    onClick={() => handleViewDetails(request)}
                                  >
                                    Detayları Gör
                                  </Menu.Item>
                                  <Menu.Divider />
                                  <Menu.Item
                                    color="red"
                                    leftSection={<IconTrash size={16} />}
                                    onClick={() => handleDeleteRequest(request.id)}
                                  >
                                    Sil
                                  </Menu.Item>
                                </Menu.Dropdown>
                              </Menu>
                            </Flex>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              )}
            </ScrollArea>
          )}

          {activeTab === 'results' && (
            <ScrollArea>
              {completedRequests.length === 0 ? (
                <Flex justify="center" align="center" h={200}>
                  <Text c="dimmed">Sonucu olan istek bulunamadı</Text>
                </Flex>
              ) : (
                <Table striped highlightOnHover>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center' }}>ID</th>
                      <th style={{ textAlign: 'center' }}>Hasta</th>
                      <th style={{ textAlign: 'center' }}>Doktor</th>
                      <th style={{ textAlign: 'center' }}>Tarih</th>
                      <th style={{ textAlign: 'center' }}>Tamamlanan Test</th>
                      <th style={{ textAlign: 'center' }}>Durum</th>
                      <th style={{ textAlign: 'center' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {completedRequests.map(request => (
                      <tr key={request.id}>
                        <td style={{ textAlign: 'center' }}>
                          <Text fw={500}>#{request.id}</Text>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div>
                            <Text fw={500}>{request.patient_name}</Text>
                            <Text size="xs" c="dimmed">{request.patient_tc}</Text>
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>{request.doctor_name}</td>
                        <td style={{ textAlign: 'center' }}>{formatDate(request.request_date)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <Badge color="green" size="lg">
                            {request.completed_count} / {request.test_count}
                          </Badge>
                        </td>
                        <td style={{ textAlign: 'center' }}>{getStatusBadge(request.status)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <Button
                            size="xs"
                            variant="light"
                            leftSection={<IconEye size={14} />}
                            onClick={() => handleViewDetails(request)}
                          >
                            Sonuçları Gör
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </ScrollArea>
          )}

          {activeTab === 'statistics' && (
            <Paper p="md" withBorder>
              {statsLoading ? (
                <Flex justify="center" align="center" h={200}>
                  <Loader />
                </Flex>
              ) : !statistics ? (
                <Flex justify="center" align="center" h={200}>
                  <Text c="dimmed">İstatistikler yüklenemedi veya bulunamadı</Text>
                </Flex>
              ) : (
                <Stack gap="md">
                  <Text fw={700} size="lg">Laboratuvar İstatistikleri</Text>

                  <Group grow>
                    <Paper p="md" withBorder>
                      <Text>Total İstekler</Text>
                      <Text fw={600} size="xl">{statistics.total_requests}</Text>
                    </Paper>
                    <Paper p="md" withBorder>
                      <Text>Tamamlanan İstekler</Text>
                      <Text fw={600} size="xl">{statistics.completed_requests}</Text>
                    </Paper>
                    <Paper p="md" withBorder>
                      <Text>Bekleyen İstekler</Text>
                      <Text fw={600} size="xl">{statistics.pending_requests}</Text>
                    </Paper>
                  </Group>

                  <Group grow>
                    <Paper p="md" withBorder>
                      <Text>İşlemde Olan İstekler</Text>
                      <Text fw={600} size="xl">{statistics.processing_requests}</Text>
                    </Paper>
                    <Paper p="md" withBorder>
                      <Text>Toplam Testler</Text>
                      <Text fw={600} size="xl">{statistics.total_tests}</Text>
                    </Paper>
                    <Paper p="md" withBorder>
                      <Text>Anormal Sonuçlar</Text>
                      <Text fw={600} size="xl">{statistics.abnormal_results}</Text>
                    </Paper>
                  </Group>

                  <Paper p="md" withBorder>
                    <Text>Benzersiz Hastalar</Text>
                    <Text fw={600} size="xl">{statistics.unique_patients}</Text>
                  </Paper>
                </Stack>
              )}
            </Paper>
          )}
          </>
        )}
      </Paper>

      {/* Modals */}
      {selectedPatient && (
        <LaboratoryRequestModal
          isOpen={isRequestModalOpen}
          onClose={() => setIsRequestModalOpen(false)}
          patientId={parseInt(selectedPatient)}
          onSuccess={fetchData}
        />
      )}

      {selectedRequest && (
        <LaboratoryResultModal
          isOpen={isResultModalOpen}
          onClose={() => {
            setIsResultModalOpen(false);
            setSelectedRequest(null);
          }}
          requestId={selectedRequest.id}
          onSuccess={fetchData}
        />
      )}

      {/* Silme Modal */}
      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={
          <Group gap="xs">
            <IconAlertCircle size={20} color="var(--mantine-color-red-6)" />
            <Text fw={600}>İstek Silme</Text>
          </Group>
        }
        centered
      >
        <Stack gap="lg">
          <Text>Bu isteği silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.</Text>
          <Group justify="flex-end" gap="sm">
            <Button variant="outline" color="gray" onClick={() => setDeleteModalOpen(false)}>
              İptal
            </Button>
            <Button color="red" onClick={confirmDelete}>
              Sil
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
};

export default LaboratoryPage;