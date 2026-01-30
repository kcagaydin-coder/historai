import React, { useState, useEffect } from 'react';
import {
  Paper,
  Title,
  Button,
  Group,
  TextInput,
  Select,
  Stack,
  Grid,
  Divider,
  Badge,
  ActionIcon,
  NumberInput,
  Textarea,
  Alert,
  Text,
  Loader,
} from '@mantine/core';
import {
  IconEdit,
  IconUser,
  IconCalendarEvent,
  IconDental,
  IconCurrencyLira,
  IconTrash,
  IconPlus,
  IconCheck,
  IconAlertCircle,
  IconX,
  Icon3dCubeSphere,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../services/api';
import { FormData, Patient, TreatmentType, PaymentMethod, TreatmentItem } from './TreatmentPlan';
import TeethSelector3D from '../../teeth3d/containers/TeethSelector3D';

interface TreatmentPlanFormProps {
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  patients: Patient[];
  treatmentTypes: TreatmentType[];
  paymentMethods: PaymentMethod[];
  editMode: boolean;
  editingId: number | null;
  loading: boolean;
  user: any;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

const TreatmentPlanForm: React.FC<TreatmentPlanFormProps> = ({
  formData,
  setFormData,
  patients,
  treatmentTypes,
  paymentMethods,
  editMode,
  editingId,
  loading,
  user,
  onClose,
  onSuccess,
}) => {
  const [teethSelectorOpen, setTeethSelectorOpen] = useState(false);
  const [currentTreatmentId, setCurrentTreatmentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    console.log('TreatmentPlanForm - Patients Count:', patients.length);
    console.log('TreatmentPlanForm - Loading:', loading);
    console.log('TreatmentPlanForm - Patients:', patients);
  }, [patients, loading]);

  const maskIdentityNumber = (identityNumber: string | undefined) => {
    if (!identityNumber || identityNumber.length !== 11) return '';
    return `${identityNumber.substring(0, 3)}****${identityNumber.substring(9)}`;
  };

  const updateTreatment = (id: string, field: keyof TreatmentItem, value: any) => {
    setFormData((prev) => ({
      ...prev,
      treatments: prev.treatments.map((t) => (t.id === id ? { ...t, [field]: value } : t)),
    }));
  };

  const handleTreatmentTypeChange = (id: string, value: string | null) => {
    if (!value) return;
    const treatment = treatmentTypes.find((t) => t.id === parseInt(value));
    if (treatment) {
      setFormData((prev) => ({
        ...prev,
        treatments: prev.treatments.map((t) =>
          t.id === id ? { ...t, treatment_type_id: value, price: parseFloat(treatment.price) } : t
        ),
      }));
    }
  };

  const calculateTotalPrice = () => {
    return formData.treatments.reduce((sum, t) => {
      const price = t.price || 0;
      const discount = t.discount || 0;
      return sum + price * (1 - discount / 100);
    }, 0);
  };

  const handleOpen3DSelector = (treatmentId: string) => {
    setCurrentTreatmentId(treatmentId);
    setTeethSelectorOpen(true);
  };

  // 3D modelinden gelen treatmentKey'i normalize et (küçük harfe çevir ve boşluksuz yap)
  const normalizeTreatmentKey = (key: string): string => {
    return key.toLowerCase().replace(/\s+/g, '');
  };

  const handleToothSelect = (
    teethArray: string[],
    treatmentKey: string,
    jawSelection: string
  ) => {
    if (!currentTreatmentId) return;
  
    console.log('🦷 3D Seçim:', { teethArray, treatmentKey, jawSelection });
  
    const teethCount = teethArray.length;
    const toothNumbersString = teethArray.join(',');
  
    const normalizedKey = normalizeTreatmentKey(treatmentKey);
  
    console.log('🔍 Aranan key:', normalizedKey);
    console.log('📋 Mevcut tedaviler:', treatmentTypes.map(t => ({
      name: t.name,
      model_key: t.model_key,
      price: t.price,
      normalized: t.model_key ? normalizeTreatmentKey(t.model_key) : null
    })));
  
    const matchedTreatment = treatmentTypes.find((t) => {
      if (!t.model_key) return false;
      return normalizeTreatmentKey(t.model_key) === normalizedKey;
    });
  
    if (matchedTreatment) {
      console.log('✅ Eşleşen tedavi bulundu:', matchedTreatment.name);
  
      const isOrthodontics =
        normalizedKey.includes("bracer") ||
        matchedTreatment.name.toLowerCase().includes("ortodonti");
  
      const isUpperJaw = (teeth: string[]) =>
        teeth.every((t) => t.startsWith("1") || t.startsWith("2"));
      const isLowerJaw = (teeth: string[]) =>
        teeth.every((t) => t.startsWith("3") || t.startsWith("4"));
  
      const basePrice = parseFloat(matchedTreatment.price) || 0;
      let totalPrice = 0;
  
      if (isOrthodontics) {
        if (teethCount < 2) {
          notifications.show({
            title: "Uyarı",
            message: "Ortodonti tek dişe uygulanamaz.",
            color: "red",
          });
          return;
        }
  
        const upper = isUpperJaw(teethArray);
        const lower = isLowerJaw(teethArray);
  
        if (upper || lower) {
          totalPrice = basePrice / 2; // Tek çene → yarı fiyat
        } else {
          totalPrice = basePrice; // Her iki çene → tam fiyat
        }
      } else {
        totalPrice = basePrice * teethCount; // Normal tedaviler → birim fiyat × diş sayısı
      }
  
      setFormData((prev) => ({
        ...prev,
        treatments: prev.treatments.map((t) =>
          t.id === currentTreatmentId
            ? {
                ...t,
                tooth_number: toothNumbersString,
                treatment_type_id: matchedTreatment.id.toString(),
                price: totalPrice,
              }
            : t
        ),
      }));
  
      const teethDisplay =
        jawSelection === 'upper'
          ? `Üst Çene (${teethCount} diş)`
          : jawSelection === 'lower'
            ? `Alt Çene (${teethCount} diş)`
            : jawSelection === 'all'
              ? `Tüm Dişler (${teethCount} diş)`
              : teethCount === 1
                ? `Diş #${teethArray[0]}`
                : `${teethCount} diş`;
  
      notifications.show({
        title: 'Diş Seçimi Başarılı',
        message: `${teethDisplay} ve ${matchedTreatment.name} seçildi. Toplam: ₺${totalPrice.toLocaleString('tr-TR')}`,
        color: 'blue',
        icon: <IconCheck size={16} />,
      });
    } else {
      console.log('⚠️ Eşleşen tedavi bulunamadı');
  
      // Sadece diş numaralarını kaydet
      setFormData((prev) => ({
        ...prev,
        treatments: prev.treatments.map((t) =>
          t.id === currentTreatmentId
            ? { ...t, tooth_number: toothNumbersString }
            : t
        ),
      }));
  
      const teethDisplay =
        teethCount === 1
          ? `Diş #${teethArray[0]}`
          : `${teethCount} diş`;
  
      notifications.show({
        title: 'Uyarı',
        message: `${teethDisplay} seçildi. Tedavi tipi "${treatmentKey}" için eşleşme bulunamadı. Lütfen manuel olarak seçin.`,
        color: 'yellow',
        icon: <IconAlertCircle size={16} />,
      });
    }
  
    setTeethSelectorOpen(false);
    setCurrentTreatmentId(null);
  };  

  const getInitialModelKey = () => {
    if (!currentTreatmentId) return 'base';

    const currentTreatment = formData.treatments.find((t) => t.id === currentTreatmentId);
    if (!currentTreatment?.treatment_type_id) return 'base';

    const selectedType = treatmentTypes.find((t) => t.id.toString() === currentTreatment.treatment_type_id);
    return selectedType?.model_key || 'base';
  };

  const handleSubmit = async () => {
    if (!formData.patient_id || formData.treatments.length === 0) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen hasta seçin ve en az bir tedavi ekleyin',
        color: 'yellow',
        icon: <IconAlertCircle size={16} />,
      });
      return;
    }

    const invalidTreatments = formData.treatments.filter((t) => !t.treatment_type_id);
    if (invalidTreatments.length > 0) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen tüm tedavileri doldurun',
        color: 'yellow',
        icon: <IconAlertCircle size={16} />,
      });
      return;
    }

    setSubmitting(true);
    try {
      if (editMode && editingId) {
        const treatment = formData.treatments[0];
        const treatmentType = treatmentTypes.find((t) => t.id === parseInt(treatment.treatment_type_id));
        const finalPrice = treatment.price || parseFloat(treatmentType?.price || '0');
  
        const payload = {
          patient_id: parseInt(formData.patient_id),
          treatment_type_id: parseInt(treatment.treatment_type_id),
          treatment_date: formData.treatment_date, // ✅ Basit string - YYYY-MM-DD formatı
          tooth_number: treatment.tooth_number || null,
          status: formData.status,
          price: finalPrice,
          discount: treatment.discount,
          notes: treatment.notes || null,
        };
  
        await api.put(`/treatment-plans/${editingId}`, payload);
      } else {
        const promises = formData.treatments.map((treatment) => {
          const treatmentType = treatmentTypes.find((t) => t.id === parseInt(treatment.treatment_type_id));
          const finalPrice = treatment.price || parseFloat(treatmentType?.price || '0');
  
          const payload = {
            patient_id: parseInt(formData.patient_id),
            treatment_type_id: parseInt(treatment.treatment_type_id),
            treatment_date: formData.treatment_date, // ✅ Basit string - YYYY-MM-DD formatı
            tooth_number: treatment.tooth_number || null,
            status: formData.status,
            price: finalPrice,
            discount: treatment.discount,
            notes: treatment.notes || null,
          };
          return api.post('/treatment-plans', payload);
        });
        await Promise.all(promises);
      }
  
      notifications.show({
        title: 'Başarılı',
        message: `${formData.treatments.length} tedavi planı ${editMode ? 'güncellendi' : 'oluşturuldu'}.`,
        color: 'green',
        icon: <IconCheck size={16} />,
      });
  
      await onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Kayıt hatası:', err);
      notifications.show({
        title: 'Hata',
        message: err?.response?.data?.message || 'İşlem sırasında bir hata oluştu',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const addTreatmentRow = () => {
    setFormData((prev) => ({
      ...prev,
      treatments: [
        ...prev.treatments,
        {
          id: crypto.randomUUID(),
          treatment_type_id: '',
          tooth_number: '',
          notes: '',
          price: 0,
          discount: 0,
        },
      ],
    }));
  };

  const removeTreatmentRow = (id: string) => {
    if (formData.treatments.length === 1) {
      notifications.show({
        title: 'Uyarı',
        message: 'En az bir tedavi bulunmalıdır',
        color: 'yellow',
        icon: <IconAlertCircle size={16} />,
      });
      return;
    }
    setFormData((prev) => ({
      ...prev,
      treatments: prev.treatments.filter((t) => t.id !== id),
    }));
  };

  return (
    <>
      <Paper
        shadow="sm"
        p="xl"
        withBorder
        style={{
          maxHeight: '70vh',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '1rem',
          }}
        >
          <Group gap="xs">
            {editMode ? <IconEdit size={28} /> : <IconUser size={28} />}
            <Title order={2}>{editMode ? 'Tedavi Planı Düzenle' : 'Yeni Tedavi Planı Oluşturma'}</Title>
          </Group>

          <Button
            variant="subtle"
            color="gray"
            onClick={onClose}
            leftSection={<IconX size={16} />}
            size="xs"
            style={{ width: 'auto', paddingInline: '6px', height: '30px', minWidth: 'unset' }}
          >
            Geri
          </Button>
        </div>

        <Stack gap="md">
          {/* HASTA SEÇİM ALANI */}
          <div>
            {loading && patients.length === 0 ? (
              <Group gap="sm" style={{ minHeight: 60 }}>
                <Loader size="sm" />
                <Text size="sm" c="dimmed">
                  Hastalar yükleniyor...
                </Text>
              </Group>
            ) : patients.length === 0 ? (
              <Alert icon={<IconAlertCircle size={16} />} color="yellow" title="Hasta Bulunamadı">
                Henüz sistemde hasta kaydı bulunmuyor. Lütfen önce hasta ekleyin.
              </Alert>
            ) : (
              <Select
                label="Hasta Seçin"
                placeholder="Hasta adı veya TC ile ara..."
                data={patients.map((p) => ({
                  value: p.id.toString(),
                  label: `${p.first_name} ${p.last_name}${
                    p.identity_number ? ` - ${maskIdentityNumber(p.identity_number)}` : ''
                  }`,
                }))}
                value={formData.patient_id}
                onChange={(value) => setFormData({ ...formData, patient_id: value || '' })}
                searchable
                required
                leftSection={<IconUser size={16} />}
                disabled={editMode}
              />
            )}
          </div>

          <Divider label="Plan Bilgileri" labelPosition="center" />

          <Grid>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <TextInput
                label="Plan Başlangıç Tarihi"
                type="date"
                value={formData.treatment_date}
                onChange={(e) => setFormData({ ...formData, treatment_date: e.currentTarget.value })}
                leftSection={<IconCalendarEvent size={16} />}
                required
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Select
                label="Plan Durumu"
                data={[
                  { value: 'planned', label: 'Planlandı (Alternatif/Öneri)' },
                  { value: 'in_progress', label: 'Onaylandı (Uygulanacak)' },
                  ...(editMode ? [{ value: 'completed', label: 'Tamamlandı' }] : []),
                ]}
                value={formData.status}
                onChange={(value) => setFormData({ ...formData, status: (value as any) || 'planned' })}
                required
              />
            </Grid.Col>
          </Grid>

          <Divider label="Planlanan Tedaviler" labelPosition="center" />

          {!editMode && (
            <Button variant="light" leftSection={<IconPlus size={16} />} onClick={addTreatmentRow} fullWidth>
              Tedavi Ekle
            </Button>
          )}

          {formData.treatments.map((treatment, index) => (
            <Paper key={treatment.id} p="md" withBorder style={{ position: 'relative' }}>
              <Stack gap="sm">
                <Group justify="space-between">
                  <Badge color="blue" variant="light">
                    Tedavi #{index + 1}
                  </Badge>
                  {formData.treatments.length > 1 && !editMode && (
                    <ActionIcon color="red" variant="light" size="sm" onClick={() => removeTreatmentRow(treatment.id!)}>
                      <IconTrash size={16} />
                    </ActionIcon>
                  )}
                </Group>

                <Select
                  label="Tedavi Türü"
                  placeholder="Tedavi seçiniz"
                  data={treatmentTypes.map((t) => ({
                    value: t.id.toString(),
                    label: `${t.name} - ₺${parseFloat(t.price).toLocaleString('tr-TR')}`,
                  }))}
                  value={treatment.treatment_type_id}
                  onChange={(value) => handleTreatmentTypeChange(treatment.id!, value)}
                  searchable
                  required
                  leftSection={<IconDental size={16} />}
                />

                <div>
                  <Text size="sm" fw={500} mb={5}>
                    Diş Numarası
                  </Text>
                  <Group gap="xs">
                    <TextInput
                      placeholder="Örn: 16 veya 31,32,33"
                      value={treatment.tooth_number}
                      onChange={(e) => updateTreatment(treatment.id!, 'tooth_number', e.currentTarget.value)}
                      leftSection={<IconDental size={16} />}
                      style={{ flex: 1 }}
                    />
                    <Button
                      variant="light"
                      leftSection={<Icon3dCubeSphere size={18} />}
                      onClick={() => handleOpen3DSelector(treatment.id!)}
                      style={{ minWidth: 150 }}
                    >
                      3D Seç
                    </Button>
                  </Group>
                </div>

                <Grid>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Tahmini Fiyat (₺)"
                      value={treatment.price}
                      onChange={(value) => updateTreatment(treatment.id!, 'price', typeof value === 'number' ? value : 0)}
                      decimalScale={2}
                      leftSection={<IconCurrencyLira size={16} />}
                      min={0}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="İndirim (%)"
                      value={treatment.discount}
                      onChange={(value) => updateTreatment(treatment.id!, 'discount', typeof value === 'number' ? value : 0)}
                      min={0}
                      max={100}
                    />
                  </Grid.Col>
                </Grid>

                <Textarea
                  label="Notlar"
                  placeholder="Bu tedavi ile ilgili notlar..."
                  value={treatment.notes}
                  onChange={(e) => updateTreatment(treatment.id!, 'notes', e.currentTarget.value)}
                  rows={2}
                />
              </Stack>
            </Paper>
          ))}

          {formData.treatments.length > 0 && (
            <Alert color="green" variant="light">
              <Group justify="space-between">
                <Text fw={500}>Toplam Tahmini Plan Tutar:</Text>
                <Text size="lg" fw={700}>
                  ₺{calculateTotalPrice().toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                </Text>
              </Group>
            </Alert>
          )}

          <Divider my="sm" />

          <Group justify="flex-end">
            <Button variant="light" onClick={onClose}>
              İptal
            </Button>
            <Button 
              onClick={handleSubmit} 
              leftSection={<IconCheck size={18} />} 
              loading={submitting}
              disabled={patients.length === 0}
            >
              {editMode ? 'Planı Güncelle' : `${formData.treatments.length} Tedaviyi Planla`}
            </Button>
          </Group>
        </Stack>
      </Paper>

      {/* 3D Diş Seçici Modal */}
      <TeethSelector3D
        opened={teethSelectorOpen}
        onClose={() => {
          setTeethSelectorOpen(false);
          setCurrentTreatmentId(null);
        }}
        onSelectTooth={handleToothSelect}
        selectedTooth={
          currentTreatmentId ? formData.treatments.find((t) => t.id === currentTreatmentId)?.tooth_number : undefined
        }
        initialTreatmentKey={getInitialModelKey()}
      />
    </>
  );
};

export default TreatmentPlanForm;