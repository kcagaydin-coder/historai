import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Text,
  Stack,
  Combobox,
  Input,
  InputBase,
  useCombobox,
  Alert,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconAlertCircle } from '@tabler/icons-react';
import api from '../../services/api';
import financeApi from '../../services/financeService';

// Depo lokasyonları
const locations = [
  { value: 'Depo A', label: 'Depo A' },
  { value: 'Depo B', label: 'Depo B' },
  { value: 'Depo C', label: 'Depo C' },
  { value: 'İşlem Odası 1', label: 'İşlem Odası 1' },
  { value: 'İşlem Odası 2', label: 'İşlem Odası 2' },
  { value: 'İşlem Odası 3', label: 'İşlem Odası 3' },
];

const NewInventoryItem = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<{ value: string; label: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ value: string; label: string }[]>([]);
  const [units, setUnits] = useState<{ value: string; label: string }[]>([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [paymentMethods, setPaymentMethods] = useState<{ value: string; label: string }[]>([]);
  
  const combobox = useCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, supRes, unitRes, paymentRes] = await Promise.all([
          api.get('inventory/categories'),
          api.get('inventory/suppliers'),
          api.get('inventory/units'),
          financeApi.getPaymentMethods(),
        ]);

        setCategories(catRes.data.data.map((c: any) => ({ value: String(c.id), label: c.name })));
        setSuppliers(supRes.data.data.map((s: any) => ({ value: String(s.id), label: s.name })));
        setUnits(unitRes.data.data.map((u: any) => ({ value: String(u.id), label: u.name })));
        
        if (paymentRes.success && paymentRes.data) {
          setPaymentMethods(paymentRes.data.map((m: any) => ({ value: m.value, label: m.name })));
        }
      } catch (err) {
        console.error('Veri çekme hatası:', err);
        notifications.show({
          title: 'Hata',
          message: 'Kategori, tedarikçi veya birim verileri alınamadı',
          color: 'red',
          icon: <IconX size={16} />,
        });
      }
    };

    fetchData();
  }, []);

  const form = useForm({
    initialValues: {
      name: '',
      category: '',
      supplier: '',
      unitPrice: 0,
      quantity: 1,
      minStockLevel: 1,
      expiryDate: null as Date | null,
      location: '',
      location_number: '',
      description: '',
      notes: '',
      reorder_quantity: 0,
      stock_code: '',
      unit: 'adet',
      payment_method: '',
    },
    validate: {
      name: (value: string) => (value.trim().length < 2 ? 'Ürün adı en az 2 karakter olmalıdır' : null),
      category: (value: string) => (!value ? 'Kategori seçmelisiniz' : null),
      supplier: (value: string) => (!value ? 'Tedarikçi seçmelisiniz veya girin' : null),
      unitPrice: (value: number) => (value <= 0 ? 'Birim fiyat 0\'dan büyük olmalıdır' : null),
      quantity: (value: number) => (value < 0 ? 'Miktar 0 veya daha büyük olmalıdır' : null),
      minStockLevel: (value: number) => (value <= 0 ? 'Minimum stok seviyesi 0\'dan büyük olmalıdır' : null),
      expiryDate: (value: Date | null) => (!value ? 'Son kullanma tarihi seçmelisiniz' : null),
      payment_method: (value: string) => (!value ? 'Ödeme yöntemi seçmelisiniz' : null),
    },
  });

  const createFinanceTransaction = async (productData: any, supplierName: string) => {
    try {
      const totalAmount = productData.unit_price * productData.quantity;
      const today = new Date();
      const dateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}T00:00:00+03:00`;
      
      const financePayload = {
        type: 'gider' as const,
        amount: totalAmount,
        net_amount: totalAmount,
        date: dateString,
        description: `${productData.product_name} - Stok Alımı`,
        category: 'stok',
        payment_method: form.values.payment_method,
        status: 'tamamlandı' as const,
        related_id: null,
        notes: `Tedarikçi: ${supplierName}\nMiktar: ${productData.quantity} ${productData.unit}\nBirim Fiyat: ₺${productData.unit_price}\n${productData.stock_code ? `Stok Kodu: ${productData.stock_code}` : ''}`,
        tax_rate: 0,
        discount: 0,
        treatment_ids: null,
      };

      const financeResponse = await financeApi.createTransaction(financePayload);
      
      if (financeResponse.success) {
        console.log('Finans kaydı başarıyla oluşturuldu');
      }
    } catch (financeError) {
      console.error('Finans kaydı oluşturulamadı:', financeError);
      notifications.show({
        title: 'Uyarı',
        message: 'Ürün eklendi ancak finans kaydı oluşturulamadı. Lütfen manuel olarak ekleyin.',
        color: 'yellow',
        autoClose: 5000,
      });
    }
  };

  const handleSubmit = async (values: typeof form.values) => {
    setLoading(true);

    try {
      // Tedarikçi değeri direkt kullan (ID veya manuel girilen isim)
      const supplierData = suppliers.find(s => s.value === values.supplier);
      const supplierName = supplierData ? supplierData.label : values.supplier;

      const payload = {
        product_name: values.name,
        quantity: Number(values.quantity),
        unit_price: Number(values.unitPrice),
        category: categories.find(c => c.value === values.category)?.label,
        supplier: supplierName,
        unit: units.find(u => u.value === values.unit)?.label,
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

      const response = await api.post('/inventory', payload);

      // Ürün başarıyla eklendikten sonra finans kaydı oluştur
      await createFinanceTransaction(payload, supplierName);

      notifications.show({
        title: 'Başarılı',
        message: 'Ürün ve finans kaydı başarıyla eklendi',
        color: 'green',
        icon: <IconCheck size={16} />,
      });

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
        notifications.show({
          title: 'Hata',
          message: error.response?.data?.message || 'Ürün eklenirken bir hata oluştu',
          color: 'red',
          icon: <IconX size={16} />,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => navigate('/inventory');

  const getFullLocation = () => {
    const { location, location_number } = form.values;
    if (!location || !location_number) return '';
    return `${location}-${location_number}`;
  };

  const getTotalCost = () => {
    return form.values.unitPrice * form.values.quantity;
  };

  // Tedarikçi filtreleme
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
    // Eğer yazılan değer listede yoksa, manuel girilen değer olarak kaydet
    if (supplierSearch && !suppliers.find(s => s.label.toLowerCase() === supplierSearch.toLowerCase())) {
      form.setFieldValue('supplier', supplierSearch);
    }
  };

  return (
    <Container size="md" px="xs">
      <Paper withBorder p="md" radius="md">
        <Title order={2} mb="md">Yeni Ürün Ekle</Title>
        
        <Alert icon={<IconAlertCircle size={16} />} title="Bilgilendirme" color="blue" mb="md">
          Ürün eklendiğinde, toplam maliyet otomatik olarak finans sistemine <strong>gider</strong> olarak kaydedilecektir.
        </Alert>

        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="md">

            {/* Temel Bilgiler */}
            <Paper withBorder p="md" radius="sm">
              <Title order={4} mb="md">Temel Bilgiler</Title>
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
                  {...form.getInputProps('unit')} 
                />
              </SimpleGrid>
              <Textarea 
                label="Açıklama" 
                placeholder="Ürün açıklaması girin" 
                mt="md" 
                {...form.getInputProps('product_name')} 
              />
            </Paper>

            {/* Stok Bilgileri */}
            <Paper withBorder p="md" radius="sm">
              <Title order={4} mb="md">Stok Bilgileri</Title>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <NumberInput 
                  label="Sipariş Miktarı" 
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
            </Paper>

            {/* Ödeme Bilgileri */}
            <Paper withBorder p="md" radius="sm" bg="orange.0">
              <Title order={4} mb="md">Ödeme Bilgileri</Title>
              <Select 
                label="Ödeme Yöntemi" 
                placeholder="Ödeme yöntemi seçin" 
                data={paymentMethods}
                required 
                {...form.getInputProps('payment_method')}
                description="Bu ödeme yöntemi finans kaydında kullanılacaktır"
              />
              
              {form.values.unitPrice > 0 && form.values.quantity > 0 && (
                <Paper withBorder p="md" mt="md" bg="white">
                  <Group justify="space-between">
                    <Text fw={500}>Toplam Maliyet:</Text>
                    <Text size="xl" fw={700} c="red">
                      ₺{getTotalCost().toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                    </Text>
                  </Group>
                  <Text size="xs" c="dimmed" mt="xs">
                    Bu tutar finans sistemine gider olarak kaydedilecektir
                  </Text>
                </Paper>
              )}
            </Paper>

            {/* Depo Bilgileri */}
            <Paper withBorder p="md" radius="sm">
              <Title order={4} mb="md">Depo Bilgileri</Title>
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
              <Textarea 
                label="Ekstra Notlar" 
                placeholder="Ürünle ilgili ekstra notlar" 
                mt="md" 
                {...form.getInputProps('notes')} 
              />
            </Paper>

            <Divider />

            {/* Butonlar */}
            <Group justify="flex-end">
              <Button variant="outline" onClick={handleCancel}>İptal</Button>
              <Button type="submit" loading={loading}>Ürünü Kaydet ve Finans Kaydı Oluştur</Button>
            </Group>

          </Stack>
        </form>
      </Paper>
    </Container>
  );
};

export default NewInventoryItem;