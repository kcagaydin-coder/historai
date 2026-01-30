import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Paper,
  Grid,
  TextInput,
  NumberInput,
  Select,
  Textarea,
  Button,
  Group,
  Stack,
  Loader,
  Alert,
  Switch,
  Divider,
  Table,
  ActionIcon,
  Modal,
  Text,
  Badge,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useForm } from '@mantine/form';
import { 
  IconCheck, 
  IconAlertCircle, 
  IconUser, 
  IconStethoscope, 
  IconDental, 
  IconReceipt, 
  IconPlus, 
  IconTrash, 
  IconPackage,
  Icon3dCubeSphere 
} from '@tabler/icons-react';
import api from '../../services/api';
import {authService} from '../../services/authService';
import financeApiService from '../../services/financeService';
import TeethSelector3D from '../../teeth3d/containers/TeethSelector3D';
import { DateTimePicker } from '@mantine/dates';

interface PatientOption {
  value: string;
  label: string;
}

interface TreatmentTypeOption {
  value: string;
  label: string;
  description?: string;
  price?: number;
  model_key?: string;
}

interface PaymentMethodOption {
  value: string;
  label: string;
}

interface InventoryItem {
  id: number;
  product_name: string;
  quantity: number;
  unit: string;
  unit_price: string;
}

interface MaterialUsage {
  inventoryId: string;
  productName: string;
  usedQuantity: number;
  availableQuantity: number;
  unit: string;
  unitPrice: number;
}

