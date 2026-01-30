import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  TextInput,
  NumberInput,
  Button,
  Group,
  Paper,
  Select,
  Textarea,
  SimpleGrid,
  Divider,
  Stack,
  Loader,
  Alert,
  Text,
  Combobox,
  InputBase,
  useCombobox,
  Checkbox,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconAlertCircle } from '@tabler/icons-react';
import api from '../../services/api';
import financeApi from '../../services/financeService';

const locations = [
  { value: 'Depo A', label: 'Depo A' },
  { value: 'Depo B', label: 'Depo B' },
  { value: 'Depo C', label: 'Depo C' },
  { value: 'İşlem Odası 1', label: 'İşlem Odası 1' },
  { value: 'İşlem Odası 2', label: 'İşlem Odası 2' },
  { value: 'İşlem Odası 3', label: 'İşlem Odası 3' },
];

interface Option {
  id: number;
  name: string;
}

interface InventoryItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: string;
  category: string;
  supplier: string;
  unit: string;
  min_stock_level: number;
  notes?: string;
  description?: string;
  reorder_quantity?: number;
  location?: string;
  location_number?: string;
  expiry_date?: string;
  stock_code?: string;
}

const EditInventory: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<{ value: string; label: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ value: string; label: string }[]>([]);
  const [units, setUnits] = useState<{ value: string; label: string }[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<{ value: string; label: string }[]>([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  
  const [originalItem, setOriginalItem] = useState<InventoryItem | null>(null);
  const [createFinanceRecord, setCreateFinanceRecord] = useState(false);

  const combobox = useCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
  });

  const form = useForm({
    initialValues: {
      name: '',
      category: '',
      supplier: '',
      unitPrice: 0,
      quantity: 1,
      minStockLevel: 1,
      expiryDate: null as Date | null,
      description: '',
      notes: '',
      reorder_quantity: 0,
      unit: '',
      location: '',
      location_number: '',
      stock_code: '',
      payment_method: '',
    },
    validate: {
      name: (v: string) => (v.trim().length < 2 ? 'Ürün adı en az 2 karakter olmalıdır' : null),
      category: (v: string) => (!v ? 'Kategori seçmelisiniz' : null),
      supplier: (v: string) => (!v ? 'Tedarikçi seçmelisiniz veya girin' : null),
      unitPrice: (v: number) => (v <= 0 ? 'Birim fiyat 0\'dan büyük olmalıdır' : null),
      quantity: (v: number) => (v < 0 ? 'Miktar 0 veya daha büyük olmalıdır' : null),
      minStockLevel: (v: number) => (v <= 0 ? 'Minimum stok seviyesi 0\'dan büyük olmalıdır' : null),
      expiryDate: (v: Date | null) => (!v ? 'Son kullanma tarihi seçmelisiniz' : null),
      unit: (v: string) => (!v ? 'Birim seçmelisiniz' : null),
      payment_method: (v: string) => {
        if (createFinanceRecord && !v) {
          return 'Finans kaydı oluşturmak için ödeme yöntemi seçmelisiniz';
        }
        return null;
      },
    },
  });

  useEffect(() => {
    if (!id) return;
    let mounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        const [catRes, supRes, unitRes, itemRes, paymentRes] = await Promise.all([
          api.get('/inventory/categories'),
          api.get('/inventory/suppliers'),
          api.get('/inventory/units'),
          api.get(`/inventory/${id}`),
          financeApi.getPaymentMethods(),
        ]);

        if (!mounted) return;

        const cats: { value: string; label: string }[] = catRes.data.data.map((c: Option) => ({
          value: String(c.id),
          label: c.name,
        }));
        const sups: { value: string; label: string }[] = supRes.data.data.map((s: Option) => ({
          value: String(s.id),
          label: s.name,
        }));
        const uns: { value: string; label: string }[] = unitRes.data.data.map((u: Option) => ({
          value: String(u.id),
          label: u.name,
        }));

        setCategories(cats);
        setSuppliers(sups);
        setUnits(uns);

        if (paymentRes.success && paymentRes.data) {
          setPaymentMethods(paymentRes.data.map((m: any) => ({ value: m.value, label: m.name })));
        }

        const item: InventoryItem = itemRes.data.data;
        setOriginalItem(item);
        
        const categoryValue = cats.find((c) => c.label === item.category)?.value || '';
        const supplierFromList = sups.find((s) => s.label === item.supplier);
        const supplierValue = supplierFromList?.value || item.supplier;
        const unitValue = uns.find((u) => u.label === item.unit)?.value || '';

        setSupplierSearch(item.supplier || '');

        form.setValues({
          name: item.product_name || '',
          category: categoryValue,
          supplier: supplierValue,
          unitPrice: item.unit_price ? parseFloat(item.unit_price) : 0,
          quantity: item.quantity || 1,
          minStockLevel: item.min_stock_level || 1,
          expiryDate: item.expiry_date ? new Date(item.expiry_date) : null,
          description: item.description || '',
          notes: item.notes || '',
          reorder_quantity: item.reorder_quantity || 0,
          unit: unitValue,
          location: item.location || '',
          location_number: item.location_number || '',
          stock_code: item.stock_code || '',
          payment_method: '',
        });
      } catch (err: any) {
        console.error('Veri yükleme hatası:', err);
        if (mounted) setError(err?.response?.data?.message || 'Veri yüklenirken hata oluştu');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, [id]);

  // Maliyet farkını hesapla
  const calculateCostDifference = (): { difference: number; isIncrease: boolean; oldCost: number; newCost: number } => {
    if (!originalItem) return { difference: 0, isIncrease: false, oldCost: 0, newCost: 0 };
    
    const oldCost = parseFloat(originalItem.unit_price) * originalItem.quantity;
    const newCost = form.values.unitPrice * form.values.quantity;
    const difference = newCost - oldCost;
    
    return {
      difference: Math.abs(difference),
      isIncrease: difference > 0,
      oldCost,
      newCost,
    };
  };

  // Stok veya fiyat değişti mi kontrol et
  const hasStockOrPriceChanged = () => {
    if (!originalItem) return false;
    return (
      form.values.quantity !== originalItem.quantity ||
      form.values.unitPrice !== parseFloat(originalItem.unit_price)
    );
  };

  const createFinanceTransaction = async (supplierName: string) => {
    try {
      const costInfo = calculateCostDifference();
      
      if (costInfo.difference === 0) {
        console.log('Maliyet değişikliği yok, finans kaydı oluşturulmadı');
        return;
      }

      const today = new Date();
      const dateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}T00:00:00+03:00`;
      
      const transactionType: 'gider' | 'gelir' = costInfo.isIncrease ? 'gider' : 'gelir';
      const description = costInfo.isIncrease 
        ? `${form.values.name} - Stok Artışı (Düzenleme)`
        : `${form.values.name} - Stok Azalışı (Düzenleme)`;
      
      const financePayload = {
        type: transactionType,
        amount: costInfo.difference,
        net_amount: costInfo.difference,
        date: dateString,
        description,
        category: 'stok',
        payment_method: form.values.payment_method,
        status: 'tamamlandı' as const,
        related_id: null,
        notes: `Tedarikçi: ${supplierName}\nEski Miktar: ${originalItem?.quantity} ${originalItem?.unit}\nYeni Miktar: ${form.values.quantity} ${units.find(u => u.value === form.values.unit)?.label}\nEski Birim Fiyat: ₺${originalItem?.unit_price}\nYeni Birim Fiyat: ₺${form.values.unitPrice}\nEski Toplam: ₺${costInfo.oldCost.toFixed(2)}\nYeni Toplam: ₺${costInfo.newCost.toFixed(2)}\n${form.values.stock_code ? `Stok Kodu: ${form.values.stock_code}` : ''}`,
        tax_rate: 0,
        discount: 0,
        treatment_ids: null,
      };

      const financeResponse = await financeApi.createTransaction(financePayload);
      
      if (financeResponse.success) {
        console.log('Finans kaydı başarıyla oluşturuldu');
        return true;
      }
      return false;
    } catch (financeError) {
      console.error('Finans kaydı oluşturulamadı:', financeError);
      notifications.show({
        title: 'Uyarı',
        message: 'Ürün güncellendi ancak finans kaydı oluşturulamadı. Lütfen manuel olarak ekleyin.',
        color: 'yellow',
        autoClose: 5000,
      });
      return false;
    }
  };

  const handleSubmit = async (values: typeof form.values) => {
    if (!id) return;
    
    // Eğer finans kaydı oluşturulacaksa ve ödeme yöntemi seçilmemişse
    if (createFinanceRecord && hasStockOrPriceChanged() && !values.payment_method) {
      form.setFieldError('payment_method', 'Finans kaydı oluşturmak için ödeme yöntemi seçmelisiniz');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const supplierData = suppliers.find(s => s.value === values.supplier);
      const supplierName = supplierData ? supplierData.label : values.supplier;

      const payload = {
        product_name: values.name,
        quantity: Number(values.quantity),
        unit_price: Number(values.unitPrice),
        category: categories.find((c) => c.value === values.category)?.label,
        supplier: supplierName,
        unit: units.find((u) => u.value === values.unit)?.label,
        min_stock_level: values.minStockLevel,
        notes: values.notes,
        expiry_date: values.expiryDate
          ? new Date(values.expiryDate).toISOString().split('T')[0]
          : null,
        description: values.description,
        stock_code: values.stock_code,
        reorder_quantity: values.reorder_quantity,
        location: values.location,
        location_number: values.location_number,
      };

      const response = await api.put(`/inventory/${id}`, payload);

      // Finans kaydı oluşturma seçeneği işaretliyse ve değişiklik varsa
      if (createFinanceRecord && hasStockOrPriceChanged()) {
        await createFinanceTransaction(supplierName);
        notifications.show({
          title: 'Başarılı',
          message: 'Ürün ve finans kaydı başarıyla güncellendi',
          color: 'green',
          icon: <IconCheck size={16} />,
        });
      } else {
        notifications.show({
          title: 'Başarılı',
          message: response.data.message || 'Ürün başarıyla güncellendi',
          color: 'green',
          icon: <IconCheck size={16} />,
        });
      }

      navigate('/inventory');
    } catch (error: any) {
      if (error.response?.data?.errors) {
        const apiErrors = error.response.data.errors;
        const fieldMap: Record<string, string> = {
          product_name: 'name',
          unit_price: 'unitPrice',
          quantity: 'quantity',
          category: 'category',
          unit: 'unit',
        };
        apiErrors.forEach((err: any) => {
          const field = fieldMap[err.path] || err.path;
          form.setFieldError(field, err.msg);
        });

        notifications.show({
          title: 'Hata',
          message: 'Lütfen formdaki hataları düzeltin',
          color: 'red',
          icon: <IconX size={16} />,
        });
      } else {
        setError(error.response?.data?.message || 'Ürün güncellenirken bir hata oluştu');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => navigate('/inventory');

  const getFullLocation = () => {
    const { location, location_number } = form.values;
    if (!location || !location_number) return '';
    return `${location}-${location_number}`;
  };

  const filteredSuppliers = suppliers.filter((item) =>
    item.label.toLowerCase().includes(supplierSearch.toLowerCase().trim())
  );

  const supplierOptions = filteredSuppliers.map((item) => (
    <Combobox.Option value={item.value} key={item.value}>
      {item.label}
    </Combobox.Option>
  ));

  const handleSupplierSelect = (value: string) => {
    const selected = suppliers.find(s => s.value === value);
    if (selected) {
      setSupplierSearch(selected.label);
      form.setFieldValue('supplier', value);
    }
    combobox.closeDropdown();
  };

  const handleSupplierBlur = () => {
    combobox.closeDropdown();
    if (supplierSearch && !suppliers.find(s => s.label.toLowerCase() === supplierSearch.toLowerCase())) {
      form.setFieldValue('supplier', supplierSearch);
    }
  };

  if (loading) {
    return (
      <Container>
        <Loader size="lg" mt="xl" />
        <div>Envanter öğesi yükleniyor...</div>
      </Container>
    );
  }

  const costInfo = calculateCostDifference();
  const hasChanges = hasStockOrPriceChanged();

  return (
    <Container size="md" px="xs">
      <Paper withBorder p="md" radius="md">
        <Title order={2} mb="md">
          Envanter Öğesi Düzenle
        </Title>

        {error && (
          <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mb="lg">
            {error}
          </Alert>
        )}

        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="md">
            {/* Temel Bilgiler */}
            <Paper withBorder p="md" radius="sm">
              <Title order={4} mb="md">
                Temel Bilgiler
              </Title>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput 
                  label="Ürün Adı" 
                  placeholder="Ürün adını girin" 
                  required 
                  {...form.getInputProps('name')} 
                />
                <TextInput 
                  label="SKU/Stok Kodu" 
                  placeholder="Stok kodu girin" 
                  {...form.getInputProps('stock_code')} 
                />
                <Select 
                  label="Kategori" 
                  placeholder="Kategori seçin" 
                  data={categories} 
                  required 
                  searchable 
                  {...form.getInputProps('category')} 
                />
                
                <Combobox
                  store={combobox}
                  onOptionSubmit={handleSupplierSelect}
                >
                  <Combobox.Target>
                    <InputBase
                      label="Tedarikçi"
                      placeholder="Tedarikçi seçin veya yazın"
                      value={supplierSearch}
                      onChange={(event) => {
                        combobox.openDropdown();
                        combobox.updateSelectedOptionIndex();
                        setSupplierSearch(event.currentTarget.value);
                      }}
                      onClick={() => combobox.openDropdown()}
                      onFocus={() => combobox.openDropdown()}
                      onBlur={handleSupplierBlur}
                      rightSection={<Combobox.Chevron />}
                      rightSectionPointerEvents="none"
                      required
                      error={form.errors.supplier}
                    />
                  </Combobox.Target>

                  <Combobox.Dropdown>
                    <Combobox.Options>
                      {supplierOptions.length > 0 ? (
                        supplierOptions
                      ) : (
                        <Combobox.Empty>
                          Yeni tedarikçi: "{supplierSearch}" eklenecek
                        </Combobox.Empty>
                      )}
                    </Combobox.Options>
                  </Combobox.Dropdown>
                </Combobox>

                <NumberInput 
                  label="Birim Fiyat (₺)" 
                  placeholder="Birim fiyat girin" 
                  min={0} 
                  required 
                  {...form.getInputProps('unitPrice')} 
                />
                <Select 
                  label="Birim" 
                  placeholder="Birim seçin" 
                  data={units} 
                  required 
                  {...form.getInputProps('unit')} 
                />
              </SimpleGrid>
              <Textarea 
                label="Açıklama" 
                placeholder="Ürün açıklaması girin" 
                mt="md" 
                {...form.getInputProps('description')} 
              />
            </Paper>

            {/* Stok Bilgileri */}
            <Paper withBorder p="md" radius="sm">
              <Title order={4} mb="md">
                Stok Bilgileri
              </Title>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <NumberInput 
                  label="Sipariş Miktar" 
                  placeholder="Stok miktarını girin" 
                  min={0} 
                  required 
                  {...form.getInputProps('quantity')} 
                />
                <NumberInput 
                  label="Minimum Stok Seviyesi" 
                  placeholder="Minimum stok seviyesini girin" 
                  description="Bu seviyenin altına düştüğünde uyarı verilir" 
                  min={1} 
                  required 
                  {...form.getInputProps('minStockLevel')} 
                />
                <DateInput 
                  label="Son Kullanma Tarihi" 
                  placeholder="Son kullanma tarihini seçin" 
                  required 
                  clearable 
                  minDate={new Date()} 
                  {...form.getInputProps('expiryDate')} 
                />
                <NumberInput 
                  label="Yeniden Sipariş Miktarı" 
                  placeholder="Yeniden sipariş miktarını girin" 
                  description="Sipariş verilirken önerilen miktar" 
                  min={0} 
                  {...form.getInputProps('reorder_quantity')} 
                />
              </SimpleGrid>
              <Textarea 
                label="Notlar" 
                placeholder="Ürünle ilgili notlar" 
                mt="md" 
                {...form.getInputProps('notes')} 
              />
            </Paper>

            {/* Finans Entegrasyonu */}
            {hasChanges && (
              <Paper withBorder p="md" radius="sm" bg="orange.0">
                <Title order={4} mb="md">Finans Entegrasyonu</Title>
                
                <Alert icon={<IconAlertCircle size={16} />} color="blue" mb="md">
                  <Text size="sm" fw={500} mb="xs">Maliyet Değişikliği Tespit Edildi</Text>
                  <Group gap="xs">
                    <Text size="sm">Eski Toplam:</Text>
                    <Text size="sm" fw={700}>₺{costInfo.oldCost.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                  </Group>
                  <Group gap="xs">
                    <Text size="sm">Yeni Toplam:</Text>
                    <Text size="sm" fw={700}>₺{costInfo.newCost.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                  </Group>
                  <Group gap="xs" mt="xs">
                    <Text size="sm">Fark:</Text>
                    <Text 
                      size="sm" 
                      fw={700} 
                      c={costInfo.isIncrease ? 'red' : 'green'}
                    >
                      {costInfo.isIncrease ? '+' : '-'}₺{costInfo.difference.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                    </Text>
                    <Text size="sm" c="dimmed">
                      ({costInfo.isIncrease ? 'Gider' : 'Gelir'} olarak kaydedilecek)
                    </Text>
                  </Group>
                </Alert>

                <Checkbox
                  label="Finans sistemine otomatik kayıt oluştur"
                  description="Bu değişiklik için finans kaydı oluşturulsun mu?"
                  checked={createFinanceRecord}
                  onChange={(event) => setCreateFinanceRecord(event.currentTarget.checked)}
                  mb="md"
                />

                {createFinanceRecord && (
                  <Select 
                    label="Ödeme Yöntemi" 
                    placeholder="Ödeme yöntemi seçin" 
                    data={paymentMethods}
                    required 
                    {...form.getInputProps('payment_method')}
                    description="Bu ödeme yöntemi finans kaydında kullanılacaktır"
                  />
                )}
              </Paper>
            )}

            {/* Depo Bilgileri */}
            <Paper withBorder p="md" radius="sm">
              <Title order={4} mb="md">
                Depo Bilgileri
              </Title>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <Select 
                  label="Depo/Unit" 
                  placeholder="Depo veya unit seçin" 
                  data={locations} 
                  {...form.getInputProps('location')} 
                />
                <TextInput 
                  label="Raf/Box Numarası" 
                  placeholder="Raf veya box numarasını girin" 
                  {...form.getInputProps('location_number')} 
                />
              </SimpleGrid>
              {form.values.location && form.values.location_number && (
                <Text size="sm" fw={500} mt="md">
                  Tam Konum: <Text span fw={700}>{getFullLocation()}</Text>
                </Text>
              )}
            </Paper>

            <Divider />

            <Group justify="flex-end">
              <Button variant="outline" onClick={handleCancel}>
                İptal
              </Button>
              <Button type="submit" loading={saving}>
                {createFinanceRecord && hasChanges 
                  ? 'Değişiklikleri Kaydet ve Finans Kaydı Oluştur' 
                  : 'Değişiklikleri Kaydet'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
};

export default EditInventory;