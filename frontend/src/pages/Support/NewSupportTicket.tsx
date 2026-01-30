import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container, Title, Paper, TextInput, Button, Group,
  Select, Stack, Textarea, Divider, FileInput, SimpleGrid, rem, Text
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import {
  IconCheck, IconX, IconDeviceFloppy, IconArrowLeft, IconUpload
} from '@tabler/icons-react';
import { supportService, SupportCreate } from '../../services/supportService';
import { supportDocumentService, UploadSupportDocumentDTO } from '../../services/supportDocumentService';
import { useAuth } from '../../contexts/AuthContext';

const priorities = [
  { value: 'low', label: 'Düşük' },
  { value: 'medium', label: 'Normal' },
  { value: 'high', label: 'Yüksek' },
  { value: 'critical', label: 'Kritik' },
];

const NewSupportTicket = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState<{ value: string; label: string }[]>([]);
  const [assignees, setAssignees] = useState<{ value: string; label: string }[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingAssignees, setLoadingAssignees] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploadLoading, setUploadLoading] = useState(false);

  const form = useForm({
    initialValues: {
      subject: '',
      category: '',
      description: '',
      priority: 'medium',
      assigned_to: '',
      date: new Date(),
    },
    validate: {
      subject: (value: string) =>
        value.trim().length < 3 ? 'Konu en az 3 karakter olmalıdır' : null,
      category: (value: string) => (!value ? 'Kategori seçilmelidir' : null),
      description: (value: string) =>
        value.trim().length < 10 ? 'Açıklama en az 10 karakter olmalıdır' : null,
      priority: (value: string) => (!value ? 'Öncelik seçilmelidir' : null),
    },
  });

  // Kategoriler
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        const data = await supportService.getSupportCategories();
        setCategories(data.map((c) => ({ value: c.id.toString(), label: c.name })));
      } catch (err) {
        notifications.show({
          title: 'Hata',
          message: 'Kategori verileri alınamadı',
          color: 'red',
          icon: <IconX />,
        });
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, []);

  // Assignees
  useEffect(() => {
    const fetchAssignees = async () => {
      try {
        setLoadingAssignees(true);
        const data = await supportService.getSupportAssignees();
        setAssignees(
          data.map((a) => ({
            value: a.id.toString(),
            label: `${a.full_name} - ${a.role}`,
          }))
        );
      } catch (err) {
        notifications.show({
          title: 'Hata',
          message: 'Atanan kişiler alınamadı',
          color: 'red',
          icon: <IconX />,
        });
      } finally {
        setLoadingAssignees(false);
      }
    };
    fetchAssignees();
  }, []);

  useEffect(() => {
    if (!id) return;
  
    const fetchSupport = async () => {
      try {
        const data = await supportService.getSupportById(Number(id));
  
        form.setValues({
          subject: data.title,
          category: categories.find((c) => c.label === data.category)?.value || '',
          description: data.content,
          priority: data.priority,
          assigned_to:
            assignees.find((a) => a.label === data.assigned_to)?.value || '',
          date: new Date(data.created_at),
        });
      } catch (err) {
        notifications.show({
          title: 'Hata',
          message: 'Destek talebi getirilemedi',
          color: 'red',
          icon: <IconX />,
        });
      }
    };
  
    if (categories.length > 0 && assignees.length > 0) {
      fetchSupport();
    }
  }, [id, categories, assignees]);  

  // Dosya yükleme fonksiyonu
  const uploadSupportFiles = async (supportId: number) => {
    if (files.length === 0) return;
  
    try {
      setUploadLoading(true);
      
      const uploadPromises = files.map(file => {
        const uploadData: UploadSupportDocumentDTO = {
          support_id: supportId,
          description: 'Destek talebi ile birlikte yüklendi',
          file: file
        };
        return supportDocumentService.upload(uploadData);
      });

      await Promise.all(uploadPromises);
      
      notifications.show({
        title: 'Başarılı',
        message: `${files.length} adet belge başarıyla yüklendi`,
        color: 'green',
        icon: <IconCheck />
      });
      
    } catch (error: any) {
      console.error('Dosyalar yüklenirken hata:', error);
      notifications.show({
        title: 'Hata',
        message: 'Belgelerden bazıları yüklenemedi.',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setUploadLoading(false);
    }
  };

  // Kaydet/Güncelle
  const handleSubmit = async (values: typeof form.values) => {
    if (!user) {
      notifications.show({
        title: 'Hata',
        message: 'Kullanıcı bilgisi alınamadı',
        color: 'red',
        icon: <IconX />,
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload: SupportCreate = {
        title: values.subject,
        content: values.description,
        category: categories.find((c) => c.value === values.category)?.label,
        priority: values.priority as 'low' | 'medium' | 'high' | 'critical',
        assigned_to: assignees.find((a) => a.value === values.assigned_to)?.label,
        created_by: `Dr. ${user.first_name} ${user.last_name}`,
      };

      let supportId: number;

      if (id) {
        const response = await supportService.updateSupport(Number(id), payload);
        supportId = response.id;
        
        notifications.show({
          title: 'Güncellendi',
          message: 'Destek talebi güncellendi',
          color: 'green',
          icon: <IconCheck />,
        });
      } else {
        const response = await supportService.createSupport(payload);
        supportId = response?.id || (response as any)?.data?.id;
        
        // Dosyalar varsa yükle
        if (files.length > 0 && supportId) {
          console.log("Dosyalar yükleniyor, Destek ID:", supportId);
          await uploadSupportFiles(supportId);
        }
        
        notifications.show({
          title: 'Oluşturuldu',
          message: 'Yeni destek talebi oluşturuldu',
          color: 'green',
          icon: <IconCheck />,
        });
      }

      navigate('/support');
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message:
          error?.response?.data?.message ||
          'Destek talebi işlenirken hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container size="lg" mt={20}>
      <Group justify="space-between" mb="lg">
        <Title order={2}>
          {id ? 'Destek Talebi Güncelle' : 'Yeni Destek Talebi'}
        </Title>
        <Button
          leftSection={<IconArrowLeft size={rem(16)} />}
          color="blue"
          onClick={() => navigate('/support')}
        >
          Listeye Dön
        </Button>
      </Group>

      <Paper shadow="xs" p="md" withBorder>
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="lg">
            <TextInput
              label="Konu"
              placeholder="Destek talebi konusu"
              {...form.getInputProps('subject')}
              required
            />

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              <Select
                label="Kategori"
                placeholder="Kategori seçin"
                data={categories}
                {...form.getInputProps('category')}
                required
                searchable
                disabled={loadingCategories}
              />
              <Select
                label="Öncelik"
                placeholder="Öncelik seçin"
                data={priorities}
                {...form.getInputProps('priority')}
                required
              />
            </SimpleGrid>

            <Textarea
              label="Açıklama"
              placeholder="Lütfen detaylı açıklayın..."
              {...form.getInputProps('description')}
              required
              minRows={5}
            />
            
            <Divider />

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              <Select
                label="Atanan Kişi"
                placeholder="Kişi seçin"
                data={assignees}
                {...form.getInputProps('assigned_to')}
                clearable
                description="Boş bırakırsanız otomatik atama yapılır"
                disabled={loadingAssignees}
              />
              <DateInput
                label="Tarih"
                placeholder="Tarih seçin"
                {...form.getInputProps('date')}
                clearable={false}
              />
            </SimpleGrid>

            <Divider label="Belgeler" labelPosition="center" />

            <Stack gap="xs">
              <FileInput
                label="Destek Belgeleri"
                placeholder="Dosya seçiniz veya sürükleyip bırakınız"
                leftSection={<IconUpload size={rem(16)} />}
                multiple
                accept="image/*, application/pdf, .doc, .docx"
                value={files}
                onChange={setFiles}
                clearable
              />
              {files.length > 0 && (
                <Text size="xs" c="blue">
                  {files.length} dosya seçildi: {files.map(f => f.name).join(', ')}
                </Text>
              )}
              <Text size="xs" c="dimmed">
                Destek talebiniz ile ilgili ekran görüntüsü, döküman veya diğer dosyaları 
                yükleyebilirsiniz. Dosya boyutu maksimum 10MB olmalıdır.
              </Text>
            </Stack>

            <Group justify="flex-end" mt="md">
              <Button
                type="submit"
                loading={submitting || uploadLoading}
                color="blue"
                leftSection={<IconDeviceFloppy size={rem(16)} />}
              >
                {id ? 'Güncelle' : 'Kaydet'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
};

export default NewSupportTicket;