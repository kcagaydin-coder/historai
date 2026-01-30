import React, { useState, useEffect } from 'react';
import { 
  Modal, Stack, Alert, Button, Group, Text, Paper, 
  ScrollArea, Textarea, Select, Tabs, Card, Divider, Loader, Badge, Grid
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { 
  IconAlertCircle, IconCheck, IconX, IconStethoscope, 
  IconFileText, IconArrowRight, IconUser, IconSend, IconTrash
} from '@tabler/icons-react';
import { 
  consultationService,
  ConsultationRequest,
  ConsultationRequestCreate,
  ExternalDoctor
} from '../../services/consultationService';

// Type Definitions
interface TemplateField {
  key: string;
  label: string;
  type: string;
  placeholder?: string;
}

interface ConsultationTemplate {
  id: string;
  name: string;
  from: string;
  to: string;
  template: string;
  fields: TemplateField[];
}

interface Doctor {
  id: number;
  first_name: string;
  last_name: string;
  specialty: string;
  role: string;
  type: 'internal' | 'external';
}

interface Patient {
  id: number;
  first_name: string;
  last_name: string;
  identity_number: string;
}

type FormDataType = Record<string, string>;

// Şablonlar
const CONSULTATION_TEMPLATES: {
  internal: ConsultationTemplate[];
  external: ConsultationTemplate[];
} = {
    internal: [
        {
          id: 'ortho-perio',
          name: 'Ortodonti → Periodontoloji',
          from: 'Ortodonti',
          to: 'Periodontoloji',
          template: `Sayın Meslektaşım,
    
    {patient_name} isimli hastamızın ortodontik tedavi öncesi periodontal değerlendirme ihtiyacı bulunmaktadır.
    
    HASTANıN MEVCUT DURUMU:
    {current_condition}
    
    PLANLANAN TEDAVİ:
    {planned_treatment}
    
    DEĞERLENDİRME TALEBİ:
    - Periodontal sağlık durumu
    - Kemik ve dişeti kalınlığı
    - Ortodontik tedavi öncesi gerekli periodontal müdahaleler
    - Tedavi sırasında dikkat edilmesi gereken hususlar
    
    {additional_notes}
    
    Bilgilerinize sunulur.`,
          fields: [
            { key: 'current_condition', label: 'Hastanın Mevcut Durumu', type: 'textarea' },
            { key: 'planned_treatment', label: 'Planlanan Ortodontik Tedavi', type: 'textarea' },
            { key: 'additional_notes', label: 'Ek Notlar (Opsiyonel)', type: 'textarea' }
          ]
        },
        {
          id: 'endo-prosth',
          name: 'Endodonti → Protetik',
          from: 'Endodonti',
          to: 'Protetik',
          template: `Sayın Meslektaşım,
    
    {patient_name} isimli hastamızın endodontik tedavisi tamamlanmıştır.
    
    YAPILAN İŞLEMLER:
    {completed_procedures}
    
    DİŞİN DURUMU:
    {tooth_condition}
    
    PROTETİK DEĞERLENDİRME TALEBİ:
    - Restorasyon tipi önerisi
    - Post-core gereksinimi
    - Crown hazırlığı için uygunluk
    
    {additional_notes}
    
    Saygılarımla.`,
          fields: [
            { key: 'completed_procedures', label: 'Tamamlanan Endodontik İşlemler', type: 'textarea' },
            { key: 'tooth_condition', label: 'Dişin Mevcut Durumu', type: 'textarea' },
            { key: 'additional_notes', label: 'Ek Notlar', type: 'textarea' }
          ]
        },
        {
          id: 'oral-surgery-perio',
          name: 'Oral Cerrahi → Periodontoloji',
          from: 'Oral Cerrahi',
          to: 'Periodontoloji',
          template: `Sayın Meslektaşım,
    
    {patient_name} isimli hastamıza cerrahi işlem sonrası periodontal değerlendirme için danışmak istiyorum.
    
    CERRAHİ İŞLEM:
    {surgical_procedure}
    
    MEVCUT DURUM:
    {current_status}
    
    DEĞERLENDİRME TALEBİ:
    {evaluation_request}
    
    Bilgilerinize sunulur.`,
          fields: [
            { key: 'surgical_procedure', label: 'Yapılan Cerrahi İşlem', type: 'textarea' },
            { key: 'current_status', label: 'Hastanın Mevcut Durumu', type: 'textarea' },
            { key: 'evaluation_request', label: 'İstenen Değerlendirme', type: 'textarea' }
          ]
        }
      ],
      external: [
        {
          id: 'dental-cardio',
          name: 'Diş Hekimliği → Kardiyoloji',
          from: 'Diş Hekimliği',
          to: 'Kardiyoloji',
          template: `Sayın Prof. Dr.,
    
    {patient_name} ({patient_tc}) isimli hastamıza dental cerrahi işlem planlanmaktadır.
    
    HASTANıN TıBBİ GEÇMİŞİ:
    {medical_history}
    
    KULLANILAN İLAÇLAR:
    {current_medications}
    
    PLANLANAN İŞLEM:
    {planned_procedure}
    
    DANIŞMA NEDENİ:
    {consultation_reason}
    
    SORULARIMIZ:
    1. İşlem öncesi antikoagülan/antiplatelet tedavi düzenlemesi gerekir mi?
    2. Antibiyotik profilaksisi endikasyonu var mı?
    3. İşlem için kardiyak risk değerlendirmeniz nedir?
    4. Özel önlem alınması gereken durumlar var mı?
    
    {additional_questions}
    
    Görüşlerinizi bekliyorum.
    Saygılarımla,
    Dr. {dentist_name}`,
          fields: [
            { key: 'medical_history', label: 'Kardiyak Geçmiş', type: 'textarea', placeholder: 'Örn: Mitral valv yetersizliği, 2020 yılında stent...' },
            { key: 'current_medications', label: 'Kullandığı İlaçlar', type: 'textarea', placeholder: 'Örn: Aspirin 100mg, Plavix 75mg...' },
            { key: 'planned_procedure', label: 'Planlanan İşlem', type: 'textarea', placeholder: 'Örn: Alt sol 3. molar dişin cerrahi çekimi' },
            { key: 'consultation_reason', label: 'Konsültasyon Nedeni', type: 'textarea', placeholder: 'Örn: Hasta warfarin kullanıyor, INR değerleri yüksek' },
            { key: 'additional_questions', label: 'Ek Sorular (Opsiyonel)', type: 'textarea' }
          ]
        },
        {
          id: 'dental-endo',
          name: 'Diş Hekimliği → Endokrinoloji',
          from: 'Diş Hekimliği',
          to: 'Endokrinoloji',
          template: `Sayın Prof. Dr.,
    
    {patient_name} ({patient_tc}) isimli diyabetik hastamıza cerrahi müdahale planlanmaktadır.
    
    DİYABET BİLGİLERİ:
    {diabetes_info}
    
    KULLANILAN İLAÇLAR:
    {current_medications}
    
    SON LABORATUVAR SONUÇLARI:
    {lab_results}
    
    PLANLANAN İŞLEM:
    {planned_procedure}
    
    SORULARIMIZ:
    1. Glisemik kontrol cerrahi işlem için uygun mu?
    2. İşlem öncesi/sonrası insülin/OAD düzenlemesi gerekir mi?
    3. İşlem günü hasta kaç saat açlık bırakılmalı?
    4. Antibiyotik profilaksisi endikasyonu var mı?
    5. İşlem sonrası takip önerileriniz nelerdir?
    
    {additional_questions}
    
    Görüşlerinizi bekliyorum.
    Saygılarımla,
    Dr. {dentist_name}`,
          fields: [
            { key: 'diabetes_info', label: 'Diyabet Tipi ve Süresi', type: 'textarea', placeholder: 'Örn: Tip 2 DM, 15 yıldır takipli' },
            { key: 'current_medications', label: 'Kullandığı İlaçlar', type: 'textarea', placeholder: 'Örn: Metformin 1000mg 2x1, İnsülin...' },
            { key: 'lab_results', label: 'Son HbA1c ve AKŞ Değerleri', type: 'textarea', placeholder: 'Örn: HbA1c: 8.2%, AKŞ: 180 mg/dL' },
            { key: 'planned_procedure', label: 'Planlanan İşlem', type: 'textarea' },
            { key: 'additional_questions', label: 'Ek Sorular', type: 'textarea' }
          ]
        },
        {
          id: 'dental-hemato',
          name: 'Diş Hekimliği → Hematoloji',
          from: 'Diş Hekimliği',
          to: 'Hematoloji',
          template: `Sayın Prof. Dr.,
    
    {patient_name} ({patient_tc}) isimli hastamıza invaziv dental işlem planlanmaktadır.
    
    HEMATOLOJİK DURUM:
    {hematologic_condition}
    
    KULLANILAN İLAÇLAR:
    {current_medications}
    
    SON KOAGÜLASYON TESTLERİ:
    {coagulation_tests}
    
    PLANLANAN İŞLEM:
    {planned_procedure}
    
    SORULARIMIZ:
    1. Mevcut koagülasyon durumu işlem için uygun mu?
    2. Antikoagülan tedavide değişiklik gerekir mi?
    3. Pre-operatif kan/trombosit transfüzyonu endikasyonu var mı?
    4. İşlem sonrası kanama riski ve önlemler nelerdir?
    5. Hangi hemostatik ajanları kullanabiliriz?
    
    {additional_questions}
    
    Acil görüşlerinizi rica ederim.
    Saygılarımla,
    Dr. {dentist_name}`,
          fields: [
            { key: 'hematologic_condition', label: 'Hematolojik Tanı', type: 'textarea', placeholder: 'Örn: Hemofili A, von Willebrand hastalığı...' },
            { key: 'current_medications', label: 'Kullandığı İlaçlar', type: 'textarea' },
            { key: 'coagulation_tests', label: 'Son Koagülasyon Test Sonuçları', type: 'textarea', placeholder: 'Örn: INR, aPTT, PT değerleri' },
            { key: 'planned_procedure', label: 'Planlanan İşlem', type: 'textarea' },
            { key: 'additional_questions', label: 'Ek Sorular', type: 'textarea' }
          ]
        }
      ]
    };

interface ConsultationModalsProps {
  modalType: 'create' | 'view' | 'edit' | 'delete' | 'response' | null;
  setModalType: (type: 'create' | 'view' | 'edit' | 'delete' | 'response' | null) => void;
  selectedConsultation: ConsultationRequest | null;
  doctors: Doctor[];
  externalDoctors: ExternalDoctor[];
  patients: Patient[];
  loadingDoctors: boolean;
  loadingPatients: boolean;
  currentDentist: string;
  onRefresh: () => void;
  getStatusBadge: (status: ConsultationRequest['status']) => React.ReactElement;
  getPriorityBadge: (priority: ConsultationRequest['priority']) => React.ReactElement;
}

export default function ConsultationModals({
  modalType,
  setModalType,
  selectedConsultation,
  doctors,
  externalDoctors,
  patients,
  loadingDoctors,
  loadingPatients,
  currentDentist,
  onRefresh,
  getStatusBadge,
  getPriorityBadge
}: ConsultationModalsProps) {
  // Create Modal States
  const [activeTab, setActiveTab] = useState<'internal' | 'external'>('internal');
  const [selectedTemplate, setSelectedTemplate] = useState<ConsultationTemplate | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [formData, setFormData] = useState<FormDataType>({});
  const [submitting, setSubmitting] = useState(false);

  // Edit Modal States
  const [editContent, setEditContent] = useState('');
  const [editPriority, setEditPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [editNotes, setEditNotes] = useState('');

  // Response Modal State
  const [responseText, setResponseText] = useState('');

  useEffect(() => {
    if (modalType === 'edit' && selectedConsultation) {
      setEditContent(selectedConsultation.content);
      setEditPriority(selectedConsultation.priority);
      setEditNotes(selectedConsultation.notes || '');
    }
  }, [modalType, selectedConsultation]);
  

  // Reset create modal
  const resetCreateModal = () => {
    setSelectedTemplate(null);
    setSelectedPatient(null);
    setSelectedDoctor(null);
    setFormData({});
  };

  // Handle template selection
  const handleTemplateSelect = (templateId: string) => {
    const template = [...CONSULTATION_TEMPLATES.internal, ...CONSULTATION_TEMPLATES.external]
      .find(t => t.id === templateId);
    
    if (template) {
      setSelectedTemplate(template);
      const initialData: FormDataType = {};
      template.fields.forEach(field => {
        initialData[field.key] = '';
      });
      setFormData(initialData);
    }
  };

  // Generate consultation text
  const generateConsultationText = () => {
    if (!selectedTemplate || !selectedPatient) return '';
    let text = selectedTemplate.template;
    const patientName = `${selectedPatient.first_name} ${selectedPatient.last_name}`;
    text = text.replace('{patient_name}', patientName);
    text = text.replace('{patient_tc}', selectedPatient.identity_number || '');
    text = text.replace('{dentist_name}', currentDentist);
    Object.keys(formData).forEach(key => {
      text = text.replace(`{${key}}`, formData[key] || '[Boş]');
    });
    return text;
  };

  // Submit consultation
  const handleSubmit = async () => {
    if (!selectedTemplate || !selectedPatient || !selectedDoctor) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen tüm alanları doldurun!',
        color: 'yellow'
      });
      return;
    }

    setSubmitting(true);
    try {
      const consultationData: ConsultationRequestCreate = {
        patient_id: selectedPatient.id,
        to_doctor_id: selectedDoctor.id,
        consultation_type: activeTab,
        template_id: selectedTemplate.id,
        template_name: selectedTemplate.name,
        from_specialty: selectedTemplate.from,
        to_specialty: selectedTemplate.to,
        content: generateConsultationText(),
        priority: 'normal',
        notes: formData.additional_notes || undefined
      };

      await consultationService.createConsultation(consultationData);
      onRefresh();
      setModalType(null);
      resetCreateModal();
      
      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon oluşturuldu',
        color: 'green',
        icon: <IconCheck size={16} />
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Konsültasyon oluşturulurken hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handle response
  const handleRespond = async () => {
    if (!selectedConsultation || !responseText.trim()) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen yanıt metnini girin!',
        color: 'yellow'
      });
      return;
    }

    try {
      await consultationService.respondToConsultation(selectedConsultation.id, responseText);
      onRefresh();
      setModalType(null);
      setResponseText('');
      
      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon yanıtlandı',
        color: 'green',
        icon: <IconCheck size={16} />
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Yanıt gönderilirken hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedConsultation) return;

    try {
      await consultationService.deleteConsultation(selectedConsultation.id);
      onRefresh();
      setModalType(null);
      
      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon silindi',
        color: 'green',
        icon: <IconCheck size={16} />
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Konsültasyon silinirken hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    }
  };

  // Handle edit
  const handleEdit = async () => {
    if (!selectedConsultation) return;

    try {
      await consultationService.updateConsultation(selectedConsultation.id, {
        content: editContent,
        priority: editPriority,
        notes: editNotes
      });
      
      onRefresh();
      setModalType(null);
      
      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon güncellendi',
        color: 'green',
        icon: <IconCheck size={16} />
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Konsültasyon güncellenirken hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    }
  };

  const availableTemplates = activeTab === 'internal' 
    ? CONSULTATION_TEMPLATES.internal 
    : CONSULTATION_TEMPLATES.external;

  const availableDoctors = activeTab === 'internal' 
    ? doctors.filter(d => d.type === 'internal')
    : externalDoctors.map(ed => ({
        id: ed.id,
        first_name: ed.first_name,
        last_name: ed.last_name,
        specialty: ed.specialty,
        role: ed.specialty,
        type: 'external' as const
      }));

  return (
    <>
      {/* Create Modal */}
      <Modal
        opened={modalType === 'create'}
        onClose={() => {
          setModalType(null);
          resetCreateModal();
        }}
        title="Yeni Konsültasyon Oluştur"
        size="xl"
      >
        <Stack gap="md">
          <Tabs value={activeTab} onChange={(value) => setActiveTab(value as 'internal' | 'external')}>
            <Tabs.List>
              <Tabs.Tab value="internal" leftSection={<IconStethoscope size={16} />}>
                İç Konsültasyon
              </Tabs.Tab>
              <Tabs.Tab value="external" leftSection={<IconFileText size={16} />}>
                Dış Konsültasyon
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>

          {activeTab === 'external' && externalDoctors.length === 0 && (
              <Alert icon={<IconAlertCircle size={16} />} color="blue">
                Henüz dış hekim tanımlanmamış. Dış konsültasyon oluşturmak için önce dış hekim ekleyin.
              </Alert>
            )}
            
          {!selectedTemplate ? (
            <Stack gap="xs">
              <Text fw={500}>Konsültasyon Şablonu Seçin:</Text>
              {availableTemplates.map(template => (
                <Card 
                  key={template.id} 
                  withBorder 
                  padding="md"
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleTemplateSelect(template.id)}
                >
                  <Group justify="space-between">
                    <Stack gap={4}>
                      <Text fw={600}>{template.name}</Text>
                      <Text size="sm" c="dimmed">{template.from} → {template.to}</Text>
                    </Stack>
                    <IconArrowRight size={20} />
                  </Group>
                </Card>
              ))}
            </Stack>
          ) : (
            <>
              <Alert icon={<IconCheck size={16} />} color="blue">
                Şablon: <strong>{selectedTemplate.name}</strong>
                <Button 
                  size="xs" 
                  variant="subtle" 
                  onClick={() => setSelectedTemplate(null)}
                  ml="xs"
                >
                  Değiştir
                </Button>
              </Alert>

              <Select
                label="Hasta Seçin"
                placeholder="Hasta seçin"
                data={patients.map(p => ({ 
                  value: p.id.toString(), 
                  label: `${p.first_name} ${p.last_name} (${p.identity_number})` 
                }))}
                value={selectedPatient?.id.toString()}
                onChange={(val) => setSelectedPatient(patients.find(p => p.id.toString() === val) || null)}
                searchable
                required
                disabled={loadingPatients}
                leftSection={loadingPatients ? <Loader size="xs" /> : <IconUser size={16} />}
              />

              <Select
                label={`${activeTab === 'internal' ? 'Hekim' : 'Tıp Hekimi'} Seçin`}
                placeholder="Doktor seçin"
                data={availableDoctors.map(d => ({ 
                  value: d.id.toString(), 
                  label: `Dr. ${d.first_name} ${d.last_name} (${d.specialty})` 
                }))}
                value={selectedDoctor?.id.toString()}
                onChange={(val) => setSelectedDoctor(availableDoctors.find(d => d.id.toString() === val) || null)}
                searchable
                required
                disabled={loadingDoctors || availableDoctors.length === 0}
                leftSection={loadingDoctors ? <Loader size="xs" /> : <IconStethoscope size={16} />}
              />

              <Divider />

              <Text fw={500}>Konsültasyon Detayları:</Text>
              {selectedTemplate.fields.map(field => (
                <Textarea
                  key={field.key}
                  label={field.label}
                  placeholder={field.placeholder || `${field.label} girin...`}
                  value={formData[field.key] || ''}
                  onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                  minRows={3}
                  required={!field.label.includes('Opsiyonel')}
                />
              ))}

              {selectedPatient && (
                <>
                  <Divider label="Konsültasyon Önizleme" />
                  <Paper withBorder p="md" bg="gray.0">
                    <ScrollArea h={200}>
                      <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                        {generateConsultationText()}
                      </Text>
                    </ScrollArea>
                  </Paper>
                </>
              )}

              <Group justify="flex-end">
                <Button variant="outline" onClick={() => setModalType(null)}>
                  İptal
                </Button>
                <Button 
                  onClick={handleSubmit} 
                  leftSection={<IconCheck size={16} />}
                  loading={submitting}
                >
                  Konsültasyon Gönder
                </Button>
              </Group>
            </>
          )}
        </Stack>
      </Modal>

      {/* View Modal */}
      <Modal
        opened={modalType === 'view'}
        onClose={() => setModalType(null)}
        title="Konsültasyon Detayı"
        size="lg"
      >
        {selectedConsultation && (
          <Stack gap="md">
            <Grid>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Hasta</Text>
                <Text fw={600}>
                  {selectedConsultation.patient_first_name} {selectedConsultation.patient_last_name}
                </Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Durum</Text>
                {getStatusBadge(selectedConsultation.status)}
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Şablon</Text>
                <Text>{selectedConsultation.template_name}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Öncelik</Text>
                {getPriorityBadge(selectedConsultation.priority)}
              </Grid.Col>
            </Grid>

            <Divider />

            <div>
              <Text size="sm" c="dimmed" mb="xs">Konsültasyon Metni</Text>
              <Paper withBorder p="md" bg="gray.0">
                <ScrollArea h={300}>
                  <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                    {selectedConsultation.content}
                  </Text>
                </ScrollArea>
              </Paper>
            </div>

            {selectedConsultation.response && (
              <>
                <Divider label="Konsültasyon Yanıtı" />
                <Paper withBorder p="md" bg="green.0">
                  <Group justify="space-between" mb="xs">
                    <Text size="sm" fw={600}>Yanıt</Text>
                    {selectedConsultation.response_date && (
                      <Text size="xs" c="dimmed">
                        {new Date(selectedConsultation.response_date).toLocaleString('tr-TR')}
                      </Text>
                    )}
                  </Group>
                  <ScrollArea h={200}>
                    <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                      {selectedConsultation.response}
                    </Text>
                  </ScrollArea>
                </Paper>
              </>
            )}

            <Group justify="flex-end">
              <Button variant="outline" onClick={() => setModalType(null)}>
                Kapat
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* Response Modal */}
      <Modal
        opened={modalType === 'response'}
        onClose={() => {
          setModalType(null);
          setResponseText('');
        }}
        title="Konsültasyona Yanıt Ver"
        size="lg"
      >
        {selectedConsultation && (
          <Stack gap="md">
            <Alert icon={<IconAlertCircle size={16} />} color="blue">
              <Text size="sm" fw={600}>
                {selectedConsultation.patient_first_name} {selectedConsultation.patient_last_name} - {selectedConsultation.template_name}
              </Text>
            </Alert>

            <Paper withBorder p="md" bg="gray.0">
              <Text size="sm" fw={600} mb="xs">Konsültasyon İçeriği:</Text>
              <ScrollArea h={200}>
                <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                  {selectedConsultation.content}
                </Text>
              </ScrollArea>
            </Paper>

            <Divider />

            <Textarea
              label="Yanıtınız"
              placeholder="Konsültasyon yanıtınızı buraya yazın..."
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              minRows={6}
              required
            />

            <Group justify="flex-end">
              <Button variant="outline" onClick={() => {
                setModalType(null);
                setResponseText('');
              }}>
                İptal
              </Button>
              <Button 
                color="green"
                leftSection={<IconSend size={16} />}
                onClick={handleRespond}
                disabled={!responseText.trim()}
              >
                Yanıtı Gönder
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal
        opened={modalType === 'delete'}
        onClose={() => setModalType(null)}
        title="Konsültasyonu Sil"
        size="md"
      >
        {selectedConsultation && (
          <Stack gap="md">
            <Alert icon={<IconAlertCircle size={16} />} color="red">
              Bu konsültasyonu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
            </Alert>

            <Paper withBorder p="md" bg="gray.0">
              <Text size="sm" fw={600}>
                {selectedConsultation.patient_first_name} {selectedConsultation.patient_last_name}
              </Text>
              <Text size="sm" c="dimmed">
                {selectedConsultation.template_name}
              </Text>
            </Paper>

            <Group justify="flex-end">
              <Button variant="outline" onClick={() => setModalType(null)}>
                İptal
              </Button>
              <Button 
                color="red"
                leftSection={<IconTrash size={16} />}
                onClick={handleDelete}
              >
                Sil
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        opened={modalType === 'edit'}
        onClose={() => setModalType(null)}
        title="Konsültasyonu Düzenle"
        size="lg"
      >
        {selectedConsultation && (
          <Stack gap="md">
            <Alert icon={<IconAlertCircle size={16} />} color="blue">
              <Text size="sm" fw={600}>
                {selectedConsultation.patient_first_name} {selectedConsultation.patient_last_name}
              </Text>
            </Alert>

            <Textarea
              label="Konsültasyon İçeriği"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              minRows={8}
              required
            />

            <Select
              label="Öncelik"
              data={[
                { value: 'low', label: 'Düşük' },
                { value: 'normal', label: 'Normal' },
                { value: 'high', label: 'Yüksek' },
                { value: 'urgent', label: 'Acil' }
              ]}
              value={editPriority}
              onChange={(val) => setEditPriority(val as any)}
            />

            <Textarea
              label="Notlar"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              minRows={3}
              placeholder="Ek notlar..."
            />

            <Group justify="flex-end">
              <Button variant="outline" onClick={() => setModalType(null)}>
                İptal
              </Button>
              <Button 
                leftSection={<IconCheck size={16} />}
                onClick={handleEdit}
              >
                Güncelle
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </>
  );
}