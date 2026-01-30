import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  Group,
  TextInput,
  Select,
  Textarea,
  ScrollArea,
  Card,
  Checkbox,
  Badge,
  Text,
  Loader,
  Flex,
  Stack,
  Title,
  Paper,
  Grid
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconSearch } from '@tabler/icons-react';
import { laboratoryService } from '../../services/laboratoryService';

interface Test {
  id: number;
  name: string;
  category: string;
  description?: string;
  price?: number;
  result_time?: string;
  preparation_instructions?: string;
}

interface LaboratoryRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: number;
  onSuccess: () => void;
}

const LaboratoryRequestModal: React.FC<LaboratoryRequestModalProps> = ({ 
  isOpen, 
  onClose, 
  patientId, 
  onSuccess 
}) => {
  const [tests, setTests] = useState<Test[]>([]);
  const [selectedTests, setSelectedTests] = useState<number[]>([]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingTests, setFetchingTests] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchTests();
    }
  }, [isOpen]);

  const fetchTests = async () => {
    setFetchingTests(true);
    try {
      const data = await laboratoryService.getAllTests(undefined, true);
      setTests(data);
      
      const categorySet = new Set<string>(data.map((t: Test) => t.category));
      const uniqueCategories = Array.from(categorySet);
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Testler yüklenirken hata:', error);
      notifications.show({
        title: 'Hata',
        message: 'Testler yüklenemedi',
        color: 'red'
      });
    } finally {
      setFetchingTests(false);
    }
  };

  const handleTestToggle = (testId: number) => {
    setSelectedTests(prev => {
      if (prev.includes(testId)) {
        return prev.filter(id => id !== testId);
      } else {
        return [...prev, testId];
      }
    });
  };

  const handleSubmit = async () => {
    if (selectedTests.length === 0) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen en az bir test seçin',
        color: 'orange'
      });
      return;
    }

    setLoading(true);
    try {
      await laboratoryService.createRequest({
        patient_id: patientId,
        test_ids: selectedTests,
        notes: notes || undefined
      });
      
      notifications.show({
        title: 'Başarılı',
        message: 'Laboratuvar isteği oluşturuldu',
        color: 'green'
      });
      onSuccess();
      handleClose();
    } catch (error: any) {
      console.error('İstek oluşturulurken hata:', error);
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.error || 'İstek oluşturulamadı',
        color: 'red'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedTests([]);
    setNotes('');
    setSearchTerm('');
    setSelectedCategory(null);
    onClose();
  };

  const filteredTests = tests.filter(test => {
    const matchesCategory = !selectedCategory || test.category === selectedCategory;
    const matchesSearch = test.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         test.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const groupedTests = filteredTests.reduce((acc, test) => {
    if (!acc[test.category]) {
      acc[test.category] = [];
    }
    acc[test.category].push(test);
    return acc;
  }, {} as Record<string, Test[]>);

  const categorySelectData = [
    { value: '', label: 'Tüm Kategoriler' },
    ...categories.map(cat => ({ value: cat, label: cat }))
  ];

  return (
    <Modal
      opened={isOpen}
      onClose={handleClose}
      title="Yeni Laboratuvar İsteği"
      size="xl"
      closeOnClickOutside={false}
    >
      {fetchingTests ? (
        <Flex justify="center" align="center" h={400}>
          <Loader />
        </Flex>
      ) : (
        <Stack>
          {/* Filtreler */}
          <Paper p="md" withBorder bg="gray.0">
            <Grid>
              <Grid.Col span={5}>
                <Select
                  label="Kategori"
                  placeholder="Kategori seçin"
                  value={selectedCategory}
                  onChange={setSelectedCategory}
                  data={categorySelectData}
                  clearable
                />
              </Grid.Col>
              <Grid.Col span={5}>
                <TextInput
                  label="Arama"
                  placeholder="Test adı ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  leftSection={<IconSearch size={16} />}
                />
              </Grid.Col>
              <Grid.Col span={2}>
                <div style={{ paddingTop: 25 }}>
                  <Badge size="lg" variant="filled">
                    {selectedTests.length} Seçili
                  </Badge>
                </div>
              </Grid.Col>
            </Grid>
          </Paper>

          {/* Test Listesi */}
          <ScrollArea h={400} type="auto">
            {Object.keys(groupedTests).length === 0 ? (
              <Flex justify="center" align="center" h={200}>
                <Text c="dimmed">Test bulunamadı</Text>
              </Flex>
            ) : (
              <Stack gap="lg">
                {Object.entries(groupedTests).map(([category, categoryTests]) => (
                  <div key={category}>
                    <Title order={4} mb="sm">{category}</Title>
                    <Stack gap="sm">
                      {categoryTests.map(test => (
                        <Card
                          key={test.id}
                          withBorder
                          padding="md"
                          style={{
                            cursor: 'pointer',
                            backgroundColor: selectedTests.includes(test.id) ? '#E7F5FF' : 'white',
                            borderColor: selectedTests.includes(test.id) ? '#228BE6' : '#dee2e6'
                          }}
                          onClick={() => handleTestToggle(test.id)}
                        >
                          <Group align="flex-start" wrap="nowrap">
                            <Checkbox
                              checked={selectedTests.includes(test.id)}
                              onChange={() => {}}
                              onClick={(e) => e.stopPropagation()}
                              size="md"
                              mt={2}
                            />
                            <div style={{ flex: 1 }}>
                              <Text fw={600} mb={4}>{test.name}</Text>
                              {test.description && (
                                <Text size="sm" c="dimmed" mb={8}>
                                  {test.description}
                                </Text>
                              )}
                              <Group gap="md">
                                {test.price && (
                                  <Badge color="green" variant="light">
                                    {test.price} ₺
                                  </Badge>
                                )}
                                {test.result_time && (
                                  <Badge color="blue" variant="light">
                                    {test.result_time}
                                  </Badge>
                                )}
                              </Group>
                              {test.preparation_instructions && (
                                <Text size="xs" c="yellow.7" mt={8} p={8} bg="yellow.0" style={{ borderRadius: 4 }}>
                                  📋 {test.preparation_instructions}
                                </Text>
                              )}
                            </div>
                          </Group>
                        </Card>
                      ))}
                    </Stack>
                  </div>
                ))}
              </Stack>
            )}
          </ScrollArea>

          {/* Notlar */}
          <Textarea
            label="Notlar (Opsiyonel)"
            placeholder="İstek ile ilgili notlarınızı buraya yazın..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
          />

          {/* Butonlar */}
          <Group justify="flex-end">
            <Button variant="outline" onClick={handleClose} disabled={loading}>
              İptal
            </Button>
            <Button
              onClick={handleSubmit}
              loading={loading}
              disabled={selectedTests.length === 0}
            >
              İstek Oluştur
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
};

export default LaboratoryRequestModal;