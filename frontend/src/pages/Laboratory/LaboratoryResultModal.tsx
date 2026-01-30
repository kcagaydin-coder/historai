import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  Group,
  Table,
  Badge,
  Text,
  Loader,
  ScrollArea,
  Textarea,
  TextInput,
  Checkbox,
  Stack,
  Title,
  Paper,
  Flex,
  Divider,
  Box,
  Select
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconEdit, IconCheck, IconX, IconPrinter, IconAlertCircle } from '@tabler/icons-react';
import { laboratoryService, LaboratoryRequestDetail } from '../../services/laboratoryService';

interface Request {
  id: number;
  patient_name: string;
  patient_tc: string;
  doctor_name: string;
  request_date: string;
}

interface ResultForm {
  result_value: string;
  result_unit: string;
  notes: string;
  is_abnormal: boolean;
}

interface LaboratoryResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: number;
  onSuccess: () => void;
}

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: string;
}

const printStyles = `
  @media print {
    body * {
      visibility: hidden;
    }
    #print-area, #print-area * {
      visibility: visible;
    }
    #print-area {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
    }
  }

  .print-container {
    font-family: Arial, sans-serif;
    max-width: 210mm;
    margin: 0 auto;
    padding: 20mm;
    background: white;
  }

  .print-header {
    text-align: center;
    margin-bottom: 30px;
    border-bottom: 3px solid #228be6;
    padding-bottom: 15px;
  }

  .print-logo {
    font-size: 28px;
    font-weight: bold;
    color: #228be6;
    margin-bottom: 8px;
  }

  .print-subtitle {
    font-size: 16px;
    color: #495057;
    font-weight: 600;
  }

  .print-date {
    text-align: right;
    font-size: 11px;
    color: #868e96;
    margin-bottom: 20px;
  }

  .print-patient-info {
    background: #f8f9fa;
    border: 2px solid #dee2e6;
    border-radius: 8px;
    padding: 15px;
    margin-bottom: 25px;
  }

  .print-info-title {
    font-size: 14px;
    font-weight: bold;
    color: #228be6;
    margin-bottom: 12px;
    border-bottom: 1px solid #dee2e6;
    padding-bottom: 6px;
  }

  .print-info-row {
    display: flex;
    margin-bottom: 6px;
    font-size: 11px;
  }

  .print-info-label {
    font-weight: 600;
    color: #495057;
    min-width: 130px;
  }

  .print-info-value {
    color: #212529;
  }

  .print-category {
    margin-bottom: 30px;
    page-break-inside: avoid;
  }

  .print-category-title {
    font-size: 15px;
    font-weight: bold;
    color: #228be6;
    margin-bottom: 12px;
    padding: 8px 12px;
    background: #e7f5ff;
    border-left: 4px solid #228be6;
  }

  .print-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 15px;
    font-size: 10px;
  }

  .print-table th {
    background: #f1f3f5;
    color: #495057;
    font-weight: 600;
    padding: 10px 8px;
    text-align: left;
    border: 1px solid #dee2e6;
  }

  .print-table td {
    padding: 10px 8px;
    border: 1px solid #dee2e6;
    color: #212529;
  }

  .print-table tbody tr:nth-child(even) {
    background: #f8f9fa;
  }

  .print-abnormal {
    background: #fff4e6 !important;
  }

  .print-test-name {
    font-weight: 600;
    color: #212529;
    margin-bottom: 3px;
  }

  .print-test-description {
    font-size: 9px;
    color: #868e96;
    font-style: italic;
  }

  .print-result-value {
    font-weight: 600;
    color: #212529;
  }

  .print-abnormal-value {
    font-weight: bold;
    color: #fa5252;
  }

  .print-badge {
    display: inline-block;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 9px;
    font-weight: 600;
  }

  .print-badge-abnormal {
    background: #ffe8cc;
    color: #e8590c;
  }

  .print-badge-normal {
    background: #d3f9d8;
    color: #2b8a3e;
  }

  .print-badge-completed {
    background: #d0ebff;
    color: #1971c2;
  }

  .print-signature-section {
    display: flex;
    justify-content: space-between;
    margin-top: 50px;
    margin-bottom: 30px;
    gap: 40px;
  }

  .print-signature-box {
    flex: 1;
    text-align: center;
  }

  .print-signature-line {
    border-top: 2px solid #212529;
    padding-top: 10px;
    font-size: 11px;
    color: #495057;
    font-weight: 600;
    line-height: 1.6;
  }

  .print-footer {
    border-top: 2px solid #dee2e6;
    padding-top: 15px;
    text-align: center;
  }

  .print-footer-text {
    font-size: 9px;
    color: #868e96;
    margin-bottom: 8px;
    line-height: 1.5;
  }

  .print-footer-number {
    font-size: 10px;
    color: #495057;
    font-weight: 600;
  }

  @media print {
    .print-container {
      padding: 15mm;
    }
  }
`;

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Onayla',
  cancelText = 'İptal',
  confirmColor = 'blue'
}) => {
  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <Modal
      opened={isOpen}
      onClose={onClose}
      title={
        <Group gap="xs">
          <IconAlertCircle size={20} color="var(--mantine-color-blue-6)" />
          <Text fw={600}>{title}</Text>
        </Group>
      }
      centered
      size="md"
      zIndex={10000}
    >
      <Stack gap="lg">
        <Text>{message}</Text>
        <Group justify="flex-end" gap="sm">
          <Button variant="outline" color="gray" onClick={onClose}>
            {cancelText}
          </Button>
          <Button color={confirmColor} onClick={handleConfirm}>
            {confirmText}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

const LaboratoryResultModal: React.FC<LaboratoryResultModalProps> = ({
  isOpen,
  onClose,
  requestId,
  onSuccess
}) => {
  const [request, setRequest] = useState<Request | null>(null);
  const [details, setDetails] = useState<LaboratoryRequestDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingResult, setEditingResult] = useState<number | null>(null);
  const [resultForm, setResultForm] = useState<ResultForm>({
    result_value: '',
    result_unit: '',
    notes: '',
    is_abnormal: false
  });

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    detailId: null as number | null,
    type: '' as 'approve' | ''
  });

  const [units, setUnits] = useState<{ value: string; label: string }[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(false);
  
  useEffect(() => {
    if (isOpen && requestId) fetchRequestDetails();
  }, [isOpen, requestId]);

  const fetchRequestDetails = async () => {
    setLoading(true);
    try {
      const [requestData, detailsData] = await Promise.all([
        laboratoryService.getRequestById(requestId),
        laboratoryService.getRequestDetails(requestId)
      ]);
      setRequest(requestData as any);
      setDetails(detailsData);
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Detaylar yüklenemedi',
        color: 'red'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        setLoadingUnits(true);
        const response = await laboratoryService.getAllUnits();
        
        // 🚨 Kontrol: API'den gelen verinin gerçekten dolu olup olmadığını kontrol edin
        if (!response || response.length === 0) {
            console.warn('API\'den birim verisi gelmedi veya boş bir dizi geldi.');
            setUnits([]);
            return;
        }

        const options = response.map((u: any) => ({
          value: u.unit_code, 
          label: `${u.unit_name} (${u.unit_code})`,
        }));

        // 🚨 Kontrol: Oluşturulan options dizisini konsolda kontrol edin
        console.log('Laboratuvar Birimleri (Units) Yüklendi:', options); 
        
        setUnits(options);
      } catch (err) {
        console.error('Birimler alınamadı', err);
        notifications.show({ title: 'Hata', message: 'Birimler yüklenirken bir hata oluştu', color: 'red' });
      } finally {
        setLoadingUnits(false);
      }
    };

    if (isOpen) { // Modal açıldığında birimlerin yüklenmesini tetikle
        fetchUnits();
    }
  }, [isOpen]); // isOpen prop'unu dependency olarak eklemek mantıklı olabilir
  
  const handleEditResult = (detail: LaboratoryRequestDetail) => {
    setEditingResult(detail.id);
    setResultForm({
      result_value: detail.result_value || '',
      result_unit: detail.result_unit || '',
      notes: detail.notes || '',
      is_abnormal: detail.is_abnormal || false
    });
  };

  const handleCancelEdit = () => {
    setEditingResult(null);
    setResultForm({
      result_value: '',
      result_unit: '',
      notes: '',
      is_abnormal: false
    });
  };

  const handleSaveResult = async (detailId: number) => {
    try {
      await laboratoryService.updateTestResult(detailId, resultForm);
      notifications.show({ title: 'Başarılı', message: 'Sonuç kaydedildi', color: 'green' });
      setEditingResult(null);
      fetchRequestDetails();
      onSuccess();
    } catch (error) {
      notifications.show({ title: 'Hata', message: 'Sonuç kaydedilemedi', color: 'red' });
    }
  };

  const openApproveConfirm = (detailId: number) => {
    setConfirmModal({
      isOpen: true,
      detailId,
      type: 'approve'
    });
  };

  const handleConfirmApprove = async () => {
    if (!confirmModal.detailId) return;

    try {
      await laboratoryService.approveTestResult(confirmModal.detailId);
      notifications.show({ title: 'Başarılı', message: 'Sonuç onaylandı', color: 'green' });
      fetchRequestDetails();
      onSuccess();
    } catch (error) {
      notifications.show({ title: 'Hata', message: 'Sonuç onaylanamadı', color: 'red' });
    }
  };

  const closeConfirmModal = () => {
    setConfirmModal({
      isOpen: false,
      detailId: null,
      type: ''
    });
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { text: string; color: string }> = {
      pending: { text: 'Beklemede', color: 'yellow' },
      processing: { text: 'İşleniyor', color: 'blue' },
      completed: { text: 'Tamamlandı', color: 'green' }
    };
    return badges[status] || { text: status, color: 'gray' };
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const groupedDetails = details.reduce((acc, detail) => {
    if (!acc[detail.category]) acc[detail.category] = [];
    acc[detail.category].push(detail);
    return acc;
  }, {} as Record<string, LaboratoryRequestDetail[]>);

  return (
    <>
      <style>{printStyles}</style>
      
      {/* Yazdırma için gizli alan */}
      <Box id="print-area">
        <div className="print-container">
          <div className="print-header">
            <div className="print-logo">⚕️ HistorAI Clinic</div>
            <div className="print-subtitle">Laboratuvar Test Sonuçları Raporu</div>
          </div>

          <div className="print-date">
            Rapor Tarihi: {new Date().toLocaleDateString('tr-TR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>

          {request && (
            <div className="print-patient-info">
              <div className="print-info-title">📋 Hasta Bilgileri</div>
              <div className="print-info-row">
                <span className="print-info-label">İstek No:</span>
                <span className="print-info-value">#{request.id}</span>
              </div>
              <div className="print-info-row">
                <span className="print-info-label">Hasta Adı:</span>
                <span className="print-info-value">{request.patient_name}</span>
              </div>
              <div className="print-info-row">
                <span className="print-info-label">TC Kimlik No:</span>
                <span className="print-info-value">{request.patient_tc}</span>
              </div>
              <div className="print-info-row">
                <span className="print-info-label">İsteyen Doktor:</span>
                <span className="print-info-value">{request.doctor_name}</span>
              </div>
              <div className="print-info-row">
                <span className="print-info-label">İstek Tarihi:</span>
                <span className="print-info-value">{formatDate(request.request_date)}</span>
              </div>
            </div>
          )}

          {Object.entries(groupedDetails).map(([category, categoryDetails]) => (
            <div key={category} className="print-category">
              <div className="print-category-title">🔬 {category}</div>
              
              <table className="print-table">
                <thead>
                  <tr>
                    <th style={{ width: '28%' }}>Test Adı</th>
                    <th style={{ width: '15%' }}>Sonuç</th>
                    <th style={{ width: '18%' }}>Referans Aralığı</th>
                    <th style={{ width: '13%' }}>Durum</th>
                    <th style={{ width: '26%' }}>Notlar</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryDetails.map((detail) => {
                    // getStatusBadge sadece 'pending', 'processing', 'completed' durumlarını verir.
                    const statusBadge = getStatusBadge(detail.status); 

                    // SONUÇ DEĞERİ GİRİLDİYSE durumu belirleyeceğiz.
                    const hasResultValue = !!detail.result_value;

                    return (
                      <tr key={detail.id} className={detail.is_abnormal ? 'print-abnormal' : ''}>
                        <td>
                          <div className="print-test-name">{detail.test_name}</div>
                          {detail.test_description && (
                            <div className="print-test-description">{detail.test_description}</div>
                          )}
                        </td>
                        <td>
                          <span className={detail.is_abnormal ? 'print-abnormal-value' : 'print-result-value'}>
                            {detail.result_value || '-'}{detail.result_value && detail.result_unit ? ' ' + detail.result_unit : ''}
                          </span>
                        </td>
                        <td>{detail.reference_range || '-'}</td>
                        <td>
                          {/* 1. Anormal durum kontrolü (her zaman öncelikli) */}
                          {detail.is_abnormal ? (
                            <span className="print-badge print-badge-abnormal">⚠️ Anormal</span>
                          ) : (
                            // 2. Normal durum kontrolü (Sadece sonuç değeri girilmişse ve anormal değilse 'Normal' yazsın)
                            detail.status === 'completed' && hasResultValue ? (
                              <span className="print-badge print-badge-normal">✓ Normal</span>
                            ) : (
                              // 3. Diğer durumlar (sonuç girilmemiş 'completed' bile olsa veya 'pending'/'processing' ise)
                              <span className={`print-badge print-badge-${statusBadge.color}`}>
                                {statusBadge.text}
                              </span>
                            )
                          )}
                        </td>
                        <td style={{ fontSize: '9px' }}>{detail.notes || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}

          <div className="print-signature-section">
            <div className="print-signature-box">
              <div className="print-signature-line">
                Laboratuvar Sorumlusu<br/>
                İmza ve Kaşe
              </div>
            </div>
            <div className="print-signature-box">
              <div className="print-signature-line">
                Onaylayan Doktor<br/>
                İmza ve Kaşe
              </div>
            </div>
          </div>

          <div className="print-footer">
            <div className="print-footer-text">
              ⓘ Bu rapor elektronik ortamda oluşturulmuştur ve geçerlidir.<br/>
              Şüpheli durumlarda lütfen laboratuvar ile iletişime geçiniz.
            </div>
            <div className="print-footer-number">
              📄 Rapor No: LAB-{request?.id}-{new Date().getFullYear()}
            </div>
          </div>
        </div>
      </Box>
      
      <Modal
        opened={isOpen}
        onClose={onClose}
        size="90%"
        title={<Title order={3}>Laboratuvar Sonuçları</Title>}
        centered
        scrollAreaComponent={ScrollArea.Autosize}
        zIndex={1000}
      >
        {loading ? (
          <Flex justify="center" align="center" h={300}>
            <Loader />
          </Flex>
        ) : (
          <Stack>
            {request && (
              <Paper withBorder p="md" radius="md" bg="gray.0">
                <Text fw={600}>İstek No: #{request.id}</Text>
                <Text size="sm" c="dimmed">
                  Hasta: {request.patient_name} ({request.patient_tc})
                </Text>
                <Text size="sm" c="dimmed">
                  Doktor: {request.doctor_name}
                </Text>
                <Text size="sm" c="dimmed">
                  Tarih: {formatDate(request.request_date)}
                </Text>
              </Paper>
            )}

            <Group justify="flex-end">
              <Button
                leftSection={<IconPrinter size={16} />}
                variant="filled"
                color="#4682B4"
                onClick={handlePrint}
              >
                Yazdır
              </Button>
            </Group>

            {Object.entries(groupedDetails).map(([category, categoryDetails]) => (
              <Paper key={category} withBorder p="md" radius="md">
                <Title order={4} mb="md" c="blue.7">
                  {category}
                </Title>

                <ScrollArea>
                  <Table striped highlightOnHover withTableBorder>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Test</Table.Th>
                        <Table.Th>Sonuç</Table.Th>
                        <Table.Th>Birim</Table.Th>
                        <Table.Th>Referans</Table.Th>
                        <Table.Th>Durum</Table.Th>
                        <Table.Th>Tarih</Table.Th>
                        <Table.Th>Not</Table.Th>
                        <Table.Th>İşlemler</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {categoryDetails.map((detail) => {
                        const badge = getStatusBadge(detail.status);
                        const isEditing = editingResult === detail.id;

                        return (
                          <Table.Tr
                            key={detail.id}
                            bg={detail.is_abnormal ? 'orange.0' : undefined}
                          >
                            <Table.Td>
                              <Text fw={600}>{detail.test_name}</Text>
                              {detail.test_description && (
                                <Text size="xs" c="dimmed">
                                  {detail.test_description}
                                </Text>
                              )}
                            </Table.Td>

                            <Table.Td>
                              {isEditing ? (
                                <TextInput
                                  value={resultForm.result_value}
                                  onChange={(e) =>
                                    setResultForm({ ...resultForm, result_value: e.target.value })
                                  }
                                />
                              ) : (
                                <Text c={detail.is_abnormal ? 'red' : undefined}>
                                  {detail.result_value || '-'}
                                </Text>
                              )}
                            </Table.Td>
                            <Table.Td>
                              {isEditing ? (
                                <Select
                                  label="Sonuç Birimi"
                                  placeholder="Birimi seçin"
                                  data={units}
                                  searchable
                                  clearable
                                  disabled={loadingUnits || units.length === 0}
                                  value={resultForm.result_unit || null}
                                  onChange={(value) =>
                                    setResultForm({ ...resultForm, result_unit: value || '' })
                                  }
                                  comboboxProps={{ 
                                    zIndex: 10001 
                                  }} 
                                />
                              ) : (
                                detail.result_unit || '-'
                              )}
                            </Table.Td>

                            <Table.Td>{detail.reference_range || '-'}</Table.Td>

                            <Table.Td>
                              <Badge color={badge.color}>{badge.text}</Badge>
                              {detail.is_abnormal && (
                                <Badge color="red" ml="xs">
                                  Anormal
                                </Badge>
                              )}
                            </Table.Td>

                            <Table.Td>{formatDate(detail.result_date)}</Table.Td>

                            <Table.Td>
                              {isEditing ? (
                                <Textarea
                                  value={resultForm.notes}
                                  onChange={(e) =>
                                    setResultForm({ ...resultForm, notes: e.target.value })
                                  }
                                  autosize
                                />
                              ) : (
                                detail.notes || '-'
                              )}
                            </Table.Td>

                            <Table.Td>
                              <Stack gap={6}>
                                {isEditing ? (
                                  <>
                                    <Button
                                      size="xs"
                                      color="green"
                                      leftSection={<IconCheck size={14} />}
                                      onClick={() => handleSaveResult(detail.id)}
                                    >
                                      Kaydet
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      color="gray"
                                      leftSection={<IconX size={14} />}
                                      onClick={handleCancelEdit}
                                    >
                                      İptal
                                    </Button>
                                    <Checkbox
                                      label="Anormal"
                                      checked={resultForm.is_abnormal}
                                      onChange={(e) =>
                                        setResultForm({
                                          ...resultForm,
                                          is_abnormal: e.currentTarget.checked
                                        })
                                      }
                                    />
                                  </>
                                ) : (
                                  <>
                                    <Button
                                      size="xs"
                                      variant="light"
                                      leftSection={<IconEdit size={14} />}
                                      onClick={() => handleEditResult(detail)}
                                    >
                                      Düzenle
                                    </Button>
                                    {detail.result_value && !detail.approved && (
                                      <Button
                                        size="xs"
                                        color="green"
                                        leftSection={<IconCheck size={14} />}
                                        onClick={() => openApproveConfirm(detail.id)}
                                      >
                                        Onayla
                                      </Button>
                                    )}
                                    {detail.approved && (
                                      <Badge color="green">Onaylandı</Badge>
                                    )}
                                  </>
                                )}
                              </Stack>
                            </Table.Td>
                          </Table.Tr>
                        );
                      })}
                    </Table.Tbody>
                  </Table>
                </ScrollArea>
              </Paper>
            ))}

            {details.length === 0 && (
              <Flex justify="center" align="center" h={200}>
                <Text c="dimmed">Bu istek için test bulunamadı</Text>
              </Flex>
            )}

            <Group justify="flex-end">
              <Button variant="outline" color="gray" onClick={onClose}>
                Kapat
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* Onay modalı ana modalın dışında ve daha yüksek z-index ile */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmApprove}
        title="Sonucu Onayla"
        message="Bu test sonucunu onaylamak istediğinizden emin misiniz? Onaylanan sonuçlar değiştirilemez."
        confirmText="Evet, Onayla"
        cancelText="İptal"
        confirmColor="green"
      />
    </>
  );
};

export default LaboratoryResultModal;