const NewTreatment = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [treatmentTypes, setTreatmentTypes] = useState<TreatmentTypeOption[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [doctors, setDoctors] = useState<{ value: string; label: string; specialty?: string; phone?: string; email?: string }[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchPatient, setSearchPatient] = useState('');
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);
  
  // 3D Diş Seçici için state'ler
  const [teethSelectorOpen, setTeethSelectorOpen] = useState(false);
  
  // Malzeme yönetimi için state'ler
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [loadingInventory, setLoadingInventory] = useState(false);
  const [materialUsages, setMaterialUsages] = useState<MaterialUsage[]>([]);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<string>('');
  const [materialQuantity, setMaterialQuantity] = useState<number>(1);

  const form = useForm({
    initialValues: {
      patientId: '',
      doctorId: '',
      treatmentTypeId: '',
      description: '',
      price: 0,
      notes: '',
      toothNumber: '',
      toothCount: 1,
      createInvoice: true,
      paymentMethod: '',
      invoiceStatus: 'beklemede' as 'beklemede' | 'tamamlandı' | 'iptaEdildi',
      taxRate: 0,
      discount: 0,
      treatmentDate: new Date(),
    },
    validate: {
      patientId: (value: string) => value ? null : 'Hasta seçilmelidir',
      doctorId: (value: string) => value ? null : 'Doktor seçilmelidir',
      treatmentTypeId: (value: string) => value ? null : 'Tedavi tipi seçilmelidir',
      description: (value: string) => value ? null : 'Tedavi açıklaması gereklidir',
      price: (value: number) => value > 0 ? null : 'Geçerli bir tedavi fiyatı gereklidir',
      paymentMethod: (value: string, values: any) => 
        values.createInvoice && !value ? 'Ödeme yöntemi seçilmelidir' : null,
      treatmentDate: (value: Date | null) => value ? null : 'Tedavi tarihi seçilmelidir', // Yeni eklendi
    },
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingPatients(true);
        const res = await api.get('/patients');
        const data = (res.data?.data || []).map((p: any) => ({
          value: String(p.id),
          label: `${p.first_name || ''} ${p.last_name || ''}`.trim() || `#${p.id}`,
        }));
        if (mounted) setPatients(data);
      } catch (e) {
        console.warn('Hasta listesi alınamadı.', e);
      } finally {
        setLoadingPatients(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingTypes(true);
        const res = await api.get('/treatments/types');
        const data = (res.data?.data || []).map((t: any) => ({
          value: String(t.id),
          label: t.name,
          description: t.description,
          price: parseFloat(t.price || 0),
          model_key: t.model_key,
        }));
        if (mounted) setTreatmentTypes(data);
      } catch (e) {
        console.warn('Tedavi tipleri alınamadı.', e);
      } finally {
        setLoadingTypes(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await authService.getAllDoctors();
        const data = res.data.map((d: any) => ({
          value: d.id.toString(),
          label: `Dr. ${d.first_name} ${d.last_name}`,
          specialty: d.role,
          phone: d.phone_number,
          email: d.email
        }));
        setDoctors(data);
      } catch (error) {
        console.error('Doktor çekme hatası:', error);
      } finally {
        setLoadingDoctors(false);
      }
    };

    const fetchPaymentMethods = async () => {
      setLoadingPaymentMethods(true);
      try {
        const res = await financeApiService.getPaymentMethods();
        if (res.success && res.data) {
          const methods = res.data.map((m: any) => ({ value: m.value, label: m.name }));
          setPaymentMethods(methods);
        }
      } catch (err) {
        console.error('Ödeme yöntemleri çekme hatası:', err);
      } finally {
        setLoadingPaymentMethods(false);
      }
    };

    const fetchInventory = async () => {
      setLoadingInventory(true);
      try {
        const res = await api.get('/inventory');
        if (res.data?.data) {
          setInventoryItems(res.data.data);
        }
      } catch (err) {
        console.error('Envanter çekme hatası:', err);
      } finally {
        setLoadingInventory(false);
      }
    };
  
    fetchPaymentMethods();
    fetchDoctors();
    fetchInventory();
  }, []);

  const filteredPatients = useMemo(() => {
    if (!searchPatient) return patients;
    const q = searchPatient.toLowerCase();
    return patients.filter((p) => p.label.toLowerCase().includes(q));
  }, [patients, searchPatient]);

  const handleTreatmentTypeChange = (value: string | null) => {
    form.setFieldValue('treatmentTypeId', value || '');
    
    if (value) {
      const selectedType = treatmentTypes.find(t => t.value === value);
      if (selectedType) {
        if (selectedType.description) {
          form.setFieldValue('description', selectedType.description);
        }
        if (selectedType.price) {
          const totalPrice = selectedType.price * form.values.toothCount;
          form.setFieldValue('price', totalPrice);
        }
      }
    }
  };

  const handleToothCountChange = (value: number | string) => {
    const count = typeof value === "number" ? value : 1;
    form.setFieldValue("toothCount", count);
  
    // Seçili tedaviyi bul
    const selectedType = treatmentTypes.find(
      (t) => t.value === form.values.treatmentTypeId
    );
  
    if (!selectedType || !selectedType.price) return;
  
    // 🦷 ORTODONTİ TESPİTİ
    const isOrthodontics =
      (selectedType.model_key &&
        selectedType.model_key.toLowerCase().includes("bracer")) ||
      selectedType.label.toLowerCase().includes("ortodont");
  
    // ‼️ Ortodonti ise fiyat hesaplamasını DURDUR
    if (isOrthodontics) {
      console.log("Ortodonti seçili → toothCount fiyatı etkilemez.");
      return;
    }
  
    // 🧮 Normal tedaviler → fiyat * diş sayısı
    const totalPrice = selectedType.price * count;
    form.setFieldValue("price", totalPrice);
  };
  

// 3D modelinden gelen treatmentKey'i normalize et
const normalizeTreatmentKey = (key: string): string => {
  return key.toLowerCase().replace(/\s+/g, "");
};

