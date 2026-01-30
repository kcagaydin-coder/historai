import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Title,
  TextInput,
  Textarea,
  NumberInput,
  Button,
  Group,
  Loader,
  Alert,
  Select,
  Stack,
  Badge,
  Table,
  ActionIcon,
  Modal,
  Text,
  Divider,
  Grid,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { 
  IconCheck, 
  IconAlertCircle, 
  IconUser, 
  IconStethoscope, 
  IconDental, 
  IconPlus, 
  IconTrash, 
  IconEdit, 
  IconPackage,
  Icon3dCubeSphere 
} from '@tabler/icons-react';
import api from '../../services/api';
import { authService } from '../../services/authService';
import TeethSelector3D from '../../teeth3d/containers/TeethSelector3D';
import { DateTimePicker } from '@mantine/dates';

interface TreatmentTypeOption {
  value: string;
  label: string;
  model_key?: string;
  price?: number;
  description?:string;
}

interface MaterialUsage {
  inventoryId: string;
  productName: string;
  usedQuantity: number;
  originalQuantity: number;
  availableQuantity: number;
  unit: string;
  unitPrice: number;
}

interface InventoryItem {
  id: number;
  product_name: string;
  quantity: number;
  unit: string;
  unit_price: string;
}

const EditTreatment: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState<{ value: string; label: string }[]>([]);
  const [treatmentTypes, setTreatmentTypes] = useState<TreatmentTypeOption[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [materialUsages, setMaterialUsages] = useState<MaterialUsage[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  
  // Envanter ve modal state'leri
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [loadingInventory, setLoadingInventory] = useState(false);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<string>('');
  const [materialQuantity, setMaterialQuantity] = useState<number>(1);
  const [editingMaterial, setEditingMaterial] = useState<MaterialUsage | null>(null);

  // 3D Diş Seçici için state
  const [teethSelectorOpen, setTeethSelectorOpen] = useState(false);

  const form = useForm({
    initialValues: {
      patientName: '',
      doctorId: '',
      treatmentTypeId: '',
      description: '',
      price: 0,
      notes: '',
      status: 'planned' as 'planned' | 'active' | 'completed' | 'cancelled',
      toothNumber: '',
      toothCount: 1,
      controlDate: null as Date | null,
      treatmentDate: new Date(), // Yeni eklendi
    },
    validate: {
      doctorId: (value: string) => value ? null : 'Doktor seçilmelidir',
      treatmentTypeId: (value: string) => value ? null : 'Tedavi tipi seçilmelidir',
      description: (value: string) => value ? null : 'Tedavi açıklaması gereklidir',
      price: (value: number) => value > 0 ? null : 'Geçerli bir tedavi fiyatı gereklidir',
      treatmentDate: (value: Date | null) => value ? null : 'Tedavi tarihi seçilmelidir',
    },
  });

  // Doktorları API'den çek
  useEffect(() => {
    let mounted = true;
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await authService.getAllDoctors();
        const data = res.data.map((d: any) => ({
          value: String(d.id),
          label: `Dr. ${d.first_name} ${d.last_name}`,
        }));
        if (mounted) setDoctors(data);
      } catch (err) {
        console.error('Doktorlar yüklenirken hata:', err);
      } finally {
        if (mounted) setLoadingDoctors(false);
      }
    };
    fetchDoctors();
    return () => { mounted = false; };
  }, []);

  // Tedavi tipleri listesi
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingTypes(true);
        const res = await api.get('/treatments/types');
        const data = (res.data?.data || []).map((t: any) => ({
          value: String(t.id),
          label: t.name,
          model_key: t.model_key,
          price: parseFloat(t.price || 0),
          description: t.description,
        }));
        if (mounted) setTreatmentTypes(data);
      } catch (e) {
        console.warn('Tedavi tipleri alınamadı.', e);
      } finally {
        if (mounted) setLoadingTypes(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Envanter verilerini çek
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingInventory(true);
        const res = await api.get('/inventory');
        if (mounted && res.data?.data) {
          setInventoryItems(res.data.data);
        }
      } catch (err) {
        console.error('Envanter çekme hatası:', err);
      } finally {
        if (mounted) setLoadingInventory(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!form.values.treatmentTypeId) return;
  
    const selectedType = treatmentTypes.find(
      (t) => t.value === form.values.treatmentTypeId
    );
  
    if (!selectedType) return;
  
    if (selectedType.description) {
      form.setFieldValue('description', selectedType.description);
    } else {
      form.setFieldValue('description', selectedType.label);
    }
  
    // Fiyatı güncelle
    if (selectedType.price !== undefined) {
      const toothCount = form.values.toothCount || 1;
      const totalPrice = selectedType.price * toothCount;
      form.setFieldValue('price', totalPrice);
    }
  }, [form.values.treatmentTypeId, treatmentTypes]);
  
  useEffect(() => {
    if (!form.values.treatmentTypeId || !form.values.toothCount) return;
  
    const selectedType = treatmentTypes.find(
      (t) => t.value === form.values.treatmentTypeId
    );
  
    if (!selectedType?.price) return;
  
    const totalPrice = selectedType.price * form.values.toothCount;
    form.setFieldValue('price', totalPrice);
  }, [form.values.toothCount, form.values.treatmentTypeId, treatmentTypes]);

  // Mevcut tedaviyi yükle
  useEffect(() => {
    if (!id) return;
    let mounted = true;

    (async () => {
      try {
        setLoading(true);
        const res = await api.get(`/treatments/${id}`);
        const t = res.data?.data;

        if (mounted) {
          form.setValues({
            patientName: `${t.patient_first_name || ''} ${t.patient_last_name || ''}`.trim() || `#${t.patient_id}`,
            doctorId: t.doctor_id ? String(t.doctor_id) : '',
            treatmentTypeId: t.treatment_type_id ? String(t.treatment_type_id) : '',
            description: t.description || '',
            price: t.price ? parseFloat(t.price) : 0,
            notes: t.notes || '',
            status: t.status || 'planned',
            toothNumber: t.tooth_number || '',
            toothCount: t.tooth_count || 1,
            controlDate: t.control_date ? new Date(t.control_date) : null,
            treatmentDate: t.treatment_date ? new Date(t.treatment_date) : new Date(),
          });
        }

        // Malzeme kullanımını çek
        if (mounted) {
          setLoadingMaterials(true);
          const matRes = await api.get(`/treatments/${id}/material-usage`);
          const materials = matRes.data?.data.map((m: any) => ({
            inventoryId: String(m.inventory_id),
            productName: m.product_name,
            usedQuantity: m.quantity_used,
            originalQuantity: m.quantity_used,
            availableQuantity: m.available_quantity,
            unit: m.unit,
            unitPrice: parseFloat(m.unit_price),
          })) || [];
          setMaterialUsages(materials);
        }

      } catch (err: any) {
        console.error('Tedavi yüklenirken hata:', err);
        if (mounted) setError(err?.response?.data?.message || 'Tedavi yüklenirken hata oluştu.');
      } finally {
        if (mounted) {
          setLoading(false);
          setLoadingMaterials(false);
        }
      }
    })();

    return () => { mounted = false; };
  }, [id]);

  // 3D modelinden gelen treatmentKey'i normalize et
  const normalizeTreatmentKey = (key: string): string => {
    return key.toLowerCase().replace(/\s+/g, '');
  };

  const handleToothSelect = (
    teethArray: string[],
    treatmentKey: string,
    jawSelection: string
  ) => {
    console.log('🦷 EditTreatment - 3D Seçim:', { teethArray, treatmentKey, jawSelection });
  
    const teethCount = teethArray.length;
    const toothNumbersString = teethArray.join(',');
  
    form.setFieldValue("toothNumber", toothNumbersString);
    form.setFieldValue("toothCount", teethCount);
  
    const normalizedKey = normalizeTreatmentKey(treatmentKey);
    console.log('🔍 Aranan key:', normalizedKey);
  
    const matchedTreatment = treatmentTypes.find((t) => {
      if (!t.model_key) return false;
      return normalizeTreatmentKey(t.model_key) === normalizedKey;
    });
  
    if (!matchedTreatment) {
      // Fiyatı mevcut fiyattan hesapla
      const currentPricePerTooth = form.values.price / (form.values.toothCount || 1);
      const newTotalPrice = currentPricePerTooth * teethCount;
      form.setFieldValue('price', newTotalPrice);
  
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
        title: 'Uyarı',
        message: `${teethDisplay} seçildi. Tedavi tipi "${treatmentKey}" için eşleşme bulunamadı. Fiyat güncellendi: ₺${newTotalPrice.toLocaleString('tr-TR')}`,
        color: 'yellow',
        icon: <IconAlertCircle size={16} />,
      });
      return;
    }
  
    console.log('✅ Eşleşen tedavi bulundu:', matchedTreatment.label);
  
    form.setFieldValue('treatmentTypeId', matchedTreatment.value);
    if (matchedTreatment.description) {
      form.setFieldValue('description', matchedTreatment.description);
    }
  
    // --- ORTODONTİ TESPİTİ --- //
    const isOrthodontics =
      normalizedKey.includes("bracer") ||
      matchedTreatment.label.toLowerCase().includes("ortodonti");
  
    const isUpperJaw = (teeth: string[]) =>
      teeth.every((t) => t.startsWith("1") || t.startsWith("2"));
    const isLowerJaw = (teeth: string[]) =>
      teeth.every((t) => t.startsWith("3") || t.startsWith("4"));
  
    const basePrice = matchedTreatment.price ?? 0;
    let newTotalPrice = 0;
  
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
        newTotalPrice = basePrice / 2; // Tek çene → yarı fiyat
      } else {
        newTotalPrice = basePrice; // Hem üst hem alt çene → tam fiyat
      }
    } else {
      // Normal tedaviler → birim fiyat × diş sayısı
      newTotalPrice = basePrice * teethCount;
    }
  
    form.setFieldValue('price', newTotalPrice);
  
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
      message: `${teethDisplay} ve ${matchedTreatment.label} seçildi. Fiyat güncellendi: ₺${newTotalPrice.toLocaleString('tr-TR')}`,
      color: 'blue',
      icon: <IconCheck size={16} />,
    });
  };

  const getInitialModelKey = () => {
    if (!form.values.treatmentTypeId) return 'base';

    const selectedType = treatmentTypes.find((t) => t.value === form.values.treatmentTypeId);
    return selectedType?.model_key || 'base';
  };

  const handleAddMaterial = () => {
    if (!selectedMaterial || materialQuantity <= 0) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen malzeme ve geçerli bir miktar seçin',
        color: 'yellow',
      });
      return;
    }

    const item = inventoryItems.find(i => i.id.toString() === selectedMaterial);
    if (!item) return;

    // Stok kontrolü
    const existingMaterial = materialUsages.find(m => m.inventoryId === selectedMaterial);
    const returnedStock = existingMaterial ? existingMaterial.originalQuantity : 0;
    const availableStock = item.quantity + returnedStock;

    if (materialQuantity > availableStock) {
      notifications.show({
        title: 'Hata',
        message: `Stokta yeterli malzeme yok. Mevcut: ${availableStock} ${item.unit}`,
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      return;
    }

    // Aynı malzeme daha önce eklenmişse güncelle
    if (existingMaterial) {
      const updated = materialUsages.map(m => 
        m.inventoryId === selectedMaterial 
          ? { ...m, usedQuantity: materialQuantity }
          : m
      );
      setMaterialUsages(updated);
    } else {
      const newUsage: MaterialUsage = {
        inventoryId: selectedMaterial,
        productName: item.product_name,
        usedQuantity: materialQuantity,
        originalQuantity: 0,
        availableQuantity: item.quantity,
        unit: item.unit,
        unitPrice: parseFloat(item.unit_price),
      };
      setMaterialUsages([...materialUsages, newUsage]);
    }

    setSelectedMaterial('');
    setMaterialQuantity(1);
    setShowMaterialModal(false);
    setEditingMaterial(null);
  };

  const handleEditMaterial = (material: MaterialUsage) => {
    setEditingMaterial(material);
    setSelectedMaterial(material.inventoryId);
    setMaterialQuantity(material.usedQuantity);
    setShowMaterialModal(true);
  };

  const handleRemoveMaterial = (inventoryId: string) => {
    setMaterialUsages(materialUsages.filter(m => m.inventoryId !== inventoryId));
  };

  const calculateTotalMaterialCost = () => {
    return materialUsages.reduce((sum, m) => sum + (m.usedQuantity * m.unitPrice), 0);
  };

  const handleSave = async (values: typeof form.values) => {
    if (!id) return;

    try {
      setSaving(true);
      setError(null);

      // Stok kontrolü
      for (const material of materialUsages) {
        const item = inventoryItems.find(i => i.id.toString() === material.inventoryId);
        if (!item) continue;

        const returnedStock = material.originalQuantity;
        const availableStock = item.quantity + returnedStock;
        
        if (material.usedQuantity > availableStock) {
          throw new Error(`Yetersiz stok: ${material.productName} (Mevcut: ${availableStock} ${material.unit})`);
        }
      }

      // Tedavi bilgilerini güncelle
      await api.put(`/treatments/${id}`, {
        description: values.description,
        doctor_id: values.doctorId ? parseInt(values.doctorId) : null,
        treatment_type_id: values.treatmentTypeId ? parseInt(values.treatmentTypeId) : null,
        price: values.price,
        notes: values.notes || null,
        status: values.status,
        tooth_number: values.toothNumber,
        tooth_count: values.toothCount,
        control_date: values.controlDate ? values.controlDate.toISOString() : null,
        treatment_date: values.treatmentDate.toISOString(),
      });
      // Malzeme kullanımlarını güncelle
      for (const material of materialUsages) {
        const item = inventoryItems.find(i => i.id.toString() === material.inventoryId);
        if (!item) continue;

        const stockDifference = material.originalQuantity - material.usedQuantity;
        const newStock = item.quantity + stockDifference;

        await api.put(`/inventory/${material.inventoryId}`, {
          quantity: newStock,
        });

        try {
          if (material.originalQuantity > 0) {
            await api.put(`/treatments/${id}/material-usage/${material.inventoryId}`, {
              quantity_used: material.usedQuantity,
              unit_price: material.unitPrice,
            });
          } else {
            await api.post('/treatments/material-usage', {
              treatment_id: parseInt(id),
              inventory_id: parseInt(material.inventoryId),
              quantity_used: material.usedQuantity,
              unit_price: material.unitPrice,
            });
          }
        } catch (e) {
          console.warn('Malzeme kullanım kaydı güncellenemedi:', e);
        }
      }

            // Silinen malzemelerin stoğunu geri ver
            const originalIds = materialUsages
            .filter(m => m.originalQuantity > 0)
            .map(m => m.inventoryId);
      try {
        const matRes = await api.get(`/treatments/${id}/material-usage`);
        const apiMaterials = matRes.data?.data || [];
        
        for (const apiMat of apiMaterials) {
          const stillExists = materialUsages.find(m => m.inventoryId === String(apiMat.inventory_id));
          if (!stillExists) {
            const item = inventoryItems.find(i => i.id === apiMat.inventory_id);
            if (item) {
              await api.put(`/inventory/${apiMat.inventory_id}`, {
                quantity: item.quantity + apiMat.quantity_used,
              });
            }
            
            try {
              await api.delete(`/treatments/${id}/material-usage/${apiMat.inventory_id}`);
            } catch (e) {
              console.warn('Malzeme kullanım kaydı silinemedi:', e);
            }
          }
        }
      } catch (e) {
        console.warn('Silinen malzemeler kontrol edilemedi:', e);
      }

      notifications.show({
        title: 'Başarılı',
        message: 'Tedavi ve malzeme kullanımı güncellendi',
        color: 'green',
        icon: <IconCheck size={16} />,
      });

      navigate('/treatments');
    } catch (err: any) {
      console.error('Güncelleme hatası:', err);
      setError(err?.response?.data?.message || err.message || 'Tedavi güncellenirken hata oluştu');
    } finally {
      setSaving(false);
    }
  };

  const availableInventoryItems = inventoryItems
    .map(item => {
      const existingUsage = materialUsages.find(m => m.inventoryId === item.id.toString());
      const returnedStock = existingUsage ? existingUsage.originalQuantity : 0;
      const availableStock = item.quantity + returnedStock;
      
      return {
        value: item.id.toString(),
        label: `${item.product_name} (Stok: ${availableStock} ${item.unit})`,
        disabled: availableStock <= 0,
      };
    });

  if (loading) {
    return (
      <Container>
        <Loader size="lg" mt="xl" />
        <div>Tedavi yükleniyor...</div>
      </Container>
    );
  }

  return (
    <>
      <Container size="lg">
        <Title order={2} mb="lg">Tedavi Düzenle</Title>

        {error && (
          <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mb="lg">
            {error}
          </Alert>
        )}

        <Paper p="md" withBorder mb="md">
          <form onSubmit={form.onSubmit(handleSave)}>
            <Stack gap="lg">
              <TextInput
                label="Hasta"
                value={form.values.patientName}
                readOnly
                leftSection={<IconUser size={16} />}
              />

              <Select
                label="Doktor"
                placeholder={loadingDoctors ? 'Yükleniyor...' : 'Doktor seçin'}
                data={doctors}
                leftSection={<IconStethoscope size={16} />}
                required
                {...form.getInputProps('doctorId')}
              />

              <Divider label="Tedavi Bilgileri" labelPosition="center" />

              <Paper p="md" withBorder bg="gray.0">
                <Stack gap="md">
                  <Group justify="space-between" align="flex-start">
                    <div style={{ flex: 1 }}>
                      <Text size="sm" fw={500} mb={5}>
                        Diş Numarası ve Tedavi Türü
                      </Text>
                      <Text size="xs" c="dimmed">
                        3D model üzerinden diş seçimi yaparak otomatik olarak tedavi türünü belirleyin
                      </Text>
                    </div>
                    <Button
                      variant="light"
                      leftSection={<Icon3dCubeSphere size={18} />}
                      onClick={() => setTeethSelectorOpen(true)}
                    >
                      3D Modelinden Seç
                    </Button>
                  </Group>

                  <Grid>
                    <Grid.Col span={{ base: 12, sm: 6 }}>
                      <TextInput
                        label="Diş Numarası"
                        placeholder="Örnek: 16 veya 3D'den seçin"
                        leftSection={<IconDental size={16} />}
                        {...form.getInputProps('toothNumber')}
                      />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 6 }}>
                      <Select
                        label="Tedavi Tipi"
                        placeholder={loadingTypes ? 'Yükleniyor...' : 'Tedavi tipi seçin veya 3D\'den seçin'}
                        data={treatmentTypes}
                        leftSection={<IconDental size={16} />}
                        required
                        disabled={loadingTypes}
                        searchable
                        nothingFoundMessage="Sonuç bulunamadı"
                        clearable
                        {...form.getInputProps('treatmentTypeId')}
                      />
                    </Grid.Col>
                  </Grid>
                </Stack>
              </Paper>

              <NumberInput
                label="Diş Sayısı"
                placeholder="1"
                min={1}
                {...form.getInputProps('toothCount')}
              />

              <DateTimePicker
                label="Tedavi Tarihi ve Saati"
                placeholder="Tarih ve saat seçin"
                valueFormat="DD.MM.YYYY HH:mm"
                required
                {...form.getInputProps('treatmentDate')}
              />

              <TextInput
                label="Tedavi Açıklaması"
                placeholder="Örnek: Çürük diş dolgusu"
                required
                {...form.getInputProps('description')}
              />

              <NumberInput
                label="Fiyat"
                placeholder="0"
                min={0}
                required
                {...form.getInputProps('price')}
              />

              <Textarea
                label="Notlar"
                placeholder="Tedavi ile ilgili notlar"
                minRows={4}
                {...form.getInputProps('notes')}
              />

              <Select
                label="Durum"
                placeholder="Durum seçin"
                data={[
                  { value: 'planned', label: 'Planlandı' },
                  { value: 'active', label: 'Devam Ediyor' },
                  { value: 'completed', label: 'Tamamlandı' },
                  { value: 'cancelled', label: 'İptal Edildi' },
                ]}
                {...form.getInputProps('status')}
              />
              <DateInput
                label="Son Kontrol Tarihi"
                placeholder="Son kontrol tarihini seçin"
                {...form.getInputProps('controlDate')}
              />
            </Stack>
          </form>
        </Paper>

        {/* Malzeme Kullanımı */}
        <Paper withBorder p="md" mb="md">
          <Group justify="space-between" mb="md">
            <Group gap="xs">
              <IconPackage size={20} />
              <Title order={4}>Kullanılan Malzemeler</Title>
            </Group>
            <Button
              leftSection={<IconPlus size={16} />}
              size="sm"
              onClick={() => {
                setEditingMaterial(null);
                setSelectedMaterial('');
                setMaterialQuantity(1);
                setShowMaterialModal(true);
              }}
              disabled={loadingInventory}
            >
              Malzeme Ekle
            </Button>
          </Group>

          {loadingMaterials ? (
            <Loader size="sm" />
          ) : materialUsages.length > 0 ? (
            <>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Malzeme</Table.Th>
                    <Table.Th>Miktar</Table.Th>
                    <Table.Th>Birim Fiyat</Table.Th>
                    <Table.Th>Toplam</Table.Th>
                    <Table.Th>Stok Durumu</Table.Th>
                    <Table.Th style={{ width: 100, textAlign: 'center' }}>İşlemler</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {materialUsages.map((m) => {
                    const item = inventoryItems.find(i => i.id.toString() === m.inventoryId);
                    const returnedStock = m.originalQuantity;
                    const currentAvailable = item ? item.quantity + returnedStock : 0;
                    
                    return (
                      <Table.Tr key={m.inventoryId}>
                        <Table.Td>{m.productName}</Table.Td>
                        <Table.Td>{m.usedQuantity} {m.unit}</Table.Td>
                        <Table.Td>₺{m.unitPrice.toFixed(2)}</Table.Td>
                        <Table.Td>₺{(m.usedQuantity * m.unitPrice).toFixed(2)}</Table.Td>
                        <Table.Td>
                          <Badge color={currentAvailable < m.usedQuantity ? 'red' : 'green'}>
                            {currentAvailable} {m.unit}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Group gap="xs" justify="center">
                            <ActionIcon
                              color="blue"
                              variant="subtle"
                              onClick={() => handleEditMaterial(m)}
                            >
                              <IconEdit size={16} />
                            </ActionIcon>
                            <ActionIcon
                              color="red"
                              variant="subtle"
                              onClick={() => handleRemoveMaterial(m.inventoryId)}
                            >
                              <IconTrash size={16} />
                            </ActionIcon>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
              <Divider my="md" />
              <Group justify="flex-end">
                <Text fw={500}>Toplam Malzeme Maliyeti:</Text>
                <Text fw={700} size="lg" c="blue">₺{calculateTotalMaterialCost().toFixed(2)}</Text>
              </Group>
            </>
          ) : (
            <Text c="dimmed" ta="center" py="xl">
              Henüz malzeme kullanılmamış
            </Text>
          )}
        </Paper>

        {/* Kaydet Butonları */}
        <Paper p="md" withBorder>
          <Group justify="flex-end">
            <Button variant="outline" onClick={() => navigate('/treatments')}>
              İptal
            </Button>
            <Button onClick={() => form.onSubmit(handleSave)()} disabled={saving}>
              {saving ? <Loader size="sm" /> : 'Kaydet'}
            </Button>
          </Group>
        </Paper>

        {/* Malzeme Ekleme/Düzenleme Modal */}
        <Modal
          opened={showMaterialModal}
          onClose={() => {
            setShowMaterialModal(false);
            setSelectedMaterial('');
            setMaterialQuantity(1);
            setEditingMaterial(null);
          }}
          title={editingMaterial ? 'Malzeme Düzenle' : 'Malzeme Ekle'}
          size="md"
        >
          <Stack gap="md">
            <Select
              label="Malzeme"
              placeholder="Malzeme seçin"
              data={availableInventoryItems}
              searchable
              value={selectedMaterial}
              onChange={(value) => setSelectedMaterial(value || '')}
              disabled={loadingInventory || !!editingMaterial}
            />
            
            <NumberInput
              label="Kullanılan Miktar"
              placeholder="Miktar girin"
              min={0.1}
              step={0.1}
              value={materialQuantity}
              onChange={(value) => setMaterialQuantity(typeof value === 'number' ? value : 1)}
            />

            {selectedMaterial && (
              <Paper p="sm" withBorder>
                <Text size="sm" c="dimmed" mb="xs">
                  Seçili Malzeme Bilgileri:
                </Text>
                {(() => {
                  const item = inventoryItems.find(i => i.id.toString() === selectedMaterial);
                  const existingUsage = materialUsages.find(m => m.inventoryId === selectedMaterial);
                  const returnedStock = existingUsage ? existingUsage.originalQuantity : 0;
                  const availableStock = item ? item.quantity + returnedStock : 0;
                  
                  return item ? (
                    <Stack gap="xs">
                      <Group justify="space-between">
                        <Text size="sm">Mevcut Stok:</Text>
                        <Badge color={availableStock > 10 ? 'green' : availableStock > 0 ? 'orange' : 'red'}>
                          {availableStock} {item.unit}
                        </Badge>
                      </Group>
                      <Group justify="space-between">
                        <Text size="sm">Birim Fiyat:</Text>
                        <Text size="sm" fw={500}>₺{parseFloat(item.unit_price).toFixed(2)}</Text>
                      </Group>
                      <Divider />
                      <Group justify="space-between">
                        <Text size="sm" fw={500}>Toplam Maliyet:</Text>
                        <Text size="sm" fw={700} c="blue">
                          ₺{(materialQuantity * parseFloat(item.unit_price)).toFixed(2)}
                        </Text>
                      </Group>
                    </Stack>
                  ) : null;
                })()}
              </Paper>
            )}

            <Group justify="flex-end" mt="md">
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowMaterialModal(false);
                  setEditingMaterial(null);
                }}
              >
                İptal
              </Button>
              <Button 
                onClick={handleAddMaterial} 
                disabled={!selectedMaterial || materialQuantity <= 0}
              >
                {editingMaterial ? 'Güncelle' : 'Ekle'}
              </Button>
            </Group>
          </Stack>
        </Modal>
      </Container>

      {/* 3D Diş Seçici Modal */}
      <TeethSelector3D
        opened={teethSelectorOpen}
        onClose={() => setTeethSelectorOpen(false)}
        onSelectTooth={handleToothSelect}
        selectedTooth={form.values.toothNumber}
        initialTreatmentKey={getInitialModelKey()}
      />
    </>
  );
};

export default EditTreatment;