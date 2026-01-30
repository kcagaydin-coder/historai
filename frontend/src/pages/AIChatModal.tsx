import { useState, useEffect, useRef } from 'react';
import { 
  Modal, Stack, Text, Textarea, Button, Group, 
  ScrollArea, Paper, Loader, ActionIcon 
} from '@mantine/core';
import { 
  IconRobot, IconSend, IconBrain, IconUser, 
  IconTrash, IconPlus 
} from '@tabler/icons-react';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  timestamp?: string;
}

interface AIChatModalProps {
  opened: boolean;
  onClose: () => void;
  patientId: number;
  userId: number;
  patientName: string;
}

export function AIChatModal({ 
  opened, 
  onClose, 
  patientId, 
  userId,
  patientName 
}: AIChatModalProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  
  //  Tekrarlı çağrıyı önlemek için ref
  const isCreatingConversation = useRef(false);
  const hasInitialized = useRef(false);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

  const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('accessToken');
    
    if (!token) {
      console.error('❌ Token bulunamadı!');
      throw new Error('Token bulunamadı');
    }

    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  const getUserIdFromToken = () => {
    const token = localStorage.getItem('accessToken');
    
    if (!token) {
      console.error('❌ Token yok!');
      return null;
    }
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.id;
    } catch (error) {
      console.error('❌ Token decode hatası:', error);
      return null;
    }
  };

  // ✅ Scroll to bottom when messages change
  useEffect(() => {
    if (viewport.current) {
      viewport.current.scrollTo({ 
        top: viewport.current.scrollHeight, 
        behavior: 'smooth' 
      });
    }
  }, [messages]);

  const startNewConversation = async () => {
    // ✅ Eğer zaten oluşturuluyorsa çık
    if (isCreatingConversation.current) {
      console.log('⚠️ Conversation zaten oluşturuluyor, atlanıyor');
      return;
    }

    try {
      isCreatingConversation.current = true;
      
      const currentUserId = getUserIdFromToken();
      
      if (!currentUserId) {
        alert('Oturum bilgisi bulunamadı. Lütfen tekrar giriş yapın.');
        return;
      }

      console.log('🔄 Yeni konuşma başlatılıyor...', { 
        userId: currentUserId, 
        patientId 
      });

      const headers = getAuthHeaders();

      const response = await fetch(`${API_URL}/api/chat/conversations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          userId: currentUserId, 
          patientId 
        })
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Error:', errorData);
        
        if (response.status === 401) {
          alert('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.');
          return;
        }

        if (response.status === 404) {
          alert('Hasta bulunamadı veya bu hasta size ait değil.');
          return;
        }
        
        throw new Error(errorData.error || errorData.message || 'Konuşma başlatılamadı');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Konuşma başlatılamadı');
      }

      console.log('✅ Conversation created:', data.conversationId);
      setConversationId(data.conversationId);
      setMessages([]);
      hasInitialized.current = true;
    } catch (error) {
      console.error('💥 Konuşma başlatma hatası:', error);
      if (error instanceof Error && error.message === 'Token bulunamadı') {
        alert('Oturum bilgisi bulunamadı. Lütfen tekrar giriş yapın.');
      } else {
        alert(`Konuşma başlatılamadı: ${error instanceof Error ? error.message : 'Bilinmeyen hata'}`);
      }
    } finally {
      isCreatingConversation.current = false;
    }
  };

  // ✅ Modal açıldığında SADECE BİR KEZ çalışsın
  useEffect(() => {
    if (opened && !conversationId && !hasInitialized.current && !isCreatingConversation.current) {
      console.log('🎯 Modal açıldı, conversation başlatılıyor');
      startNewConversation();
    }
    
    // ✅ Modal kapandığında state'i temizle
    if (!opened) {
      console.log('🚪 Modal kapandı, state temizleniyor');
      setConversationId(null);
      setMessages([]);
      hasInitialized.current = false;
      isCreatingConversation.current = false;
    }
  }, [opened]); // ✅ Sadece opened dependency

  const sendMessage = async () => {
    if (!inputMessage.trim() || !conversationId || loading) return;

    const currentUserId = getUserIdFromToken();
    
    if (!currentUserId) {
      alert('Oturum bilgisi bulunamadı. Lütfen tekrar giriş yapın.');
      return;
    }

    const userMessage = inputMessage.trim();
    setInputMessage('');
    
    const newUserMessage: Message = {
      role: 'user',
      text: userMessage,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, newUserMessage]);
    setLoading(true);

    try {
      console.log('📤 Mesaj gönderiliyor:', { 
        conversationId, 
        message: userMessage 
      });

      const headers = getAuthHeaders();

      const response = await fetch(`${API_URL}/api/chat/messages`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId: currentUserId,
          patientId,
          conversationId,
          message: userMessage
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Error:', errorData);
        
        if (response.status === 401) {
          alert('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.');
          setMessages(prev => prev.slice(0, -1));
          return;
        }

        if (response.status === 403) {
          alert('Bu konuşmaya erişim yetkiniz yok.');
          setMessages(prev => prev.slice(0, -1));
          return;
        }
        
        throw new Error(errorData.error || errorData.message || 'Mesaj gönderilemedi');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Mesaj gönderilemedi');
      }

      console.log('✅ AI Response:', data);
      
      const assistantMessage: Message = {
        role: 'assistant',
        text: data.text,
        timestamp: data.timestamp
      };
      setMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      console.error('💥 Mesaj gönderme hatası:', error);
      if (error instanceof Error && error.message === 'Token bulunamadı') {
        alert('Oturum bilgisi bulunamadı. Lütfen tekrar giriş yapın.');
      } else {
        alert(`Mesaj gönderilemedi: ${error instanceof Error ? error.message : 'Bilinmeyen hata'}`);
      }
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearConversation = () => {
    if (window.confirm('Konuşmayı temizlemek istediğinize emin misiniz?')) {
      hasInitialized.current = false;
      startNewConversation();
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group justify="space-between" style={{ width: '100%' }}>
          <Group gap="xs">
            <IconBrain size={24} />
            <Text fw={600}>Yapay Zeka Asistanı - {patientName}</Text>
          </Group>
          
          <Group gap="xs">
            <ActionIcon 
              variant="subtle" 
              onClick={clearConversation}
              disabled={messages.length === 0}
              title="Konuşmayı temizle"
              size="lg"
            >
              <IconTrash size={18} />
            </ActionIcon>
            
            <ActionIcon 
              variant="subtle" 
              onClick={() => {
                hasInitialized.current = false;
                startNewConversation();
              }}
              title="Yeni konuşma başlat"
              size="lg"
            >
              <IconPlus size={18} />
            </ActionIcon>
          </Group>
        </Group>
      }
      size="xl"
      overlayProps={{ 
        color: 'var(--mantine-color-dental-dark)',
        opacity: 0.55,
        blur: 3
      }}
      styles={{
        content: {
          backgroundColor: 'var(--mantine-color-body)',
          height: '80vh',
          display: 'flex',
          flexDirection: 'column'
        },
        header: {
          backgroundColor: 'var(--mantine-color-body)',
        },
        body: {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0
        }
      }}
    >
      <Stack gap={0} style={{ height: '100%', padding: '1rem' }}>
        <ScrollArea 
          style={{ flex: 1 }} 
          viewportRef={viewport}
          mb="md"
        >
          <Stack gap="sm">
            {messages.length === 0 && (
              <Paper p="xl" withBorder style={{ textAlign: 'center' }}>
                <IconRobot size={48} style={{ margin: '0 auto', opacity: 0.5 }} />
                <Text c="dimmed" mt="md">
                  Merhaba! Ben yapay zeka asistanınızım. 
                  <br />
                  Hasta hakkında sorularınızı cevaplayabilirim.
                </Text>
              </Paper>
            )}
            
            {messages.map((message, index) => (
              <Paper
                key={index}
                p="md"
                withBorder
                style={{
                  maxWidth: '80%',
                  alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
                  backgroundColor: message.role === 'user' 
                    ? 'var(--mantine-color-blue-light)' 
                    : 'var(--mantine-color-gray-light)'
                }}
              >
                <Group gap="xs" mb="xs">
                  {message.role === 'user' ? (
                    <IconUser size={16} />
                  ) : (
                    <IconBrain size={16} color="var(--mantine-color-blue-6)" />
                  )}
                  <Text size="xs" fw={600} c={message.role === 'user' ? 'blue' : 'dimmed'}>
                    {message.role === 'user' ? 'Siz' : 'AI Asistan'}
                  </Text>
                  {message.timestamp && (
                    <Text size="xs" c="dimmed">
                      {new Date(message.timestamp).toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Text>
                  )}
                </Group>
                <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                  {message.text}
                </Text>
              </Paper>
            ))}
            
            {loading && (
              <Paper
                p="md"
                withBorder
                style={{ maxWidth: '80%', alignSelf: 'flex-start' }}
              >
                <Group gap="xs">
                  <Loader size="xs" />
                  <Text size="sm" c="dimmed">AI düşünüyor...</Text>
                </Group>
              </Paper>
            )}
          </Stack>
        </ScrollArea>

        <Paper p="md" withBorder>
          <Stack gap="xs">
            <Group align="flex-end" gap="xs">
              <Textarea
                placeholder="Mesajınızı yazın... (Enter ile gönderin)"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.currentTarget.value)}
                onKeyDown={handleKeyPress}
                minRows={2}
                maxRows={4}
                disabled={loading || !conversationId}
                style={{ flex: 1 }}
                styles={{
                  input: {
                    backgroundColor: 'var(--mantine-color-body)',
                  }
                }}
              />
              <Button
                onClick={sendMessage}
                loading={loading}
                disabled={!inputMessage.trim() || !conversationId}
                leftSection={<IconSend size={16} />}
              >
                Gönder
              </Button>
            </Group>
            
            <Text size="xs" c="dimmed">
              Shift + Enter ile yeni satır ekleyebilirsiniz
            </Text>
          </Stack>
        </Paper>
      </Stack>
    </Modal>
  );
}