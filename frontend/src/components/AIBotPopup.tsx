import { useState, useEffect, useRef } from 'react';
import {
  Box, Paper, Text, Group, ActionIcon, Stack, ScrollArea,
  Textarea, Loader, useMantineTheme, Avatar, Transition,
  Indicator, Tooltip, rem
} from '@mantine/core';
import {
  IconRobot, IconBrain, IconUser, IconSend,
  IconX, IconMinimize, IconMaximize, IconMessageDots
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../contexts/AuthContext';

interface AIMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp?: string;
}

interface AIBotPopupProps {
  userId: number;
}

export const AIBotPopup = ({ userId }: AIBotPopupProps) => {
  const { user } = useAuth();
  const theme = useMantineTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  
  // Tekrarlı çağrıyı önlemek için ref'ler
  const isCreatingConversation = useRef(false);
  const hasInitialized = useRef(false);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

  // Token'ı al ve header oluştur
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

  // Token'dan userId çek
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

  // Scroll to bottom when messages change
  useEffect(() => {
    if (viewport.current) {
      viewport.current.scrollTo({ 
        top: viewport.current.scrollHeight, 
        behavior: 'smooth' 
      });
    }
  }, [messages, loading]);

  // Yeni konuşma başlat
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
        notifications.show({
          title: "Hata",
          message: "Kullanıcı kimliği alınamadı",
          color: "red"
        });
        return;
      }

      console.log('🔄 Yeni genel konuşma başlatılıyor...', { userId: currentUserId });

      const headers = getAuthHeaders();
      
      // patientId olmadan genel konuşma başlat
      const response = await fetch(`${API_URL}/api/chat/conversations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          userId: currentUserId
          // patientId gönderme - genel konuşma
        })
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Error:', errorData);
        
        if (response.status === 401) {
          notifications.show({
            title: "Oturum Hatası",
            message: "Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.",
            color: "red"
          });
          return;
        }
        
        throw new Error(errorData.error || 'Konuşma başlatılamadı');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Konuşma başlatılamadı');
      }

      console.log('Genel konuşma başlatıldı:', data.conversationId);
      
      setConversationId(data.conversationId);
      setMessages([{ 
        role: 'assistant', 
        text: "Merhaba! Size nasıl yardımcı olabilirim? Hastalar, randevular, tedaviler ve ödemeler hakkında sorular sorabilirsiniz.", 
        timestamp: new Date().toISOString() 
      }]);
      
      hasInitialized.current = true;

    } catch (error) {
      console.error('❌ Konuşma başlatma hatası:', error);
      notifications.show({ 
        title: "Hata", 
        message: error instanceof Error ? error.message : "Konuşma başlatılamadı", 
        color: "red" 
      });
    } finally {
      isCreatingConversation.current = false;
    }
  };

  // Popup açıldığında SADECE BİR KEZ çalışsın
  useEffect(() => {
    if (isOpen && !conversationId && !hasInitialized.current && !isCreatingConversation.current) {
      console.log('🎯 Popup açıldı, conversation başlatılıyor');
      startNewConversation();
    }
    
    // Popup kapandığında state'i temizle
    if (!isOpen) {
      console.log('🚪 Popup kapandı, state temizleniyor');
      setConversationId(null);
      setMessages([]);
      hasInitialized.current = false;
      isCreatingConversation.current = false;
    }
  }, [isOpen]);

  // Mesaj gönder
  const sendMessage = async () => {
    if (!inputMessage.trim() || !conversationId || loading) return;

    const currentUserId = getUserIdFromToken();
    if (!currentUserId) {
      notifications.show({
        title: "Hata",
        message: "Kullanıcı kimliği alınamadı",
        color: "red"
      });
      return;
    }

    const userMessage = inputMessage.trim();
    setInputMessage('');
    
    // Kullanıcı mesajını ekle
    setMessages(prev => [...prev, { 
      role: 'user', 
      text: userMessage, 
      timestamp: new Date().toISOString() 
    }]);
    
    setLoading(true);

    try {
      console.log('📤 Mesaj gönderiliyor:', { conversationId, message: userMessage });

      const response = await fetch(`${API_URL}/api/chat/messages`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ 
          userId: currentUserId, 
          conversationId, 
          message: userMessage
          // patientId yok - genel konuşma
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Error:', errorData);
        
        if (response.status === 401) {
          notifications.show({
            title: "Oturum Hatası",
            message: "Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.",
            color: "red"
          });
          setMessages(prev => prev.slice(0, -1));
          return;
        }

        if (response.status === 403) {
          notifications.show({
            title: "Erişim Hatası",
            message: "Bu konuşmaya erişim yetkiniz yok.",
            color: "red"
          });
          setMessages(prev => prev.slice(0, -1));
          return;
        }
        
        throw new Error(errorData.error || 'Mesaj gönderilemedi');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Mesaj gönderilemedi');
      }

      console.log('AI yanıtı alındı');
      
      // AI yanıtını ekle
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        text: data.text, 
        timestamp: data.timestamp 
      }]);

    } catch (error) {
      console.error('❌ Mesaj gönderme hatası:', error);
      notifications.show({ 
        title: "Hata", 
        message: error instanceof Error ? error.message : "Mesaj iletilemedi", 
        color: "red" 
      });
      
      // Kullanıcı mesajını geri al ve hata mesajı ekle
      setMessages(prev => {
        const withoutLastMessage = prev.slice(0, -1);
        return [...withoutLastMessage, { 
          role: 'assistant', 
          text: "Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.", 
          timestamp: new Date().toISOString() 
        }];
      });
    } finally {
      setLoading(false);
    }
  };

  // Enter ile mesaj gönder
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* FLOATING BUTTON */}
      <Box style={{ position: 'fixed', bottom: 30, right: 30, zIndex: 1000 }}>
        <Transition 
          mounted={!isOpen} 
          transition="slide-up" 
          duration={400} 
          timingFunction="ease"
        >
          {(styles) => (
            <Tooltip label="AI Asistan" position="left" withArrow>
              <Indicator 
                inline 
                size={16} 
                offset={7} 
                position="top-end" 
                color="green" 
                withBorder 
                processing
              >
                <ActionIcon
                  size={64}
                  radius="xl"
                  variant="gradient"
                  gradient={{ from: 'blue.6', to: 'cyan.6', deg: 45 }}
                  onClick={() => setIsOpen(true)}
                  style={{ 
                    ...styles, 
                    boxShadow: theme.shadows.xl,
                    transition: 'transform 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  <IconRobot size={32} stroke={1.5} />
                </ActionIcon>
              </Indicator>
            </Tooltip>
          )}
        </Transition>
      </Box>

      {/* CHAT WINDOW */}
      <Transition 
        mounted={isOpen} 
        transition="pop-bottom-right" 
        duration={300}
      >
        {(styles) => (
          <Paper
            shadow="2xl"
            radius="lg"
            withBorder
            style={{
              ...styles,
              position: 'fixed',
              bottom: 30,
              right: 30,
              width: rem(420),
              height: isMinimized ? rem(70) : rem(650),
              maxHeight: '90vh',
              zIndex: 1001,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              transition: 'height 0.3s ease, width 0.3s ease',
              border: `1px solid ${theme.colors.gray[2]}`,
            }}
          >
            {/* HEADER */}
            <Group
              px="md"
              py="sm"
              justify="space-between"
              style={{
                background: `linear-gradient(135deg, ${theme.colors.blue[7]} 0%, ${theme.colors.cyan[7]} 100%)`,
                cursor: isMinimized ? 'pointer' : 'default',
                userSelect: 'none'
              }}
              onClick={() => isMinimized && setIsMinimized(false)}
            >
              <Group gap="sm">
                <Avatar radius="xl" color="white" variant="white">
                  <IconBrain size={20} color={theme.colors.blue[7]} />
                </Avatar>
                <div>
                  <Text fw={700} size="sm" c="white">
                    AI Klinik Asistanı
                  </Text>
                  <Text size="xs" c="blue.1" style={{ opacity: 0.8 }}>
                    Çevrimiçi
                  </Text>
                </div>
              </Group>
              
              <Group gap={4}>
                <Tooltip label={isMinimized ? "Genişlet" : "Küçült"} position="left">
                  <ActionIcon 
                    variant="subtle" 
                    color="white" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setIsMinimized(!isMinimized); 
                    }}
                  >
                    {isMinimized ? <IconMaximize size={18} /> : <IconMinimize size={18} />}
                  </ActionIcon>
                </Tooltip>
                
                <Tooltip label="Kapat" position="left">
                  <ActionIcon 
                    variant="subtle" 
                    color="white" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setIsOpen(false); 
                    }}
                  >
                    <IconX size={18} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Group>

            {!isMinimized && (
              <>
                {/* MESSAGES AREA */}
                <ScrollArea 
                  style={{ flex: 1 }} 
                  viewportRef={viewport} 
                  p="md" 
                  bg="#fdfdfd"
                >
                  <Stack gap="lg">
                    {messages.length === 0 && !loading && (
                      <Stack align="center" mt={100} gap="xs" style={{ opacity: 0.5 }}>
                        <IconMessageDots size={48} stroke={1} />
                        <Text size="sm" ta="center" c="dimmed">
                          Hastalar, randevular ve tedaviler hakkında<br />
                          sorularınızı buraya yazabilirsiniz.
                        </Text>
                      </Stack>
                    )}

                    {messages.map((msg, idx) => (
                      <Group
                        key={idx}
                        align="flex-start"
                        justify={msg.role === 'user' ? 'flex-end' : 'flex-start'}
                        gap="xs"
                      >
                        {msg.role === 'assistant' && (
                          <Avatar size="sm" radius="xl" color="blue">
                            <IconRobot size={16} />
                          </Avatar>
                        )}
                        
                        <Paper
                          px="md"
                          py="sm"
                          radius="lg"
                          style={{
                            maxWidth: '80%',
                            backgroundColor: msg.role === 'user' 
                              ? theme.colors.blue[6] 
                              : theme.colors.gray[1],
                            color: msg.role === 'user' ? 'white' : 'inherit',
                            borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                            borderBottomLeftRadius: msg.role === 'assistant' ? 4 : 16,
                            boxShadow: theme.shadows.xs
                          }}
                        >
                          <Text 
                            size="sm" 
                            style={{ 
                              lineHeight: 1.5,
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word'
                            }}
                          >
                            {msg.text}
                          </Text>
                          
                          {msg.timestamp && (
                            <Text 
                              size="10px" 
                              c={msg.role === 'user' ? 'blue.1' : 'dimmed'}
                              mt={4}
                              style={{ opacity: 0.7 }}
                            >
                              {new Date(msg.timestamp).toLocaleTimeString('tr-TR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </Text>
                          )}
                        </Paper>

                        {msg.role === 'user' && (
                          <Avatar size="sm" radius="xl" color="blue">
                            <IconUser size={16} />
                          </Avatar>
                        )}
                      </Group>
                    ))}

                    {loading && (
                      <Group align="flex-start" gap="xs">
                        <Avatar size="sm" radius="xl" color="blue">
                          <IconRobot size={16} />
                        </Avatar>
                        <Paper 
                          px="md" 
                          py="sm" 
                          radius="lg" 
                          bg="gray.1"
                          style={{ boxShadow: theme.shadows.xs }}
                        >
                          <Group gap="xs">
                            <Loader size="xs" color="blue" />
                            <Text size="sm" c="dimmed">AI düşünüyor...</Text>
                          </Group>
                        </Paper>
                      </Group>
                    )}
                  </Stack>
                </ScrollArea>

                {/* INPUT AREA */}
                <Box 
                  p="md" 
                  bg="white" 
                  style={{ 
                    borderTop: `1px solid ${theme.colors.gray[2]}`,
                    boxShadow: theme.shadows.sm
                  }}
                >
                  <Group align="flex-end" gap="xs" wrap="nowrap">
                    <Textarea
                      placeholder="Sorunuzu buraya yazın..."
                      autosize
                      minRows={1}
                      maxRows={4}
                      style={{ flex: 1 }}
                      radius="md"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.currentTarget.value)}
                      onKeyDown={handleKeyDown}
                      disabled={loading || !conversationId}
                    />
                    
                    <ActionIcon 
                      size={38} 
                      radius="md" 
                      variant="filled" 
                      color="blue"
                      onClick={sendMessage}
                      disabled={!inputMessage.trim() || loading || !conversationId}
                      style={{
                        transition: 'transform 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        if (!loading && inputMessage.trim()) {
                          e.currentTarget.style.transform = 'scale(1.1)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      <IconSend size={20} />
                    </ActionIcon>
                  </Group>
                  
                  <Text size="10px" c="dimmed" mt={8} ta="center">
                    AI klinik verilerinizi analiz eder ve kararlarınızı destekler
                  </Text>
                </Box>
              </>
            )}
          </Paper>
        )}
      </Transition>
    </>
  );
};