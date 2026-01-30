import React, { useState, useEffect } from 'react';
import {
  Container,
  Title,
  Paper,
  Table,
  Button,
  Group,
  Modal,
  TextInput,
  Textarea,
  Badge,
  ActionIcon,
  Text,
  Alert,
  Loader,
  Box,
  NumberInput
} from '@mantine/core';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconAlertCircle,
  IconCheck
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import {treatmentTypeService} from '../../services/appointmentService';

interface TreatmentType {
  id: number;
  name: string;
  description: string | null;
  price?: number | null;
  created_at: string;
  updated_at: string;
}

interface FormData {
  name: string;
  description: string;
  price: number | string;
}

const TreatmentTypesPage: React.FC = () => {
  const [treatmentTypes, setTreatmentTypes] = useState<TreatmentType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [modalOpened, setModalOpened] = useState<boolean>(false);
  const [deleteModalOpened, setDeleteModalOpened] = useState<boolean>(false);
  const [editMode, setEditMode] = useState<boolean>(false);
  const [selectedType, setSelectedType] = useState<TreatmentType | null>(null);
  const [formData, setFormData] = useState<FormData>({ name: '', description: '', price: '' });

  useEffect(() => {
    fetchTreatmentTypes();
  }, []);

  const fetchTreatmentTypes = async () => {
    try {
      setLoading(true);
      const data = await treatmentTypeService.getAll();
      setTreatmentTypes(data);
    } catch (err) {
      console.error('Hizmet listesi yüklenirken hata:', err);
      notifications.show({
        title: 'Hata',
        message: 'Hizmet listesi yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconAlertCircle />,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (type: TreatmentType | null = null) => {
    if (type) {
      setEditMode(true);
      setSelectedType(type);
      setFormData({ 
        name: type.name, 
        description: type.description || '', 
        price: type.price || '' 
      });
    } else {
      setEditMode(false);
      setSelectedType(null);
      setFormData({ name: '', description: '', price: '' });
    }
    setModalOpened(true);
  };

  const handleCloseModal = () => {
    setModalOpened(false);
    setFormData({ name: '', description: '', price: '' });
    setSelectedType(null);
    setEditMode(false);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      notifications.show({
        title: 'Uyarı',
        message: 'Hizmet adı zorunludur',
        color: 'yellow',
        icon: <IconAlertCircle />,
      });
      return;
    }

    try {
      if (editMode && selectedType) {
        await treatmentTypeService.update(selectedType.id, formData);
        notifications.show({
          title: 'Başarılı',
          message: 'Hizmet başarıyla güncellendi',
          color: 'green',
          icon: <IconCheck />,
        });
      } else {
        await treatmentTypeService.create(formData);
        notifications.show({
          title: 'Başarılı',
          message: 'Hizmet başarıyla eklendi',
          color: 'green',
          icon: <IconCheck />,
        });
      }
      
      handleCloseModal();
      fetchTreatmentTypes();
    } catch (err: any) {
      console.error('İşlem hatası:', err);
      notifications.show({
        title: 'Hata',
        message: err.response?.data?.message || 'İşlem sırasında bir hata oluştu',
        color: 'red',
        icon: <IconAlertCircle />,
      });
    }
  };

  const handleDelete = async () => {
    if (!selectedType) return;

    try {
      await treatmentTypeService.delete(selectedType.id);
      notifications.show({
        title: 'Başarılı',
        message: 'Hizmet başarıyla silindi',
        color: 'green',
        icon: <IconCheck />,
      });
      setDeleteModalOpened(false);
      setSelectedType(null);
      fetchTreatmentTypes();
    } catch (err: any) {
      console.error('Silme hatası:', err);
      notifications.show({
        title: 'Hata',
        message: err.response?.data?.message || 'Bu hizmete bağlı tedaviler olduğu için silinemez',
        color: 'red',
        icon: <IconAlertCircle />,
      });
      setDeleteModalOpened(false);
    }
  };

  const openDeleteModal = (type: TreatmentType) => {
    setSelectedType(type);
    setDeleteModalOpened(true);
  };

  if (loading) {
    return (
      <Container size="xl" py="xl">
        <Box style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <Loader size="lg" />
        </Box>
      </Container>
    );
  }

  return (
    <Container size="xl" py="xl">
      <Group justify="space-between" mb="lg">
        <div>
          <Title order={2}>Hizmet Listesi</Title>
          <Text size="sm" c="dimmed" mt={4}>
            Klinik tedavi ve hizmet türlerini yönetin
          </Text>
        </div>
        <Button
          leftSection={<IconPlus size={18} />}
          onClick={() => handleOpenModal()}
        >
          Yeni Hizmet Ekle
        </Button>
      </Group>

      <Paper shadow="sm" p="md" withBorder>
        <Table striped highlightOnHover verticalSpacing="md">
          <Table.Thead>
            <Table.Tr>
              <Table.Th style={{ width: '80px' }}>ID</Table.Th>
              <Table.Th style={{ width: '25%' }}>Hizmet Adı</Table.Th>
              <Table.Th>Açıklama</Table.Th>
              <Table.Th style={{ width: '120px' }}>Ücret</Table.Th>
              <Table.Th style={{ width: '120px', textAlign: 'center' }}>İşlemler</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {treatmentTypes.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={5}>
                  <Box py="xl">
                    <Text ta="center" c="dimmed" size="sm">
                      Henüz hizmet bulunmuyor. Yeni bir hizmet ekleyerek başlayın.
                    </Text>
                  </Box>
                </Table.Td>
              </Table.Tr>
            ) : (
              treatmentTypes.map((type) => (
                <Table.Tr key={type.id}>
                  <Table.Td>
                    <Badge variant="light" color="indigo" size="lg">
                      {type.id}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Text fw={600} size="sm">{type.name}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" c="dimmed" lineClamp={2}>
                      {type.description || '-'}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Badge variant="light" color="indigo" size="lg">
                      {type.price ? `${type.price} ₺` : '-'}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Group justify="center" gap="xs">
                      <ActionIcon
                        variant="light"
                        color="blue"
                        size="lg"
                        onClick={() => handleOpenModal(type)}
                      >
                        <IconEdit size={18} />
                      </ActionIcon>
                      <ActionIcon
                        variant="light"
                        color="red"
                        size="lg"
                        onClick={() => openDeleteModal(type)}
                      >
                        <IconTrash size={18} />
                      </ActionIcon>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))
            )}
          </Table.Tbody>
        </Table>

        {treatmentTypes.length > 0 && (
          <Group justify="space-between" mt="md" px="xs">
            <Text size="sm" c="dimmed">
              Toplam {treatmentTypes.length} hizmet
            </Text>
          </Group>
        )}
      </Paper>

      <Modal
        opened={modalOpened}
        onClose={handleCloseModal}
        title={
          <Text fw={600} size="lg">
            {editMode ? 'Hizmet Düzenle' : 'Yeni Hizmet Ekle'}
          </Text>
        }
        size="md"
      >
        <TextInput
          label="Hizmet Adı"
          placeholder="Örn: Genel Muayene, Diş Temizliği"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          mb="md"
        />
        <Textarea
          label="Açıklama"
          placeholder="Hizmet hakkında kısa bir açıklama yazın"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          minRows={4}
          mb="md"
        />
        <NumberInput
          label="Ücret (₺)"
          placeholder="0.00"
          value={formData.price}
          onChange={(value) => setFormData({ ...formData, price: value || '' })}
          min={0}
          decimalScale={2}
          fixedDecimalScale
          thousandSeparator=","
          mb="md"
        />
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={handleCloseModal}>
            İptal
          </Button>
          <Button onClick={handleSubmit} leftSection={editMode ? <IconEdit size={16} /> : <IconPlus size={16} />}>
            {editMode ? 'Güncelle' : 'Ekle'}
          </Button>
        </Group>
      </Modal>

      <Modal
        opened={deleteModalOpened}
        onClose={() => setDeleteModalOpened(false)}
        title={
          <Text fw={600} size="lg" c="red">
            Hizmeti Sil
          </Text>
        }
        size="sm"
      >
        <Alert icon={<IconAlertCircle size={16} />} color="red" mb="md">
          Bu işlem geri alınamaz!
        </Alert>
        <Text mb="lg">
          <strong>{selectedType?.name}</strong> hizmetini silmek istediğinizden emin misiniz?
        </Text>
        <Text size="sm" c="dimmed" mb="lg">
          Bu hizmete bağlı tedaviler varsa silme işlemi başarısız olacaktır.
        </Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setDeleteModalOpened(false)}>
            İptal
          </Button>
          <Button color="red" onClick={handleDelete} leftSection={<IconTrash size={16} />}>
            Sil
          </Button>
        </Group>
      </Modal>
    </Container>
  );
};

export default TreatmentTypesPage;