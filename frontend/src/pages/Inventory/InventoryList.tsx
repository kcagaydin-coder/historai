import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import financeApi from '../../services/financeService';
import {
  Container,
  Title,
  Table,
  Group,
  Button,
  TextInput,
  Paper,
  ActionIcon,
  Menu,
  Text,
  Badge,
  Modal,
  SimpleGrid,
  Select,
  NumberInput,
  Tooltip,
  Alert,
  Checkbox,
  Divider,
  Stack,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconPlus,
  IconSearch,
  IconFilter,
  IconDotsVertical,
  IconEdit,
  IconTrash,
  IconArrowUp,
  IconArrowDown,
  IconAlertCircle,
  IconCheck,
} from '@tabler/icons-react';

interface InventoryItem {
  id: number;
  product_name: string;
  category: string;
  supplier: string;
  quantity: number;
  unit_price: number | string;
  expiry_date: string;
  min_stock_level: number;
  status?: 'active' | 'low' | 'out';
  stock_code?: string;
  location?: string;
  location_number?: string;
  reorder_quantity?: number;
  unit?: string;
}

const InventoryList: React.FC = () => {
  const navigate = useNavigate();

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<string | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<{ value: string; label: string }[]>([]);

  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] = useDisclosure(false);
  const [stockAdjustModalOpened, { open: openStockAdjustModal, close: closeStockAdjustModal }] = useDisclosure(false);
  const [adjustQuantity, setAdjustQuantity] = useState<number | ''>(0);
  const [adjustmentType, setAdjustmentType] = useState<'add' | 'subtract'>('add');
  const [createFinanceRecord, setCreateFinanceRecord] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<string>('');

  // Backend verilerini çek
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [invRes, paymentRes] = await Promise.all([
          api.get('/inventory'),
          financeApi.getPaymentMethods(),
        ]);
        
        setInventory(invRes.data.data);
        
        if (paymentRes.success && paymentRes.data) {
          setPaymentMethods(paymentRes.data.map((m: any) => ({ value: m.value, label: m.name })));
        }
      } catch (err) {
        console.error('Veri çekme hatası:', err);
        notifications.show({
          title: 'Hata',
          message: 'Stok verileri alınamadı',
          color: 'red',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filtreleme
  const filteredInventory = inventory.filter((item) => {
    const matchesSearch =
      search === '' ||
      item.product_name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase()) ||
      item.supplier.toLowerCase().includes(search.toLowerCase());

    const matchesStockLevel =
      !stockFilter ||
      (stockFilter === 'low' && item.quantity <= (item.min_stock_level ?? 0)) ||
      (stockFilter === 'normal' && item.quantity > (item.min_stock_level ?? 0));

    return matchesSearch && matchesStockLevel;
  });

  // Silme işlemi
  const handleDeleteItem = (item: InventoryItem) => {
    setSelectedItem(item);
    openDeleteModal();
  };

  const confirmDelete = async () => {
    if (!selectedItem) return;
    try {
      await api.delete(`/inventory/${selectedItem.id}`);
      setInventory(inventory.filter((item) => item.id !== selectedItem.id));
      notifications.show({ 
        title: 'Başarılı', 
        message: 'Ürün başarıyla silindi', 
        color: 'green', 
        icon: <IconCheck size={16} /> 
      });
    } catch {
      notifications.show({ title: 'Hata', message: 'Ürün silinemedi', color: 'red' });
    } finally {
      closeDeleteModal();
    }
  };

  // Stok düzenleme
  const handleAdjustStock = (item: InventoryItem) => {
    setSelectedItem(item);
    setAdjustQuantity(0);
    setAdjustmentType('add');
    setCreateFinanceRecord(false);
    setPaymentMethod('');
    openStockAdjustModal();
  };

  // Finans kaydı oluştur
  const createFinanceTransaction = async (
    item: InventoryItem, 
    quantity: number, 
    type: 'add' | 'subtract'
  ): Promise<boolean> => {
    try {
      const unitPrice = Number(item.unit_price);
      const amount = unitPrice * quantity;
      
      const today = new Date();
      const dateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}T00:00:00+03:00`;
      
      const transactionType: 'gider' | 'gelir' = type === 'add' ? 'gider' : 'gelir';
      const description = type === 'add'
        ? `${item.product_name} - Stok Ekleme`
        : `${item.product_name} - Stok Çıkarma`;
      
      const financePayload = {
        type: transactionType,
        amount: amount,
        net_amount: amount,
        date: dateString,
        description,
        category: 'stok',
        payment_method: paymentMethod,
        status: 'tamamlandı' as const,
        related_id: null,
        notes: `Tedarikçi: ${item.supplier}\n${type === 'add' ? 'Eklenen' : 'Çıkarılan'} Miktar: ${quantity} ${item.unit || 'adet'}\nBirim Fiyat: ₺${unitPrice.toFixed(2)}\nToplam: ₺${amount.toFixed(2)}\n${item.stock_code ? `Stok Kodu: ${item.stock_code}` : ''}\nYeni Stok: ${type === 'add' ? item.quantity + quantity : item.quantity - quantity}`,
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
        message: 'Stok güncellendi ancak finans kaydı oluşturulamadı. Lütfen manuel olarak ekleyin.',
        color: 'yellow',
        autoClose: 5000,
      });
      return false;
    }
  };

  const confirmStockAdjustment = async () => {
    if (!selectedItem || adjustQuantity === '' || adjustQuantity <= 0) {
      notifications.show({ 
        title: 'Hata', 
        message: 'Geçerli bir miktar giriniz', 
        color: 'red' 
      });
      return;
    }

    // Finans kaydı seçiliyse ödeme yöntemi zorunlu
    if (createFinanceRecord && !paymentMethod) {
      notifications.show({
        title: 'Hata',
        message: 'Finans kaydı oluşturmak için ödeme yöntemi seçmelisiniz',
        color: 'red',
      });
      return;
    }

    const newQuantity = adjustmentType === 'add'
      ? selectedItem.quantity + Number(adjustQuantity)
      : Math.max(0, selectedItem.quantity - Number(adjustQuantity));

    try {
      // Stok güncelle
      await api.put(`/inventory/${selectedItem.id}`, { quantity: newQuantity });
      
      // Finans kaydı oluştur (eğer seçiliyse)
      if (createFinanceRecord) {
        await createFinanceTransaction(selectedItem, Number(adjustQuantity), adjustmentType);
      }
      
      // Local state güncelle
      setInventory(inventory.map((item) =>
        item.id === selectedItem.id
          ? { 
              ...item, 
              quantity: newQuantity, 
              status: newQuantity <= item.min_stock_level ? 'low' : 'active' 
            }
          : item
      ));
      
      const successMessage = createFinanceRecord
        ? `Stok ${adjustmentType === 'add' ? 'arttırıldı' : 'azaltıldı'} ve finans kaydı oluşturuldu`
        : `Stok ${adjustmentType === 'add' ? 'arttırıldı' : 'azaltıldı'}`;
      
      notifications.show({ 
        title: 'Başarılı', 
        message: successMessage, 
        color: 'green', 
        icon: <IconCheck size={16} /> 
      });
    } catch {
      notifications.show({ 
        title: 'Hata', 
        message: 'Stok güncellenemedi', 
        color: 'red' 
      });
    } finally {
      closeStockAdjustModal();
    }
  };

  const renderStatusBadge = (quantity: number, min_stock_level: number) => {
    if (quantity <= 0) return <Badge color="red">Stokta Yok</Badge>;
    if (quantity <= min_stock_level) return <Badge color="orange">Düşük Stok</Badge>;
    return <Badge color="green">Yeterli</Badge>;
  };

  const getRowColor = (quantity: number, min_stock_level: number, expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const today = new Date();
    const monthDiff = (expiry.getFullYear() - today.getFullYear()) * 12 + expiry.getMonth() - today.getMonth();

    if (expiry < today) return { backgroundColor: 'rgba(240, 100, 100, 0.1)' };
    if (monthDiff <= 3) return { backgroundColor: 'rgba(255, 170, 0, 0.1)' };
    if (quantity <= min_stock_level) return { backgroundColor: 'rgba(255, 230, 0, 0.1)' };
    return {};
  };

  const clearFilters = () => {
    setSearch('');
    setStockFilter(null);
  };

  // Stok düzenleme maliyetini hesapla
  const calculateAdjustmentCost = (): number => {
    if (!selectedItem || adjustQuantity === '' || adjustQuantity <= 0) return 0;
    const unitPrice = Number(selectedItem.unit_price);
    return unitPrice * Number(adjustQuantity);
  };

  return (
    <Container size="xl" px="xs">
      <Group justify="space-between" mb="md">
        <Title order={2}>Stok Yönetimi</Title>
        <Button 
          leftSection={<IconPlus size={16} />} 
          onClick={() => navigate('/inventory/new')}
        >
          Yeni Ürün Ekle
        </Button>
      </Group>

      <Paper withBorder p="md" mb="lg">
        <Group justify="space-between">
          <TextInput
            placeholder="Ürün adı, kategori veya tedarikçi ara"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            leftSection={<IconSearch size={16} />}
            style={{ flexGrow: 1 }}
          />
          <Select
            placeholder="Stok Durumu"
            value={stockFilter}
            onChange={setStockFilter}
            data={[
              { value: 'low', label: 'Düşük Stok' }, 
              { value: 'normal', label: 'Yeterli Stok' }
            ]}
            clearable
            leftSection={<IconFilter size={16} />}
          />
          <Button variant="outline" onClick={clearFilters}>
            Filtreleri Temizle
          </Button>
        </Group>
      </Paper>

      <Paper withBorder>
        {loading ? (
          <Text p="md">Yükleniyor...</Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Ürün Adı</Table.Th>
                <Table.Th>Kategori</Table.Th>
                <Table.Th>Tedarikçi</Table.Th>
                <Table.Th>Miktar</Table.Th>
                <Table.Th>Birim Fiyat</Table.Th>
                <Table.Th>S.T.T.</Table.Th>
                <Table.Th>Durum</Table.Th>
                <Table.Th>İşlemler</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredInventory.map((item) => (
                <Table.Tr 
                  key={item.id} 
                  style={getRowColor(item.quantity, item.min_stock_level, item.expiry_date)}
                >
                  <Table.Td>{item.product_name}</Table.Td>
                  <Table.Td>{item.category || '—'}</Table.Td>
                  <Table.Td>{item.supplier || '—'}</Table.Td>
                  <Table.Td>{item.quantity}</Table.Td>
                  <Table.Td>
                    {item.unit_price != null 
                      ? `₺${Number(item.unit_price).toFixed(2)}` 
                      : '-'}
                  </Table.Td>
                  <Table.Td>
                    {item.expiry_date 
                      ? new Date(item.expiry_date).toLocaleDateString() 
                      : '-'}
                  </Table.Td>
                  <Table.Td>
                    {renderStatusBadge(item.quantity, item.min_stock_level)}
                  </Table.Td>
                  <Table.Td>
                    <Menu shadow="md" width={200} position="bottom-end">
                      <Menu.Target>
                        <ActionIcon variant="subtle">
                          <IconDotsVertical size={16} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item 
                          leftSection={<IconArrowUp size={14} />} 
                          onClick={() => handleAdjustStock(item)}
                        >
                          Stok Düzenle
                        </Menu.Item>
                        <Menu.Item 
                          leftSection={<IconEdit size={14} />} 
                          onClick={() => navigate(`/inventory/${item.id}/edit`)}
                        >
                          Düzenle
                        </Menu.Item>
                        <Menu.Divider />
                        <Menu.Item 
                          leftSection={<IconTrash size={14} />} 
                          color="red" 
                          onClick={() => handleDeleteItem(item)}
                        >
                          Sil
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </Table.Td>
                </Table.Tr>
              ))}
              {filteredInventory.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={8} align="center">
                    <Text py="md">Aramanıza uygun ürün bulunamadı</Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        )}
      </Paper>

      {/* Silme Modal */}
      <Modal 
        opened={deleteModalOpened} 
        onClose={closeDeleteModal} 
        title="Ürünü Sil" 
        centered
      >
        <Text mb="lg">
          "{selectedItem?.product_name}" ürününü silmek istediğinizden emin misiniz?
        </Text>
        <Group justify="flex-end">
          <Button variant="outline" onClick={closeDeleteModal}>İptal</Button>
          <Button color="red" onClick={confirmDelete}>Sil</Button>
        </Group>
      </Modal>

      {/* Stok Düzenleme Modal */}
      <Modal 
        opened={stockAdjustModalOpened} 
        onClose={closeStockAdjustModal} 
        title="Stok Miktarını Düzenle" 
        centered
        size="lg"
      >
        {selectedItem && (
          <Stack gap="md">
            <Alert icon={<IconAlertCircle size={16} />} color="blue">
              <Text size="sm" fw={500}>
                <strong>{selectedItem.product_name}</strong>
              </Text>
              <Text size="sm">Mevcut Stok: {selectedItem.quantity} {selectedItem.unit || 'adet'}</Text>
              <Text size="sm">Birim Fiyat: ₺{Number(selectedItem.unit_price).toFixed(2)}</Text>
            </Alert>

            <SimpleGrid cols={2}>
              <Select
                label="İşlem Türü"
                value={adjustmentType}
                onChange={(value) => { 
                  if (value === 'add' || value === 'subtract') setAdjustmentType(value); 
                }}
                data={[
                  { value: 'add', label: 'Ekle' }, 
                  { value: 'subtract', label: 'Çıkar' }
                ]}
                leftSection={
                  adjustmentType === 'add' 
                    ? <IconArrowUp size={16} /> 
                    : <IconArrowDown size={16} />
                }
              />
              <NumberInput
                label="Miktar"
                placeholder="Miktar girin"
                min={1}
                value={adjustQuantity}
                onChange={(value) => setAdjustQuantity(value as number)}
                rightSection={
                  <Tooltip label={adjustmentType === 'add' ? 'Stoğa Ekle' : 'Stoktan Çıkar'}>
                    <ActionIcon 
                      variant="subtle" 
                      color={adjustmentType === 'add' ? 'green' : 'red'}
                    >
                      {adjustmentType === 'add' 
                        ? <IconArrowUp size={16} /> 
                        : <IconArrowDown size={16} />}
                    </ActionIcon>
                  </Tooltip>
                }
              />
            </SimpleGrid>

            {adjustmentType === 'subtract' && 
             selectedItem.quantity < Number(adjustQuantity) && (
              <Alert icon={<IconAlertCircle size={16} />} color="orange">
                Girdiğiniz miktar mevcut stoktan fazla!
              </Alert>
            )}

            {adjustQuantity !== '' && adjustQuantity > 0 && (
              <Paper withBorder p="md" bg="gray.0">
                <Group justify="space-between" mb="xs">
                  <Text size="sm" fw={500}>İşlem Tutarı:</Text>
                  <Text size="lg" fw={700} c={adjustmentType === 'add' ? 'red' : 'green'}>
                    {adjustmentType === 'add' ? '-' : '+'}₺{calculateAdjustmentCost().toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                  </Text>
                </Group>
                <Text size="xs" c="dimmed">
                  {adjustmentType === 'add' 
                    ? 'Stoğa ekleme gider olarak kaydedilecek' 
                    : 'Stoktan çıkarma gelir olarak kaydedilecek'}
                </Text>
              </Paper>
            )}

            <Divider />

            <Paper withBorder p="md" bg="orange.0">
              <Checkbox
                label="Finans sistemine otomatik kayıt oluştur"
                description="Bu işlem için finans kaydı oluşturulsun mu?"
                checked={createFinanceRecord}
                onChange={(event) => setCreateFinanceRecord(event.currentTarget.checked)}
                mb={createFinanceRecord ? 'md' : 0}
              />

              {createFinanceRecord && (
                <Select 
                  label="Ödeme Yöntemi" 
                  placeholder="Ödeme yöntemi seçin" 
                  data={paymentMethods}
                  value={paymentMethod}
                  onChange={(value) => setPaymentMethod(value || '')}
                  required 
                  description="Bu ödeme yöntemi finans kaydında kullanılacaktır"
                />
              )}
            </Paper>

            <Group justify="flex-end">
              <Button variant="outline" onClick={closeStockAdjustModal}>
                İptal
              </Button>
              <Button onClick={confirmStockAdjustment}>
                {createFinanceRecord 
                  ? 'Kaydet ve Finans Kaydı Oluştur' 
                  : 'Kaydet'}
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Container>
  );
};

export default InventoryList;