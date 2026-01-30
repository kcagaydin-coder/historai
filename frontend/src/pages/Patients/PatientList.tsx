import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Container,
  Table,
  Button,
  TextInput,
  Group,
  Text,
  Badge,
  ActionIcon,
  Menu,
  Loader,
  Paper,
  Title,
  ScrollArea,
  Flex,
  Modal,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconSearch,
  IconDotsVertical,
  IconEdit,
  IconTrash,
  IconUserPlus,
  IconPhone,
  IconCheck,
  IconX,
  IconFileText,
} from '@tabler/icons-react';
import { patientService, Patient } from '../../services/patientService';

const PatientList = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchPatients();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredPatients(patients || []);
    } else {
      const lowercasedQuery = searchQuery.toLocaleLowerCase('tr');
      const filtered = (patients || []).filter(
        (patient) =>
          patient.first_name.toLocaleLowerCase('tr').includes(lowercasedQuery) ||
          patient.last_name.toLocaleLowerCase('tr').includes(lowercasedQuery) ||
          (patient.email ? patient.email.toLocaleLowerCase('tr').includes(lowercasedQuery) : false) ||
          patient.phone_number.toLocaleLowerCase('tr').includes(lowercasedQuery) ||
          patient?.identity_number?.includes(lowercasedQuery)

      );
      setFilteredPatients(filtered);
    }
  }, [searchQuery, patients]);   

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const data = await patientService.getAllPatients();
      setPatients(data);
      setFilteredPatients(data);
    } catch (error) {
      console.error("Hasta verisi getirme hatası:", error);
      setPatients([]);
      setFilteredPatients([]);
      notifications.show({
        title: 'Hata',
        message: 'Hastalar yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePatient = (id: number) => {
    setPatientToDelete(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (patientToDelete) {
      try {
        setDeleteLoading(true);
        await patientService.deletePatient(patientToDelete);
        await fetchPatients();
        setDeleteModalOpen(false);
        setPatientToDelete(null);
        notifications.show({
          title: 'Başarılı',
          message: 'Hasta başarıyla silindi',
          color: 'green',
          icon: <IconCheck />,
        });
      } catch (error) {
        notifications.show({
          title: 'Hata',
          message: 'Hasta silinirken bir hata oluştu',
          color: 'red',
          icon: <IconX />,
        });
      } finally {
        setDeleteLoading(false);
      }
    }
  };

  const handleCreatePatient = () => {
    navigate('/patients/new');
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR');
  };

  const renderGenderBadge = (gender: string) => {
    switch (gender) {
      case 'male':
        return <Badge color="blue">Erkek</Badge>;
      case 'female':
        return <Badge color="pink">Kadın</Badge>;
      default:
        return <Badge color="gray">Diğer</Badge>;
    }
  };

  return (
    <Container size="xl" px="xs">
      <Paper p="md" withBorder>
        <Group justify="space-between" mb="md">
          <Title order={2}>Hastalar</Title>
          <Button leftSection={<IconUserPlus size={16} />} onClick={handleCreatePatient}>
            Yeni Hasta
          </Button>
        </Group>

        <Group mb="md">
          <TextInput
            placeholder="İsim, e-posta veya telefon ile ara..."
            leftSection={<IconSearch size={16} />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.currentTarget.value)}
            style={{ flexGrow: 1 }}
          />
        </Group>

        <ScrollArea>
          {loading ? (
            <Flex justify="center" align="center" h={200}>
              <Loader />
            </Flex>
          ) : !filteredPatients || filteredPatients.length === 0 ? (
            <Flex justify="center" align="center" h={200}>
              <Text c="dimmed">Hasta bulunamadı</Text>
            </Flex>
          ) : (
            <Table striped highlightOnHover width="100%">
              <thead>
                <tr style={{ textAlign: 'left' }}>
                  <th>Ad Soyad</th>
                  <th>Cinsiyet</th>
                  <th>Telefon</th>
                  <th>E-posta</th>
                  <th>Doğum Tarihi</th>
                  <th>Kayıt Tarihi</th>
                  <th style={{ width: 80 }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((patient) => (
                  <tr key={patient.id} style={{ textAlign: 'left' }}>
                    <td>
                      <Text
                        fw={500}
                        style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/patients/${patient.id}`)}
                      >
                        {patient.first_name} {patient.last_name}
                      </Text>
                    </td>
                    <td>{renderGenderBadge(patient.gender)}</td>
                    <td>
                      <Group gap={4}>
                        <IconPhone size={16} />
                        <Text>{patient.phone_number}</Text>
                      </Group>
                    </td>
                    <td>{patient.email || '-'}</td>
                    <td>{formatDate(patient.birth_date)}</td>
                    <td>{formatDate(patient.created_at)}</td>
                    <td>
                      <Menu position="bottom-end" withinPortal>
                        <Menu.Target>
                          <ActionIcon>
                            <IconDotsVertical size={16} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item
                            leftSection={<IconFileText size={16} />}
                            component={Link}
                            to={`/patients/${patient.id}`}
                          >
                            Detaylar
                          </Menu.Item>
                          <Menu.Item
                            leftSection={<IconEdit size={16} />}
                            component={Link}
                            to={`/patients/${patient.id}/edit`}
                          >
                            Düzenle
                          </Menu.Item>
                          <Menu.Divider />
                          <Menu.Item
                            color="red"
                            leftSection={<IconTrash size={16} />}
                            onClick={() => handleDeletePatient(patient.id)}
                          >
                            Sil
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </ScrollArea>
      </Paper>

      <Modal opened={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Hasta Silme" centered>
        <Text size="sm">Bu hastayı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
            İptal
          </Button>
          <Button color="red" onClick={confirmDelete} loading={deleteLoading}>
            Sil
          </Button>
        </Group>
      </Modal>
    </Container>
  );
};

export default PatientList;
