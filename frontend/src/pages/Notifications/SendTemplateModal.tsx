import React, { useState, useEffect } from 'react';
import {
  Modal,
  Stack,
  TextInput,
  Checkbox,
  Button,
  Group,
  Text,
  Badge,
  ScrollArea,
  Alert,
  Loader,
  Radio,
  Divider,
} from '@mantine/core';
import { DateTimePicker } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import { 
  IconSearch, 
  IconSend, 
  IconInfoCircle, 
  IconCheck, 
  IconX,
  IconClock,
  IconCalendar,
  IconAlertTriangle
} from '@tabler/icons-react';
import { patientService, Patient } from '../../services/patientService';
import { notificationSettingsService, SendCustomTemplatePayload } from '../../services/notificationService';
import 'dayjs/locale/tr';

interface SendTemplateModalProps {
  opened: boolean;
  onClose: () => void;
  templateId: number | null;
  templateType: 'email' | 'sms';
  templateCategory?: string; // Şablon kategorisi (appointment, treatment, birthday, etc.)
}

const SendTemplateModal: React.FC<SendTemplateModalProps> = ({
  opened,
  onClose,
  templateId,
  templateType,
  templateCategory
}) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [sending, setSending] = useState(false);
  
  // Zamanlama state'leri
  const [sendNow, setSendNow] = useState(true);
  const [scheduledDate, setScheduledDate] = useState<Date | null>(null);

  // Şablonun toplu gönderime uygun olup olmadığını kontrol et
  const isUnsupportedCategory = ['appointment', 'missed', 'treatment'].includes(templateCategory || '');

  useEffect(() => {
    if (opened && templateId && !isUnsupportedCategory) {
      loadPatients();
      resetForm();
    }
  }, [opened, templateId, isUnsupportedCategory]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredPatients(patients);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredPatients(
        patients.filter(p =>
          p.first_name.toLowerCase().includes(query) ||
          p.last_name.toLowerCase().includes(query) ||
          p.email?.toLowerCase().includes(query) ||
          p.phone_number?.includes(query) ||
          p.identity_number?.includes(query)
        )
      );
    }
  }, [searchQuery, patients]);

  const resetForm = () => {
    setSelectedIds([]);
    setSearchQuery('');
    setSendNow(true);
    setScheduledDate(null);
  };

  const loadPatients = async () => {
    try {
      setLoadingPatients(true);
      const data = await patientService.getAllPatients();
      
      // Email için sadece email olan hastaları, SMS için sadece telefon numarası olanları filtrele
      const filteredData = templateType === 'email' 
        ? data.filter(p => p.email && p.email.trim() !== '')
        : data.filter(p => p.phone_number && p.phone_number.trim() !== '');
        
      setPatients(filteredData);
      setFilteredPatients(filteredData);
    } catch (error) {
      console.error('Hastalar yüklenemedi:', error);
      notifications.show({
        title: 'Hata',
        message: 'Hastalar yüklenemedi',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setLoadingPatients(false);
    }
  };

  const handleToggle = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredPatients.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPatients.map(p => p.id));
    }
  };

  const handleSend = async () => {
    if (!templateId || selectedIds.length === 0) return;

    // Zamanlama validasyonu
    if (!sendNow && !scheduledDate) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen gönderim tarihi ve saati seçin',
        color: 'yellow',
        icon: <IconX size={16} />
      });
      return;
    }

    try {
      setSending(true);
      
      const payload: SendCustomTemplatePayload = {
        patientIds: selectedIds
      };
      
      // Eğer zamanlama varsa ekle
      if (!sendNow && scheduledDate) {
        payload.scheduleDate = scheduledDate.toISOString();
      }
      
      const result = await notificationSettingsService.sendCustomTemplate(
        templateId,
        payload
      );

      if (sendNow) {
        // Hemen gönderim
        notifications.show({
          title: 'Gönderim Tamamlandı',
          message: result.message,
          color: result.data?.failed > 0 ? 'yellow' : 'green',
          icon: result.data?.failed > 0 ? <IconX size={16} /> : <IconCheck size={16} />
        });

        if (result.data?.errors?.length > 0) {
          console.log('Gönderim hataları:', result.data.errors);
        }
      } else {
        // Zamanlanmış gönderim
        notifications.show({
          title: 'Gönderim Planlandı',
          message: `${selectedIds.length} hastaya ${scheduledDate?.toLocaleString('tr-TR')} tarihinde gönderilecek`,
          color: 'blue',
          icon: <IconClock size={16} />
        });
      }

      onClose();
      resetForm();
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Gönderim başarısız',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setSending(false);
    }
  };

  const getCategoryName = () => {
    switch (templateCategory) {
      case 'appointment': return 'Randevu Hatırlatma';
      case 'missed': return 'Kaçırılan Randevu';
      case 'treatment': return 'Tedavi Hatırlatma';
      default: return 'Bu';
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={() => {
        onClose();
        resetForm();
      }}
      title={`Hasta Seçimi ve Zamanlama - ${templateType === 'email' ? 'E-posta' : 'SMS'}`}
      size="lg"
    >
      <Stack gap="md">
        {isUnsupportedCategory ? (
          // Desteklenmeyen kategori için uyarı
          <Alert icon={<IconAlertTriangle size={16} />} variant="filled">
            <Stack gap="sm">
              <Text size="sm" fw={600}>
                {getCategoryName()} şablonları toplu gönderime uygun değildir
              </Text>
              <Text size="sm">
                Bu şablon türü için bildirimler otomatik olarak sistemde kayıtlı randevu/tedavi verilerine göre gönderilir. 
                Manuel toplu gönderim yapamazsınız.
              </Text>
              <Text size="xs">
                Not: Bu şablonlar otomatik scheduler ile belirli zaman aralıklarında çalışır.
              </Text>
            </Stack>
          </Alert>
        ) : (
          <>
            <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
              <Text size="sm">
                {templateType === 'email' 
                  ? 'Bildirimi göndermek istediğiniz hastaları seçin. Sadece email adresi olan hastalar listelenir.'
                  : 'Bildirimi göndermek istediğiniz hastaları seçin. Sadece telefon numarası olan hastalar listelenir.'
                }
              </Text>
            </Alert>

            {/* Hasta Seçimi */}
            <Group justify="space-between">
              <Badge size="lg" variant="light" color="violet">
                {selectedIds.length} hasta seçildi
              </Badge>
              {filteredPatients.length > 0 && (
                <Button
                  variant="subtle"
                  size="xs"
                  onClick={handleSelectAll}
                >
                  {selectedIds.length === filteredPatients.length ? 'Tümünü Kaldır' : 'Tümünü Seç'}
                </Button>
              )}
            </Group>

            <TextInput
              placeholder="İsim, soyisim, email, telefon veya TC ile ara..."
              leftSection={<IconSearch size={16} />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            {loadingPatients ? (
              <Group justify="center" p="xl">
                <Loader size="sm" />
                <Text size="sm" c="dimmed">Hastalar yükleniyor...</Text>
              </Group>
            ) : (
              <ScrollArea h={300} offsetScrollbars>
                <Stack gap="xs">
                  {filteredPatients.length === 0 ? (
                    <Text size="sm" c="dimmed" ta="center" py="xl">
                      {searchQuery 
                        ? 'Arama kriterlerine uygun hasta bulunamadı' 
                        : templateType === 'email' 
                          ? 'Email adresi olan hasta yok' 
                          : 'Telefon numarası olan hasta yok'
                      }
                    </Text>
                  ) : (
                    filteredPatients.map(patient => (
                      <Checkbox
                        key={patient.id}
                        checked={selectedIds.includes(patient.id)}
                        onChange={() => handleToggle(patient.id)}
                        label={
                          <Stack gap={2}>
                            <Group gap="xs">
                              <Text size="sm" fw={500}>
                                {patient.first_name} {patient.last_name}
                              </Text>
                              {patient.identity_number && (
                                <Badge size="xs" variant="light" color="gray">
                                  TC: {patient.identity_number}
                                </Badge>
                              )}
                            </Group>
                            <Group gap="md">
                              {templateType === 'email' && patient.email && (
                                <Text size="xs" c="dimmed">
                                  📧 {patient.email}
                                </Text>
                              )}
                              {templateType === 'sms' && patient.phone_number && (
                                <Text size="xs" c="dimmed">
                                  📱 {patient.phone_number}
                                </Text>
                              )}
                            </Group>
                          </Stack>
                        }
                      />
                    ))
                  )}
                </Stack>
              </ScrollArea>
            )}

            <Divider label="Gönderim Zamanı" labelPosition="center" />
            
            {/* Zamanlama Seçenekleri */}
            <Stack gap="xs">
              <Radio.Group 
                value={sendNow ? 'now' : 'schedule'} 
                onChange={(val) => setSendNow(val === 'now')}
              >
                <Stack gap="xs">
                  <Radio 
                    value="now" 
                    label="Hemen Gönder" 
                    description="Bildirim seçili hastalara anında gönderilir"
                  />
                  <Radio 
                    value="schedule" 
                    label="Zamanla" 
                    description="Belirli bir tarih ve saatte gönderilmek üzere planla"
                  />
                </Stack>
              </Radio.Group>
              
              {!sendNow && (
                <DateTimePicker
                  label="Gönderim Tarihi ve Saati"
                  placeholder="Tarih ve saat seçin"
                  value={scheduledDate}
                  onChange={setScheduledDate}
                  minDate={new Date()}
                  locale="tr"
                  leftSection={<IconCalendar size={16} />}
                  valueFormat="DD MMMM YYYY HH:mm"
                  required
                  clearable
                />
              )}
            </Stack>

            {/* Alt Butonlar */}
            <Group justify="space-between" mt="md">
              <Text size="xs" c="dimmed">
                Toplam {filteredPatients.length} hasta listeleniyor
              </Text>
              <Group gap="xs">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    onClose();
                    resetForm();
                  }}
                >
                  İptal
                </Button>
                <Button
                  leftSection={sendNow ? <IconSend size={16} /> : <IconClock size={16} />}
                  onClick={handleSend}
                  disabled={selectedIds.length === 0 || (!sendNow && !scheduledDate)}
                  loading={sending}
                  color="violet"
                >
                  {sendNow ? `Gönder (${selectedIds.length})` : `Planla (${selectedIds.length})`}
                </Button>
              </Group>
            </Group>
          </>
        )}

        {/* Desteklenmeyen kategori için kapatma butonu */}
        {isUnsupportedCategory && (
          <Group justify="flex-end">
            <Button 
              variant="outline" 
              onClick={() => {
                onClose();
                resetForm();
              }}
            >
              Kapat
            </Button>
          </Group>
        )}
      </Stack>
    </Modal>
  );
};

export default SendTemplateModal;