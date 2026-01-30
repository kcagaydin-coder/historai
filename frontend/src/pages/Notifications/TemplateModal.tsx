import React from 'react';
import {
  Modal,
  Stack,
  TextInput,
  Textarea,
  Select,
  Button,
  Group,
  SimpleGrid,
  Alert,
  Badge,
  Text,
  Box,
} from '@mantine/core';
import { UseFormReturnType } from '@mantine/form';
import { IconCheck, IconInfoCircle } from '@tabler/icons-react';
import { useAuth } from '../../contexts/AuthContext';

interface PlaceholderItem {
  key: string;
  desc: string;
}

const PLACEHOLDERS: Record<string, PlaceholderItem[]> = {
  appointment: [
    { key: '{patient_name}', desc: 'Hastanın tam adı' },
    { key: '{first_name}', desc: 'Hastanın adı' },
    { key: '{appointment_date}', desc: 'Randevu tarihi' },
    { key: '{appointment_time}', desc: 'Randevu saati' },
    { key: '{doctor_name}', desc: 'Doktor adı' },
    { key: '{clinic_name}', desc: 'Klinik adı' }
  ],
  missed: [
    { key: '{patient_name}', desc: 'Hastanın tam adı' },
    { key: '{first_name}', desc: 'Hastanın adı' },
    { key: '{appointment_date}', desc: 'Randevu tarihi' },
    { key: '{appointment_time}', desc: 'Randevu saati' },
    { key: '{clinic_name}', desc: 'Klinik adı' },
    { key: '{doctor_name}', desc: 'Doktor adı' },
  ],
  birthday: [
    { key: '{patient_name}', desc: 'Hastanın tam adı' },
    { key: '{first_name}', desc: 'Hastanın adı' },
    { key: '{clinic_name}', desc: 'Klinik adı' }
  ],
  treatment: [
    { key: '{patient_name}', desc: 'Hastanın tam adı' },
    { key: '{first_name}', desc: 'Hastanın adı' },
    { key: '{treatment_type}', desc: 'Tedavi türü' },
    { key: '{treatment_date}', desc: 'Tedavi tarihi' },
    { key: '{control_date}', desc: 'Kontrol tarihi' },
    { key: '{doctor_name}', desc: 'Doktor adı' },
    { key: '{tooth_number}', desc: 'Diş numarası' },
    { key: '{clinic_name}', desc: 'Klinik adı' }
  ],
  promotion: [
    { key: '{patient_name}', desc: 'Hastanın tam adı' },
    { key: '{first_name}', desc: 'Hastanın adı' },
    { key: '{clinic_name}', desc: 'Klinik adı' }
  ],
  custom: [
    { key: '{patient_name}', desc: 'Hastanın tam adı' },
    { key: '{first_name}', desc: 'Hastanın adı' },
    { key: '{clinic_name}', desc: 'Klinik adı' }
  ]
};

interface TemplateModalProps {
  opened: boolean;
  onClose: () => void;
  onSave: () => void;
  loading: boolean;
  editingTemplate: any;
  templateForm: UseFormReturnType<any>;
}

