import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Title, Paper, Button, Group, Stack, Text, Divider, Grid, Badge,
  Box, Card, Textarea, FileInput, Flex, rem, Modal, List, ActionIcon, Loader
} from '@mantine/core';
import { 
  IconArrowLeft, IconTrash, IconSend, IconUpload, IconFile, 
  IconDownload, IconX, IconFileTypePdf, IconPhoto 
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../../contexts/AuthContext';
import { supportService, Support, SupportReply, SupportUpdate } from '../../services/supportService';
import { supportDocumentService, SupportDocument } from '../../services/supportDocumentService';

const statusLabels: Record<string, { label: string; color: string }> = {
  open: { label: 'Açık', color: 'blue' },
  closed: { label: 'Kapatıldı', color: 'gray' }
};

const priorityLabels: Record<string, { label: string; color: string }> = {
  low: { label: 'Düşük', color: 'blue' },
  medium: { label: 'Orta', color: 'green' },
  high: { label: 'Yüksek', color: 'orange' },
  critical: { label: 'Kritik', color: 'red' }
};

const SupportTicketDetails = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState<Support | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyMessage, setReplyMessage] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [sending, setSending] = useState(false);

  // Belgeler
  const [documents, setDocuments] = useState<SupportDocument[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteDocModalOpen, setDeleteDocModalOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<number | null>(null);

  // Ticket yükleme
  const loadTicket = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await supportService.getSupportById(Number(id));
      setTicket(data);
    } catch {
      notifications.show({ title: 'Hata', message: 'Talep yüklenemedi', color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  // Belgeleri yükle
  const loadDocuments = async () => {
    if (!id) return;
    setLoadingDocuments(true);
    try {
      const docs = await supportDocumentService.getBySupportId(Number(id));
      setDocuments(docs);
    } catch (error) {
      console.error('Belgeler yüklenemedi:', error);
    } finally {
      setLoadingDocuments(false);
    }
  };

  useEffect(() => {
    loadTicket();
    loadDocuments();
  }, [id]);

  // Silme modal aç
  const handleDeleteClick = () => setDeleteModalOpen(true);

  // Gerçek silme işlemi
  const confirmDeleteSupport = async () => {
    if (!ticket) return;

    try {
      await supportService.deleteSupport(ticket.id);
      notifications.show({ title: 'Talep Silindi', message: 'Başarıyla silindi', color: 'green' });
      setDeleteModalOpen(false);
      navigate('/support');
    } catch (err: any) {
      console.error('DELETE hatası:', err.response?.data || err.message);
      notifications.show({ title: 'Hata', message: 'Talep silinemedi', color: 'red' });
      setDeleteModalOpen(false);
    }
  };

  // Belge yükle
  const handleUploadDocuments = async () => {
    if (!ticket || attachments.length === 0) return;

    setUploadingDoc(true);
    try {
      const uploadPromises = attachments.map(file => 
        supportDocumentService.upload({
          support_id: ticket.id,
          description: 'Destek talebine eklenen belge',
          file: file
        })
      );

      await Promise.all(uploadPromises);
      
      notifications.show({
        title: 'Başarılı',
        message: `${attachments.length} adet belge yüklendi`,
        color: 'green'
      });

      setAttachments([]);
      loadDocuments(); // Belgeleri yenile
    } catch (error) {
      console.error('Belge yükleme hatası:', error);
      notifications.show({
        title: 'Hata',
        message: 'Belgeler yüklenirken hata oluştu',
        color: 'red'
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  // Belge indir
  const handleDownloadDocument = async (doc: SupportDocument) => {
    try {
      await supportDocumentService.download(doc.id);
      notifications.show({
        title: 'İndiriliyor',
        message: `${doc.file_name} indiriliyor...`,
        color: 'blue'
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Belge indirilemedi',
        color: 'red'
      });
    }
  };

  // Belge silme modalını aç
  const openDeleteDocModal = (docId: number) => {
    setDocToDelete(docId);
    setDeleteDocModalOpen(true);
  };

  // Belge sil
  const confirmDeleteDocument = async () => {
    if (!docToDelete) return;

    try {
      await supportDocumentService.delete(docToDelete);
      setDocuments(prev => prev.filter(d => d.id !== docToDelete));
      notifications.show({
        title: 'Başarılı',
        message: 'Belge silindi',
        color: 'green'
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Belge silinemedi',
        color: 'red'
      });
    } finally {
      setDeleteDocModalOpen(false);
      setDocToDelete(null);
    }
  };

  // Yanıt gönderme
  const handleSendReply = async () => {
    if (!ticket || !replyMessage.trim()) return;
    setSending(true);
    try {
      const newReply: SupportReply = {
        id: Date.now(),
        message: replyMessage.trim(),
        created_by: user ? `${user.first_name} ${user.last_name}` : 'Sen',
        created_at: new Date().toISOString()
      };

      const updatedTicket = await supportService.updateSupport(ticket.id, {
        title: ticket.title,
        content: ticket.content,
        status: ticket.status,
        priority: ticket.priority,
        category: ticket.category ?? undefined,
        assigned_to: ticket.assigned_to ?? undefined,
        created_by: ticket.created_by ?? undefined,
        replies: [...(ticket.replies || []), newReply]
      });

      setTicket(updatedTicket);
      setReplyMessage('');
      notifications.show({ title: 'Mesaj Gönderildi', message: 'Yanıt başarıyla gönderildi', color: 'green' });
    } catch {
      notifications.show({ title: 'Hata', message: 'Yanıt gönderilemedi', color: 'red' });
    } finally {
      setSending(false);
    }
  };

  // Durum değiştirme
  const handleStatusChange = async (status: string) => {
    if (!ticket) return;
    try {
      const updatePayload: SupportUpdate = {
        title: ticket.title,
        content: ticket.content,
        status: status as 'open' | 'closed',
        priority: ticket.priority,
        category: ticket.category ?? undefined,
        assigned_to: ticket.assigned_to ?? undefined,
        created_by: ticket.created_by ?? undefined,
        replies: ticket.replies ?? []
      };

      const updatedTicket = await supportService.updateSupport(ticket.id, updatePayload);
      setTicket(updatedTicket);
      notifications.show({
        title: 'Durum Güncellendi',
        message: `Talep durumu "${statusLabels[status]?.label}" olarak güncellendi`,
        color: 'green'
      });
    } catch {
      notifications.show({ title: 'Hata', message: 'Durum güncellenemedi', color: 'red' });
    }
  };

  // Dosya ikonu belirle
  const getFileIcon = (fileType: string) => {
    if (fileType.includes('pdf')) return <IconFileTypePdf size={20} color="#e74c3c" />;
    if (fileType.includes('image')) return <IconPhoto size={20} color="#3498db" />;
    return <IconFile size={20} />;
  };

  // Dosya boyutunu formatla
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (loading) return <Container size="lg" mt={20}><Text>Yükleniyor...</Text></Container>;
  if (!ticket) return <Container size="lg" mt={20}><Text>Destek talebi bulunamadı.</Text></Container>;

  return (
    <Container size="lg" mt={20}>
      {/* Başlık ve Silme Butonu */}
      <Group justify="space-between" mb="lg">
        <Group>
          <Button leftSection={<IconArrowLeft size={rem(16)} />} variant="subtle" onClick={() => navigate('/support')}>
            Listeye Dön
          </Button>
          <Title order={2}>Destek Talebi: {ticket.id}</Title>
        </Group>
        <Group>
          <Button leftSection={<IconTrash size={rem(16)} />} color="red" variant="outline" onClick={handleDeleteClick}>
            Sil
          </Button>
        </Group>
      </Group>

      {/* Silme Modal */}
      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Destek Talebi Silme"
        centered
      >
        <Text>Bu destek talebini silmek istediğinize emin misiniz?</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>İptal</Button>
          <Button color="red" onClick={confirmDeleteSupport}>Sil</Button>
        </Group>
      </Modal>

      {/* Belge Silme Modal */}
      <Modal
        opened={deleteDocModalOpen}
        onClose={() => setDeleteDocModalOpen(false)}
        title="Belge Silme"
        centered
      >
        <Text>Bu belgeyi silmek istediğinize emin misiniz?</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="outline" onClick={() => setDeleteDocModalOpen(false)}>İptal</Button>
          <Button color="red" onClick={confirmDeleteDocument}>Sil</Button>
        </Group>
      </Modal>

      <Paper shadow="xs" p="md" withBorder>
        <Box mb="md">
          <Title order={3}>{ticket.title}</Title>
          <Group mt={8} gap="xs">
            <Badge color={statusLabels[ticket.status]?.color}>{statusLabels[ticket.status]?.label || ticket.status}</Badge>
            <Badge color={priorityLabels[ticket.priority]?.color}>{priorityLabels[ticket.priority]?.label || ticket.priority}</Badge>
            <Badge color="cyan">{ticket.category || '-'}</Badge>
          </Group>
        </Box>

        <Divider my="md" />

        <Grid>
          <Grid.Col span={{ base: 12, md: 8 }}>
            <Card shadow="sm" padding="md" radius="md" withBorder mb="md">
              <Text fw={700}>{ticket.created_by || '-'}</Text>
              <Text mt="xs">{ticket.content}</Text>
            </Card>

            {/* Belgeler Bölümü */}
            <Card shadow="sm" padding="md" radius="md" withBorder mb="md">
              <Group justify="space-between" mb="md">
                <Text fw={700}>Belgeler</Text>
                {loadingDocuments && <Loader size="sm" />}
              </Group>
              
              {documents.length > 0 ? (
                <List spacing="xs">
                  {documents.map((doc) => (
                    <List.Item key={doc.id}>
                      <Group justify="space-between">
                        <Group gap="xs">
                          {getFileIcon(doc.file_type)}
                          <div>
                            <Text size="sm">{doc.file_name}</Text>
                            <Text size="xs" c="dimmed">
                              {formatFileSize(doc.file_size)} • {new Date(doc.created_at).toLocaleDateString('tr-TR')}
                            </Text>
                          </div>
                        </Group>
                        <Group gap="xs">
                          <ActionIcon 
                            variant="light" 
                            color="blue"
                            onClick={() => handleDownloadDocument(doc)}
                          >
                            <IconDownload size={16} />
                          </ActionIcon>
                          <ActionIcon 
                            variant="light" 
                            color="red"
                            onClick={() => openDeleteDocModal(doc.id)}
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        </Group>
                      </Group>
                    </List.Item>
                  ))}
                </List>
              ) : (
                <Text size="sm" c="dimmed">Henüz belge yüklenmemiş</Text>
              )}

              <Divider my="md" label="Yeni Belge Yükle" />

              <Stack gap="md">
                <FileInput
                  placeholder="Dosya seçiniz"
                  leftSection={<IconUpload size={rem(16)} />}
                  multiple
                  accept="image/*, application/pdf, .doc, .docx"
                  value={attachments}
                  onChange={setAttachments}
                  clearable
                />
                {attachments.length > 0 && (
                  <Text size="xs" c="blue">
                    {attachments.length} dosya seçildi: {attachments.map(f => f.name).join(', ')}
                  </Text>
                )}
                <Button
                  leftSection={<IconUpload size={rem(16)} />}
                  onClick={handleUploadDocuments}
                  disabled={attachments.length === 0}
                  loading={uploadingDoc}
                  fullWidth
                >
                  Belgeleri Yükle
                </Button>
              </Stack>
            </Card>

            {/* Yanıtlar */}
            {ticket.replies?.map(reply => (
              <Card key={reply.id} shadow="sm" padding="md" radius="md" withBorder mb="md" bg="gray.0">
                <Text fw={700}>
                  {reply.created_by.startsWith('Dr.') ? reply.created_by : `Dr. ${reply.created_by}`}
                </Text>
                <Text mt="xs">{reply.message}</Text>
              </Card>
            ))}

            {/* Yanıt Formu */}
            <Card shadow="sm" padding="md" radius="md" withBorder>
              <Text fw={700} mb="xs">Yanıt Gönder</Text>
              <Stack gap="md">
                <Textarea
                  placeholder="Mesajınızı girin..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.currentTarget.value)}
                  minRows={3}
                />
                <Group justify="flex-end">
                  <Button leftSection={<IconSend size={rem(16)} />} onClick={handleSendReply} loading={sending}>
                    Gönder
                  </Button>
                </Group>
              </Stack>
            </Card>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 4 }}>
            <Card shadow="sm" padding="md" radius="md" withBorder mb="md">
              <Text fw={700} mb="xs">Talep Bilgileri</Text>
              <Text size="sm">Oluşturan: {ticket.created_by || '-'}</Text>
              <Text size="sm">Atanan: {ticket.assigned_to || '-'}</Text>
              <Text size="sm" mt="xs">
                Oluşturulma: {new Date(ticket.created_at).toLocaleString('tr-TR')}
              </Text>
            </Card>

            <Card shadow="sm" padding="md" radius="md" withBorder>
              <Text fw={700} mb="xs">Durumu Güncelle</Text>
              <Flex gap="xs" wrap="wrap">
                {Object.entries(statusLabels).map(([key, value]) => (
                  <Button
                    key={key}
                    variant={ticket.status === key ? 'filled' : 'light'}
                    color={value.color}
                    size="xs"
                    onClick={() => handleStatusChange(key)}
                  >
                    {value.label}
                  </Button>
                ))}
              </Flex>
            </Card>
          </Grid.Col>
        </Grid>
      </Paper>
    </Container>
  );
};

export default SupportTicketDetails;