const handleToothSelect = (
  teethArray: string[],
  treatmentKey: string,
  jawSelection: string
) => {
  console.log("🦷 NewTreatment - 3D Seçim:", {
    teethArray,
    treatmentKey,
    jawSelection,
  });

  const teethCount = teethArray.length;
  const toothNumbersString = teethArray.join(",");

  form.setFieldValue("toothNumber", toothNumbersString);
  form.setFieldValue("toothCount", teethCount);

  const normalizedKey = normalizeTreatmentKey(treatmentKey);
  console.log("🔍 Aranan key:", normalizedKey);

  const matchedTreatment = treatmentTypes.find((t) => {
    if (!t.model_key) return false;
    return normalizeTreatmentKey(t.model_key) === normalizedKey;
  });

  if (!matchedTreatment) {
    notifications.show({
      title: "Uyarı",
      message: `${teethCount} diş seçildi fakat "${treatmentKey}" için eşleşme bulunamadı.`,
      color: "yellow",
      icon: <IconAlertCircle size={16} />,
    });
    return;
  }

  console.log("✅ Eşleşen tedavi bulundu:", matchedTreatment.label);

  form.setFieldValue("treatmentTypeId", matchedTreatment.value);
  if (matchedTreatment.description) {
    form.setFieldValue("description", matchedTreatment.description);
  }

  // --- ORTODONTİ TESPİTİ --- //
    const isOrthodontics =
      normalizedKey.includes("bracer") ||
      matchedTreatment.label.toLowerCase().includes("ortodonti");

    const isUpperJaw = (teeth: string[]) =>
    teeth.every((t) => t.startsWith("1") || t.startsWith("2"));
  
    const isLowerJaw = (teeth: string[]) =>
    teeth.every((t) => t.startsWith("3") || t.startsWith("4"));
  
  // Fiyat NULL olursa 0 kabul et
    const basePrice = matchedTreatment.price ?? 0;

    let totalPrice = 0;

    // --- ORTODONTİ FİYAT MANTIĞI --- //
    if (isOrthodontics) {
      if (teethCount < 2) {
        notifications.show({
          title: "Uyarı",
          message: "Ortodonti tek dişe uygulanamaz.",
          color: "red",
        });
        return;
      }
    
      // Otomatik çene algıla
      const upper = isUpperJaw(teethArray);
      const lower = isLowerJaw(teethArray);
    
      if (upper || lower) {
        totalPrice = basePrice / 2;
      } else {
        totalPrice = basePrice;
      }
    } else {
      // 🔹 NORMAL TEDAVİLER
      totalPrice = basePrice * teethCount; 
    }
  // --- Fiyatı forma yaz --- //
  form.setFieldValue("price", totalPrice);

  // --- BİLDİRİM MESAJI --- //
  const teethDisplay =
    jawSelection === "upper"
      ? `Üst Çene (${teethCount} diş)`
      : jawSelection === "lower"
      ? `Alt Çene (${teethCount} diş)`
      : jawSelection === "all"
      ? `Tam Çene (${teethCount} diş)`
      : teethCount === 1
      ? `Diş #${teethArray[0]}`
      : `${teethCount} diş`;

  notifications.show({
    title: "Diş Seçimi Başarılı",
    message: `${teethDisplay} + ${matchedTreatment.label}. Toplam: ₺${totalPrice.toLocaleString(
      "tr-TR"
    )}`,
    color: "blue",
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

    if (materialQuantity > item.quantity) {
      notifications.show({
        title: 'Hata',
        message: `Stokta yeterli malzeme yok. Mevcut: ${item.quantity} ${item.unit}`,
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      return;
    }

    const existingIndex = materialUsages.findIndex(m => m.inventoryId === selectedMaterial);
    if (existingIndex !== -1) {
      const updated = [...materialUsages];
      updated[existingIndex].usedQuantity += materialQuantity;
      
      if (updated[existingIndex].usedQuantity > item.quantity) {
        notifications.show({
          title: 'Hata',
          message: `Toplam kullanım stok miktarını aşıyor`,
          color: 'red',
        });
        return;
      }
      
      setMaterialUsages(updated);
    } else {
      const newUsage: MaterialUsage = {
        inventoryId: selectedMaterial,
        productName: item.product_name,
        usedQuantity: materialQuantity,
        availableQuantity: item.quantity,
        unit: item.unit,
        unitPrice: parseFloat(item.unit_price),
      };
      setMaterialUsages([...materialUsages, newUsage]);
    }

    setSelectedMaterial('');
    setMaterialQuantity(1);
    setShowMaterialModal(false);
  };

  const handleRemoveMaterial = (inventoryId: string) => {
    setMaterialUsages(materialUsages.filter(m => m.inventoryId !== inventoryId));
  };

  const calculateTotalMaterialCost = () => {
    return materialUsages.reduce((sum, m) => sum + (m.usedQuantity * m.unitPrice), 0);
  };

  const calculateNetAmount = () => {
    const { price, taxRate, discount } = form.values;
    let netAmount = price;
    
    if (taxRate > 0) {
      netAmount += (price * taxRate / 100);
    }
    
    if (discount > 0) {
      netAmount -= (price * discount / 100);
    }
    
    return netAmount;
  };

  const handleSubmit = async (values: typeof form.values) => {
    setLoading(true);
    setError(null);

    try {
      for (const material of materialUsages) {
        const item = inventoryItems.find(i => i.id.toString() === material.inventoryId);
        if (!item || item.quantity < material.usedQuantity) {
          throw new Error(`Yetersiz stok: ${material.productName}`);
        }
      }

      const treatmentRes = await api.post('/treatments', {
        patient_id: parseInt(values.patientId),
        doctor_id: parseInt(values.doctorId),
        treatment_type_id: parseInt(values.treatmentTypeId),
        description: values.description,
        price: values.price,
        notes: values.notes || null,
        tooth_number: values.toothNumber,
        tooth_count: values.toothCount,
        status: 'planned',
        treatment_date: values.treatmentDate.toISOString(),
      });

      const createdTreatment = treatmentRes.data?.data;
      const treatmentId = createdTreatment?.id;

      for (const material of materialUsages) {
        const item = inventoryItems.find(i => i.id.toString() === material.inventoryId);
        if (item) {
          await api.put(`/inventory/${material.inventoryId}`, {
            quantity: item.quantity - material.usedQuantity,
          });
        }

        try {
          await api.post('/treatments/material-usage', {
            treatment_id: treatmentId,
            inventory_id: parseInt(material.inventoryId),
            quantity_used: material.usedQuantity,
            unit_price: material.unitPrice,
          });
        } catch (e) {
          console.warn('Malzeme kullanım kaydı oluşturulamadı:', e);
        }
      }

      if (values.createInvoice && treatmentId) {
        const selectedPatient = patients.find(p => p.value === values.patientId);
        const selectedType = treatmentTypes.find(t => t.value === values.treatmentTypeId);
        
        const netAmount = calculateNetAmount();
        const materialCost = calculateTotalMaterialCost();

        await financeApiService.createTransaction({
          type: 'gelir',
          amount: values.price,
          net_amount: netAmount,
          description: `Tedavi: ${values.description} - Hasta: ${selectedPatient?.label || 'Bilinmeyen'}`,
          category: 'tedavi',
          payment_method: values.paymentMethod,
          status: values.invoiceStatus,
          date: new Date().toISOString(),
          related_id: values.patientId,
          tax_rate: values.taxRate,
          discount: values.discount,
          treatment_id: treatmentId.toString(),
          notes: `Otomatik fatura - Tedavi ID: ${treatmentId}\nTedavi Tipi: ${selectedType?.label || 'Bilinmeyen'}\nHasta: ${selectedPatient?.label || 'Bilinmeyen'}\nMalzeme Maliyeti: ₺${materialCost.toFixed(2)}${values.notes ? `\n${values.notes}` : ''}`,
        });

        try {
          const invoiceStatus = values.invoiceStatus === 'tamamlandı' ? 'paid' : 
                               values.invoiceStatus === 'iptaEdildi' ? 'cancelled' : 'pending';
          
          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + 30);
          
          const invoiceData: any = {
            patient_id: parseInt(values.patientId),
            invoice_date: new Date().toISOString().split('T')[0],
            due_date: dueDate.toISOString().split('T')[0],
            total_amount: netAmount,
            discount: values.discount,
            tax: values.taxRate,
            notes: `Tedavi: ${values.description}\nTedavi Tipi: ${selectedType?.label || 'Bilinmeyen'}\nMalzeme Maliyeti: ₺${materialCost.toFixed(2)}${values.notes ? `\n${values.notes}` : ''}`,
            status: invoiceStatus as 'pending' | 'paid' | 'cancelled' | 'partially_paid',
            paid_amount: invoiceStatus === 'paid' ? netAmount : 0,
            payment_method: values.paymentMethod,
            treatments: [{
              id_type: parseInt(values.treatmentTypeId),
              price: values.price,
              quantity: values.toothCount
            }]
          };
          
          await financeApiService.createInvoice(invoiceData);
        } catch (invoiceErr) {
          console.warn('Fatura oluşturulamadı:', invoiceErr);
        }

        notifications.show({
          title: 'Başarılı',
          message: 'Tedavi, finans kaydı ve fatura başarıyla oluşturuldu. Malzemeler stoktan düşüldü.',
          color: 'green',
          icon: <IconCheck size={16} />,
        });
      } else {
        notifications.show({
          title: 'Başarılı',
          message: `Tedavi başarıyla oluşturuldu. ${materialUsages.length > 0 ? 'Malzemeler stoktan düşüldü.' : ''}`,
          color: 'green',
          icon: <IconCheck size={16} />,
        });
      }

      navigate('/treatments');
    } catch (err: any) {
      console.error('Hata:', err);
      setError(err?.response?.data?.message || err.message || 'Tedavi oluşturulurken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const invoiceStatuses = [
    { value: 'tamamlandı', label: 'Ödendi' },
    { value: 'beklemede', label: 'Ödenmedi' },
  ];

  const availableInventoryItems = inventoryItems
    .filter(item => item.quantity > 0)
    .map(item => ({
      value: item.id.toString(),
      label: `${item.product_name} (Stok: ${item.quantity} ${item.unit})`,
    }));

  return (
    <>
      <Container size="lg">
        <Title order={2} mb="lg">Yeni Tedavi</Title>

        {error && (
          <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mb="lg">
            {error}
          </Alert>
        )}

        <Paper p="md" withBorder>
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="lg">
              <Grid gutter="md">
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <Select
                    label="Hasta"
                    placeholder={loadingPatients ? 'Hastalar yükleniyor...' : 'Hasta seçin veya arayın'}
                    data={filteredPatients}
                    searchable
                    searchValue={searchPatient}
                    onSearchChange={setSearchPatient}
                    leftSection={<IconUser size={16} />}
                    required
                    {...form.getInputProps('patientId')}
                    disabled={loadingPatients}
                  />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <Select
                    label="Doktor Seçin"
                    placeholder={loadingDoctors ? 'Yükleniyor...' : 'Doktor seçin'}
                    data={doctors}
                    withAsterisk
                    leftSection={<IconStethoscope size={16} />}
                    {...form.getInputProps('doctorId')}
                    disabled={loadingDoctors}
                  />
                </Grid.Col>

                <Grid.Col span={12}>
                  <Divider label="Tedavi Bilgileri" labelPosition="center" />
                </Grid.Col>

                <Grid.Col span={12}>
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
                            value={form.values.treatmentTypeId}
                            onChange={handleTreatmentTypeChange}
                            error={form.errors.treatmentTypeId}
                            disabled={loadingTypes}
                            searchable
                            nothingFoundMessage="Sonuç bulunamadı"
                            clearable
                          />
                        </Grid.Col>
                      </Grid>
                    </Stack>
                  </Paper>
                </Grid.Col>

                <Grid.Col span={12}>
                  <TextInput
                    label="Tedavi Açıklaması"
                    placeholder="Tedavi tipi seçildiğinde otomatik doldurulur"
                    required
                    {...form.getInputProps('description')}
                  />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <NumberInput
                    label="Diş Sayısı"
                    placeholder="1"
                    min={1}
                    value={form.values.toothCount}
                    onChange={handleToothCountChange}
                    error={form.errors.toothCount}
                  />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <DateTimePicker
                    label="Tedavi Tarihi ve Saati"
                    placeholder="Tarih ve saat seçin"
                    valueFormat="DD.MM.YYYY HH:mm"
                    required
                    minDate={new Date()}
                    {...form.getInputProps('treatmentDate')}
                  />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <NumberInput
                    label="Brüt Fiyat"
                    placeholder="Tedavi tipi seçildiğinde otomatik doldurulur"
                    min={0}
                    required
                    {...form.getInputProps('price')}
                  />
                </Grid.Col>

                <Grid.Col span={12}>
                  <Textarea
                    label="Notlar"
                    placeholder="Tedavi ile ilgili notlar"
                    minRows={3}
                    {...form.getInputProps('notes')}
                  />
                </Grid.Col>
              </Grid>

              <Divider label={<Group gap="xs"><IconPackage size={16} /> Kullanılan Malzemeler</Group>} labelPosition="center" />

              <Paper withBorder p="md">
                <Group justify="space-between" mb="md">
                  <Text fw={500}>Malzeme Listesi</Text>
                  <Button
                    leftSection={<IconPlus size={16} />}
                    size="sm"
                    onClick={() => setShowMaterialModal(true)}
                    disabled={loadingInventory}
                  >
                    Malzeme Ekle
                  </Button>
                </Group>

                {materialUsages.length > 0 ? (
                  <>
                    <Table striped highlightOnHover>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Malzeme</Table.Th>
                          <Table.Th>Miktar</Table.Th>
                          <Table.Th>Birim Fiyat</Table.Th>
                          <Table.Th>Toplam</Table.Th>
                          <Table.Th>Stok</Table.Th>
                          <Table.Th style={{ width: 80 }}></Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {materialUsages.map((material) => (
                          <Table.Tr key={material.inventoryId}>
                            <Table.Td>{material.productName}</Table.Td>
                            <Table.Td>{material.usedQuantity} {material.unit}</Table.Td>
                            <Table.Td>₺{material.unitPrice.toFixed(2)}</Table.Td>
                            <Table.Td>₺{(material.usedQuantity * material.unitPrice).toFixed(2)}</Table.Td>
                            <Table.Td>
                              <Badge color={material.availableQuantity < material.usedQuantity ? 'red' : 'green'}>
                                {material.availableQuantity} {material.unit}
                              </Badge>
                            </Table.Td>
                            <Table.Td>
                              <ActionIcon
                                color="red"
                                variant="subtle"
                                onClick={() => handleRemoveMaterial(material.inventoryId)}
                              >
                                <IconTrash size={16} />
                              </ActionIcon>
                            </Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                    <Group justify="flex-end" mt="md">
                      <Text fw={500}>Toplam Malzeme Maliyeti:</Text>
                      <Text fw={700} size="lg" c="blue">₺{calculateTotalMaterialCost().toFixed(2)}</Text>
                    </Group>
                  </>
                ) : (
                  <Text c="dimmed" ta="center" py="xl">
                    Henüz malzeme eklenmedi
                  </Text>
                )}
              </Paper>

              <Divider label={<Group gap="xs"><IconReceipt size={16} /> Fatura Bilgileri</Group>} labelPosition="center" />

              <Switch
                label="Tedavi için otomatik fatura oluştur"
                description="Bu seçenek aktifse, tedavi kaydı ile birlikte finans sistemine otomatik olarak gelir kaydı eklenecektir"
                checked={form.values.createInvoice}
                onChange={(event) => form.setFieldValue('createInvoice', event.currentTarget.checked)}
              />

              {form.values.createInvoice && (
                <Grid gutter="md">
                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <Select
                      label="Ödeme Yöntemi"
                      placeholder="Ödeme yöntemi seçin"
                      data={paymentMethods}
                      required
                      {...form.getInputProps('paymentMethod')}
                      disabled={loadingPaymentMethods}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <Select
                      label="Ödeme Durumu"
                      placeholder="Ödeme durumu seçin"
                      data={invoiceStatuses}
                      required
                      {...form.getInputProps('invoiceStatus')}
                      onChange={(value) => form.setFieldValue('invoiceStatus', value as 'beklemede' | 'tamamlandı' | 'iptaEdildi')}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <NumberInput
                      label="KDV Oranı (%)"
                      placeholder="0"
                      min={0}
                      max={100}
                      {...form.getInputProps('taxRate')}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <NumberInput
                      label="İndirim Oranı (%)"
                      placeholder="0"
                      min={0}
                      max={100}
                      {...form.getInputProps('discount')}
                    />
                  </Grid.Col>

                  {(form.values.taxRate > 0 || form.values.discount > 0) && (
                    <Grid.Col span={12}>
                      <Paper p="md" withBorder bg="blue.0">
                        <Stack gap="xs">
                          <Group justify="space-between">
                            <span>Brüt Tutar:</span>
                            <span>₺{form.values.price.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                          </Group>
                          {form.values.taxRate > 0 && (
                            <Group justify="space-between">
                              <span>KDV (%{form.values.taxRate}):</span>
                              <span style={{ color: 'green' }}>+₺{(form.values.price * form.values.taxRate / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                            </Group>
                          )}
                          {form.values.discount > 0 && (
                            <Group justify="space-between">
                              <span>İndirim (%{form.values.discount}):</span>
                              <span style={{ color: 'red' }}>-₺{(form.values.price * form.values.discount / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                            </Group>
                          )}
                          <Divider />
                          <Group justify="space-between">
                            <strong>Net Tutar:</strong>
                            <strong>₺{calculateNetAmount().toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</strong>
                          </Group>
                        </Stack>
                      </Paper>
                    </Grid.Col>
                  )}
                </Grid>
              )}

              <Group justify="flex-end">
                <Button variant="outline" onClick={() => navigate('/treatments')}>
                  İptal
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? <Loader size="sm" /> : 'Kaydet'}
                </Button>
              </Group>
            </Stack>
          </form>
        </Paper>

        {/* Malzeme Ekleme Modal */}
        <Modal
          opened={showMaterialModal}
          onClose={() => {
            setShowMaterialModal(false);
            setSelectedMaterial('');
            setMaterialQuantity(1);
          }}
          title="Malzeme Ekle"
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
              disabled={loadingInventory}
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
                <Text size="sm" c="dimmed">
                  Seçili Malzeme Bilgileri:
                </Text>
                {(() => {
                  const item = inventoryItems.find(i => i.id.toString() === selectedMaterial);
                  return item ? (
                    <Stack gap="xs" mt="xs">
                      <Group justify="space-between">
                        <Text size="sm">Mevcut Stok:</Text>
                        <Badge color={item.quantity > 10 ? 'green' : 'orange'}>
                          {item.quantity} {item.unit}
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
              <Button variant="outline" onClick={() => setShowMaterialModal(false)}>
                İptal
              </Button>
              <Button onClick={handleAddMaterial} disabled={!selectedMaterial || materialQuantity <= 0}>
                Ekle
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

export default NewTreatment;