const TemplateModal: React.FC<TemplateModalProps> = ({
  opened,
  onClose,
  onSave,
  loading,
  editingTemplate,
  templateForm
}) => {
  const { user } = useAuth();
  const clinicName = user?.tenant_name || 'HistorAI Clinic';
  
  const category = (templateForm.values.templateCategory as string) || 'custom';
  const availablePlaceholders = PLACEHOLDERS[category] || PLACEHOLDERS.custom;
  const isPromotion = category === 'promotion';

  const insertPlaceholder = (placeholder: string) => {
    const currentContent = templateForm.values.templateContent || '';
    templateForm.setFieldValue('templateContent', currentContent + placeholder);
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={editingTemplate ? 'Şablonu Düzenle' : 'Yeni Şablon Oluştur'}
      size="xl"
    >
      <Stack gap="md">
        <TextInput
          label="Şablon Adı"
          placeholder="Örn: Randevu Hatırlatma"
          required
          {...templateForm.getInputProps('templateName')}
        />
        
        <SimpleGrid cols={2}>
          <Select
            label="Şablon Türü"
            data={[
              { value: 'email', label: 'E-posta' },
              { value: 'sms', label: 'SMS' }
            ]}
            required
            {...templateForm.getInputProps('templateType')}
          />
          <Select
            label="Kategori"
            data={[
              { value: 'appointment', label: 'Randevu Hatırlatma' },
              { value: 'missed', label: 'Kaçırılan Randevu' },
              { value: 'birthday', label: 'Doğum Günü' },
              { value: 'treatment', label: 'Tedavi Hatırlatma' },
              { value: 'promotion', label: 'Kampanya/Duyuru' },
              { value: 'custom', label: 'Özel Şablon' },
            ]}
            required
            {...templateForm.getInputProps('templateCategory')}
          />
        </SimpleGrid>

        {isPromotion && (
          <Alert icon={<IconInfoCircle size={16} />} color="violet" variant="light">
            <Text size="sm" fw={600}>💡 Kampanya Şablonu</Text>
            <Text size="xs" mt={4}>
              Bu şablon kaydedildikten sonra <strong>otomatik olarak her ayın 1'inde</strong> saat 09:00'da gönderilir.
            </Text>
          </Alert>
        )}

        {category === 'custom' && (
          <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
            <Text size="sm" fw={600}>💡 Özel Şablon</Text>
            <Text size="xs" mt={4}>
              Bu şablon <strong>otomatik gönderilmez</strong>. Manuel olarak seçili hastalara gönderebilirsiniz.
            </Text>
          </Alert>
        )}
        
        {templateForm.values.templateType === 'email' && (
          <TextInput
            label="E-posta Konusu"
            placeholder="Örn: Randevu Hatırlatma"
            required
            {...templateForm.getInputProps('templateSubject')}
          />
        )}
        
        <Alert icon={<IconInfoCircle size={16} />} color="gray" variant="light">
          <Text size="sm" fw={600} mb={8}>
            Kullanılabilir Değişkenler (Tıklayarak ekleyin):
          </Text>
          <Group gap={8}>
            {availablePlaceholders.map((ph) => (
              <Badge
                key={ph.key}
                variant="light"
                style={{ cursor: 'pointer' }}
                onClick={() => insertPlaceholder(ph.key)}
                title={ph.desc}
              >
                {ph.key}
              </Badge>
            ))}
          </Group>
          <Box mt={12}>
            <Text size="xs" c="dimmed">
              💡 <strong>Bold yapmak için:</strong> **kelime** kullanın
            </Text>
            <Text size="xs" c="dimmed">
              💡 <strong>Yeni satır için:</strong> Enter tuşuna basın
            </Text>
          </Box>
        </Alert>
        
        <Textarea
          label="Şablon İçeriği"
          placeholder={isPromotion
            ? `Sayın {patient_name},

**Özel Kampanya!**

Bu ay sizin için özel fırsatlarımız var.

Hemen randevu alın, sağlıklı gülüşlere kavuşun!

İyi günler dileriz.
${clinicName}`
            : category === 'treatment' 
            ? `Sayın {patient_name},

{treatment_date} tarihinde **{treatment_type}** tedaviniz için randevunuz bulunmaktadır.

**Tedavi Bilgileri:**
- Tedavi Türü: {treatment_type}
- Diş No: {tooth_number}
- Doktor: {doctor_name}

Randevunuza zamanında gelmeyi unutmayın.

Sağlıklı günler dileriz.
${clinicName}`
            : `Sayın {patient_name},

Size önemli bir bilgilendirme yapmak istiyoruz.

**Önemli:** Lütfen dikkate alın.

İyi günler dileriz.
${clinicName}`}
          minRows={8}
          autosize
          required
          {...templateForm.getInputProps('templateContent')}
        />
        
        <Group justify="flex-end" mt="md">
          <Button variant="outline" onClick={onClose}>
            İptal
          </Button>
          <Button 
            onClick={onSave} 
            loading={loading} 
            leftSection={<IconCheck size={16} />}
          >
            {editingTemplate ? 'Güncelle' : 'Oluştur'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

export default TemplateModal;