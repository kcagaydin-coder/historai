import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Tabs,
  Paper,
  Avatar,
  Text,
  Group,
  Badge,
  ActionIcon,
  Button,
  Divider,
  Table,
  SimpleGrid,
  Stack,
  Modal,
  Textarea,
  Checkbox,
  FileInput,
  Box,
  Loader,
  Grid,
  Flex,
  Card,
  ScrollArea,
  Image,
  Accordion,
  TextInput,
  Progress,
  Center
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconEdit,
  IconTrash,
  IconUser,
  IconCalendarEvent,
  IconHeartPlus,
  IconNotes,
  IconFileInvoice,
  IconMessageCircle,
  IconArrowLeft,
  IconRobot,
  IconBrain,
  IconUpload,
  IconFileText,
  IconPhoto,
  IconCheck,
  IconX,
  IconMessage2,
  IconFile,
  IconFileAnalytics,
  IconDownload,
  IconMicroscope,
  IconEye,
  IconClock,
  IconCash,
  IconPlus,
} from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { patientService, Patient, PatientNote} from '../../services/patientService';
import { Appointment, getAllAppointments } from '../../services/appointmentService';
import api from '../../services/api';
import financeApiService, {Transaction} from '../../services/financeService';
import { prescriptionService, Prescription } from '../../services/prescriptionService';
import ModernPrescriptionDetailModal from '../Prescriptions/ModernPrescriptionDetailModal';
import { laboratoryService, LaboratoryRequest } from '../../services/laboratoryService';
import LaboratoryResultModal from '../Laboratory/LaboratoryResultModal';
import PatientNotesTimeline from './PatientActivityTimeline';
import CanvasComponent from '../../teeth3d/containers/canvas';
import { patientDocumentService, PatientDocument, UploadDocumentDTO } from '../../services/patientDocumentService';
import {AIChatModal} from '../AIChatModal';
import { useAuth } from '../../contexts/AuthContext';
import AnamnesisView from '../Anamnesis/AnamnesisView';


interface Treatment {
  id: number;
  patient_id: number;
  doctor_id: number;
  treatment_type_id: number;
  description: string;
  price: number;
  notes?: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  startDate?: string;
  start_date?: string;
  endDate?: string;
  end_date?: string;
  created_at: string;
  updated_at: string;
  patient?: { first_name: string; last_name: string };
  doctor?: { name: string };
  tooth_count?: number;
  tooth_number?: string;
  treatment_type?: { name: string; description?: string};
}

const getStatusBadge = (status: string) => {
  const statusMap: Record<string, { color: string; label: string }> = {
    completed: { color: 'green', label: 'Tamamlandı' },
    active: { color: 'blue', label: 'Devam Ediyor' },
    planned: { color: 'yellow', label: 'Planlandı' },
    cancelled: { color: 'red', label: 'İptal Edildi' },
    pending: { color: 'yellow', label: 'Beklemede' },
    sample_taken: { color: 'blue', label: 'Numune Alındı' },
    processing: { color: 'cyan', label: 'İşleniyor' }
  };
  const info = statusMap[status] || { color: 'gray', label: status };
  return <Badge color={info.color}>{info.label}</Badge>;
};

const PatientDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string | null>('info');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [finances, setfinances] = useState<Transaction[]>([]);
  const [loadingfinances, setLoadingfinances] = useState(false);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [loadingTreatments, setLoadingTreatments] = useState(false);
  const [canvasLoaded, setCanvasLoaded] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [documents, setDocuments] = useState<PatientDocument[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [opened, setOpened] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<PatientDocument | null>(null);
  const [docUrl, setDocUrl] = useState<string | null>(null);
  const [documentUrls, setDocumentUrls] = useState<Record<number, string>>({});
  const [loadingUrls, setLoadingUrls] = useState<Record<number, boolean>>({});

  const [aiResponses, setAiResponses] = useState<any[]>([]);
  
  // Yapay Zeka ile ilgili state'ler
  const [aiChatModalOpen, setAiChatModalOpen] = useState(false);
  const [aiConversations, setAiConversations] = useState<any[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [conversationMessages, setConversationMessages] = useState<any[]>([]);
  const [viewingConversation, setViewingConversation] = useState(false);
  
  // Belge yükleme state'i
  const [documentUploadOpen, setDocumentUploadOpen] = useState(false);
  const [newDocument, setNewDocument] = useState<File | null>(null);
  const [documentName, setDocumentName] = useState('');
  const [documentDescription, setDocumentDescription] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);

  // Notlar
  const [notes, setNotes] = useState<PatientNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  // Reçeteler
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loadingPrescriptions, setLoadingPrescriptions] = useState(false);
  const [detailModalOpened, setDetailModalOpened] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);

  // Laboratuvar
  const [laboratoryRequests, setLaboratoryRequests] = useState<LaboratoryRequest[]>([]);
  const [loadingLaboratory, setLoadingLaboratory] = useState(false);
  const [labResultModalOpen, setLabResultModalOpen] = useState(false);
  const [selectedLabRequestId, setSelectedLabRequestId] = useState<number | null>(null);


   // Tedavi Planları
   const [treatmentPlans, setTreatmentPlans] = useState<any[]>([]);
   const [loadingTreatmentPlans, setLoadingTreatmentPlans] = useState(false);
   const [canvasLoadedPlans, setCanvasLoadedPlans] = useState(false);

   const { user } = useAuth();
   const currentUserId = user?.id || 0;
 
   const formatDate = (dateString: string) => { 
    const date = new Date(dateString);
    return date.toLocaleString('tr-TR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit'
    }); 
  };

    // Hasta özel AI konuşmalarını getir
    const fetchAiConversations = async () => {
      if (!id) return;
      
      try {
        setLoadingConversations(true);
        const response = await api.get(`/chat/conversations/patient/${id}`);
        
        if (response.data.success) {
          // Benzersiz conversation'ları filtrele
          const uniqueConversations = response.data.data.reduce((acc: any[], current: any) => {
            const exists = acc.find(item => item.conversation_id === current.conversation_id);
            if (!exists) {
              acc.push(current);
            }
            return acc;
          }, []);
          
          console.log('✅ Benzersiz konuşmalar:', uniqueConversations.length);
          setAiConversations(uniqueConversations);
        }
      } catch (error) {
        console.error('❌ AI konuşmaları alınamadı:', error);
      } finally {
        setLoadingConversations(false);
      }
    };
    // Belirli bir konuşmanın mesajlarını getir
    const fetchConversationMessages = async (conversationId: string) => {
      try {
        const response = await api.get(`/chat/conversations/${conversationId}`);
        
        if (response.data.success) {
          setConversationMessages(response.data.data);
          setSelectedConversationId(conversationId);
          setViewingConversation(true);
        }
      } catch (error) {
        console.error('❌ Konuşma mesajları alınamadı:', error);
        notifications.show({
          title: 'Hata',
          message: 'Konuşma mesajları yüklenirken bir hata oluştu',
          color: 'red',
          icon: <IconX />
        });
      }
    };

  const fetchDocuments = async () => {
    if (!id) return;
    
    try {
      setLoadingDocuments(true);
      const data = await patientDocumentService.getByPatient(Number(id));
      setDocuments(data);
    } catch (error: any) {
      console.error('Belgeler yüklenirken hata:', error);
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Belgeler yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setLoadingDocuments(false);
    }
  };

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        setLoading(true);
        const data = await patientService.getPatientById(Number(id));
        setPatient(data);
      } catch (error) {
        console.error('Hasta verisi alınamadı:', error);
        notifications.show({
          title: 'Hata',
          message: 'Hasta bilgileri yüklenirken bir hata oluştu',
          color: 'red',
        });
      } finally {
        setLoading(false);
      }
    };
  
    const fetchAppointments = async () => {
      try {
        setLoadingAppointments(true);
        const allAppointments = await getAllAppointments();
        const patientAppointments = allAppointments.filter(
          (a) => a.patient_id === Number(id)
        );
        setAppointments(patientAppointments);
      } catch (error) {
        console.error('Randevular alınamadı:', error);
        notifications.show({
          title: 'Hata',
          message: 'Randevular alınamadı',
          color: 'red',
        });
      } finally {
        setLoadingAppointments(false);
      }
    };

    const fetchTreatments = async () => {
      try {
        setLoadingTreatments(true);
        
        // Tedavi tiplerini al
        const typesRes = await api.get('/treatments/types');
        const treatmentTypes = typesRes.data?.data || [];
        
        // Tedavi tiplerini ID'ye göre map'e dönüştür
        const typesMap = treatmentTypes.reduce((acc: any, type: any) => {
          acc[type.id] = type;
          return acc;
        }, {});
        
        // Tedavileri al
        const res = await api.get(`/treatments?patient_id=${id}`);
        const patientTreatments = (res.data?.data || []).filter(
          (treatment: Treatment) => treatment.patient_id === Number(id)
        );
    
        const enrichedTreatments = patientTreatments.map((treatment: any) => {
          const treatmentType = typesMap[treatment.treatment_type_id];
          
          return {
            ...treatment,
            startDate: treatment.startDate || treatment.start_date || treatment.created_at,
            endDate: treatment.endDate || treatment.end_date,
            patient: treatment.patient_first_name
              ? { first_name: treatment.patient_first_name, last_name: treatment.patient_last_name }
              : undefined,
            doctor: treatment.doctor_first_name
              ? { name: `${treatment.doctor_first_name} ${treatment.doctor_last_name}` }
              : undefined,
            treatment_type: {
              name: treatment.treatment_type_name || treatmentType?.name,
              description: treatmentType?.description || '-'
            },
            price: parseFloat(treatment.price),
          };
        });
    
        setTreatments(enrichedTreatments);
      } catch (error) {
        console.error('Tedaviler alınamadı', error);
        notifications.show({
          title: 'Hata',
          message: 'Tedaviler yüklenirken hata oluştu',
          color: 'red'
        });
      } finally {
        setLoadingTreatments(false);
      }
    };    

    const fetchFinances = async () => {
      try {
        setLoadingfinances(true);
        const response = await financeApiService.getAllTransactions();
        const allTransactions: any[] = response.data || [];
    
        const patientTransactions = allTransactions.filter(
          (t) => t.related_id === id || t.related_id === Number(id)
        ).map(t => ({
          ...t,
          amount: parseFloat(t.amount),
          status: t.status === 'tamamlandı' ? 'paid' : 'unpaid',
        }));
    
        setfinances(patientTransactions);
      } catch (error) {
        console.error('Ödemeler alınamadı:', error);
        notifications.show({
          title: 'Hata',
          message: 'Ödemeler yüklenirken hata oluştu',
          color: 'red',
        });
      } finally {
        setLoadingfinances(false);
      }
    };

    const fetchNotes = async () => {
      try {
        setLoadingNotes(true);
        const notesData = await patientService.getPatientNotes(Number(id));
        setNotes(notesData);
      } catch (error) {
        console.error('Notlar alınamadı:', error);
        notifications.show({
          title: 'Hata',
          message: 'Notlar yüklenirken hata oluştu',
          color: 'red',
        });
      } finally {
        setLoadingNotes(false);
      }
    };

    const fetchPrescriptions = async () => {
      try {
        setLoadingPrescriptions(true);
        if (!id) return;
        const data = await prescriptionService.getPrescriptionsByPatientId(Number(id));
        setPrescriptions(data);
      } catch (error) {
        console.error("Reçeteler alınamadı:", error);
      } finally {
        setLoadingPrescriptions(false);
      }
    };

    const fetchLaboratoryRequests = async () => {
      try {
        setLoadingLaboratory(true);
        if (!id) return;
        const data = await laboratoryService.getRequestsByPatient(Number(id));
        setLaboratoryRequests(data);
      } catch (error) {
        console.error("Laboratuvar istekleri alınamadı:", error);
        notifications.show({
          title: 'Hata',
          message: 'Laboratuvar istekleri yüklenirken hata oluştu',
          color: 'red',
        });
      } finally {
        setLoadingLaboratory(false);
      }
    };

    const fetchTreatmentPlans = async () => {
      try {
        setLoadingTreatmentPlans(true);
    
        // Tedavi tiplerini çek
        const typesRes = await api.get('/treatments/types');
        const treatmentTypes = typesRes.data?.data || [];
    
        const typesMap = treatmentTypes.reduce((acc: any, type: any) => {
          acc[type.id] = type.name;
          return acc;
        }, {});
    
        // Planları çek
        const res = await api.get(`/treatment-plans?patient_id=${id}`);
        const plans = res.data?.data || [];
    
        // Filtrele + tedavi adı ekle
        const enrichedPlans = plans
          .filter((p: any) => p.patient_id === Number(id))
          .map((p: any) => ({
            ...p,
            treatment_name: typesMap[p.treatment_type_id] || "Tedavi Belirtilmemiş"
          }));
    
        setTreatmentPlans(enrichedPlans);
    
      } catch (error) {
        console.error("Tedavi planları alınamadı:", error);
      } finally {
        setLoadingTreatmentPlans(false);
      }
    };

    fetchPatient();
    fetchAppointments();
    fetchTreatments();
    fetchFinances();
    fetchNotes();
    fetchPrescriptions();
    fetchLaboratoryRequests();
    fetchTreatmentPlans();
    fetchDocuments();
    fetchAiConversations();
  }, [id]);

  const loadDocumentUrl = async (document: PatientDocument) => {
    if (documentUrls[document.id]) return;
    
    try {
      setLoadingUrls(prev => ({ ...prev, [document.id]: true }));
      const url = await patientDocumentService.getUrl(document);
      setDocumentUrls(prev => ({ ...prev, [document.id]: url }));
    } catch (error) {
      console.error('Belge URL yüklenirken hata:', error);
    } finally {
      setLoadingUrls(prev => ({ ...prev, [document.id]: false }));
    }
  };  

  useEffect(() => {
    documents.forEach(doc => {
      if (!documentUrls[doc.id] && !loadingUrls[doc.id]) {
        loadDocumentUrl(doc);
      }
    });
  }, [documents]);
  
  if (loading) {
    return <Text>Yükleniyor...</Text>;
  }

  if (!patient) {
    return <Text>Hasta bulunamadı</Text>;
  }

  const handleEditPatient = () => {
    navigate(`/patients/edit/${id}`);
  };

  const handleDeletePatient = async () => {
    if (!patient) return;
    try {
      setDeleting(true);
      await patientService.deletePatient(patient.id);
      notifications.show({
        title: 'Başarılı',
        message: 'Hasta başarıyla silindi',
        color: 'green',
        icon: <IconCheck />
      });
      navigate('/patients');
    } catch (error) {
      console.error('Hasta silinirken hata oluştu:', error);
      notifications.show({
        title: 'Hata',
        message: 'Hasta silinirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setDeleting(false);
      setDeleteModalOpen(false);
    }
  };
  
  const handleCreateAppointment = () => {
    navigate('/appointments/new', { state: { 
      patientId: patient.id, 
      patientName: `${patient.first_name} ${patient.last_name}` 
    }});
  };

  const handleCreatePrescriptions = () => {
    navigate('/prescriptions/create', { state: { 
      patientId: patient.id,
      patientName: `${patient.first_name} ${patient.last_name}`
    }});
  };
  
  const handleDocumentUpload = async () => {
    if (!newDocument) {
      notifications.show({
        title: 'Hata',
        message: 'Lütfen bir belge seçin',
        color: 'red',
        icon: <IconX />
      });
      return;
    }
    
    if (!documentName.trim()) {
      notifications.show({
        title: 'Hata',
        message: 'Lütfen belge için bir isim girin',
        color: 'red',
        icon: <IconX />
      });
      return;
    }
    
    try {
      setUploadLoading(true);
      
      const uploadData: UploadDocumentDTO = {
        patient_id: Number(id),
        name: documentName,
        description: documentDescription,
        file: newDocument
      };
      
      await patientDocumentService.upload(uploadData);
      
      notifications.show({
        title: 'Başarılı',
        message: 'Belge başarıyla yüklendi',
        color: 'green',
        icon: <IconCheck />
      });
      
      setDocumentUploadOpen(false);
      setNewDocument(null);
      setDocumentName('');
      setDocumentDescription('');
      
      // Belgeleri yeniden yükle
      await fetchDocuments();
    } catch (error: any) {
      console.error('Belge yüklenirken hata:', error);
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Belge yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDocumentDelete = async (documentId: number) => {
    if (!window.confirm('Bu belgeyi silmek istediğinizden emin misiniz?')) {
      return;
    }
    
    try {
      await patientDocumentService.delete(documentId);
      
      notifications.show({
        title: 'Başarılı',
        message: 'Belge başarıyla silindi',
        color: 'green',
        icon: <IconCheck />
      });
      
      await fetchDocuments();
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Belge silinirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    }
  };
  
  const handleDocumentView = async (document: PatientDocument) => {
    try {
      setSelectedDocument(document); // Dokuman bilgisini sakla
      const url = await patientDocumentService.getUrl(document);
      setDocUrl(url);
      setOpened(true);
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Belge görüntülenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    }
  };
  
  const handleDocumentDownload = async (document: PatientDocument) => {
    try {
      const blob = await patientDocumentService.download(document.id);
      const url = window.URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.name;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      notifications.show({
        title: 'Başarılı',
        message: 'Belge indiriliyor',
        color: 'green',
        icon: <IconCheck />
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Belge indirilirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    }
  };
  
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      notifications.show({
        title: 'Hata',
        message: 'Lütfen not içeriği girin',
        color: 'red',
        icon: <IconX />
      });
      return;
    }

    try {
      setAddingNote(true);
      const newNoteObj = await patientService.addPatientNote(Number(id), newNote.trim());
      
      setNotes([newNoteObj, ...notes]);
      
      setNoteModalOpen(false);
      setNewNote('');
      
      notifications.show({
        title: 'Başarılı',
        message: 'Not başarıyla eklendi',
        color: 'green',
        icon: <IconCheck />
      });
    } catch (error) {
      console.error('Not eklenirken hata oluştu:', error);
      notifications.show({
        title: 'Hata',
        message: error instanceof Error ? error.message : 'Not eklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setAddingNote(false);
    }
  };

  const handleViewLabResults = (requestId: number) => {
    setSelectedLabRequestId(requestId);
    setLabResultModalOpen(true);
  };

  const refreshLaboratoryRequests = async () => {
    try {
      if (!id) return;
      const data = await laboratoryService.getRequestsByPatient(Number(id));
      setLaboratoryRequests(data);
    } catch (error) {
      console.error("Laboratuvar istekleri güncellenemedi:", error);
    }
  };

  const getTreatmentsByTooth = () => {
    const grouped: Record<string, Treatment[]> = {};
    
    treatments.forEach(treatment => {
      if (treatment.tooth_number) {
        const toothNumbers = treatment.tooth_number.split(',').map(n => n.trim());
        toothNumbers.forEach(toothNum => {
          if (!grouped[toothNum]) {
            grouped[toothNum] = [];
          }
          grouped[toothNum].push(treatment);
        });
      }
    });
    
    return grouped;
  };
  
  const treatmentsByTooth = getTreatmentsByTooth();
  
  // Tedavi yapılan dişleri highlight için format
  const getHighlightedTeeth = () => {
    return Object.keys(treatmentsByTooth).map(num => `Tooth_${num}_Position`);
  };
  
  // Tedavi verilerini Canvas için hazırla
  const getTreatmentDataForCanvas = () => {
    const treatmentData: Record<string, string[]> = {};
    
    Object.entries(treatmentsByTooth).forEach(([toothNum, toothTreatments]) => {
      const toothName = `Tooth_${toothNum}_Position`;
      const treatmentTypes = toothTreatments.map(t => t.treatment_type?.name || 'Base');
      
      console.log(`📊 Diş ${toothNum}:`, treatmentTypes);
      treatmentData[toothName] = treatmentTypes;
    });
    
    console.log('🎯 Canvas için hazırlanan tedavi datası:', treatmentData);
    return treatmentData;
  };

  // Tedavi Planları için fonksiyonlar
  const getTreatmentPlansByTooth = () => {
    const grouped: Record<string, any[]> = {};
    
    console.log('🔍 Tedavi Planları Gruplama:', {
      totalPlans: treatmentPlans.length,
      plans: treatmentPlans
    });
    
    treatmentPlans.forEach(plan => {
      if (plan.tooth_number) {
        const toothNumbers = plan.tooth_number.split(',').map((n: string) => n.trim());
        console.log('🦷 Plan işleniyor:', plan.treatment_name, 'Dişler:', toothNumbers);
        
        toothNumbers.forEach((toothNum: string) => {
          if (!grouped[toothNum]) {
            grouped[toothNum] = [];
          }
          grouped[toothNum].push(plan);
        });
      }
    });
    
    console.log('📊 Gruplanan planlar:', grouped);
    return grouped;
  };

  const treatmentPlansByTooth = getTreatmentPlansByTooth();

  const getHighlightedTeethPlans = () => {
    return Object.keys(treatmentPlansByTooth).map(num => `Tooth_${num}_Position`);
  };

  const getTreatmentDataForCanvasPlans = () => {
    const treatmentData: Record<string, string[]> = {};
    
    Object.entries(treatmentPlansByTooth).forEach(([toothNum, plans]) => {
      const toothName = `Tooth_${toothNum}_Position`;
      
      // Her plan için tedavi tipini al ve normalize et
      const treatmentTypes = plans.map((p: any) => {
        const rawName = p.treatment_name || 'Base';
        
        // Tedavi tipini normalize et (Türkçe isimler -> Model isimleri)
        const typeMap: Record<string, string> = {
          'Kanal Tedavisi': 'RootCanal',
          'Dolgu': 'Filling',
          'İmplant': 'ImplantTop',
          'Beyazlatma': 'Veneer',
          'Protez': 'CrownBase',
          'Ortodonti': 'BracerBase',
          'Bracer Base': 'BracerBase',
          'Crown Base': 'CrownBase',
          'Root Canal': 'RootCanal',
          'Filling': 'Filling',
          'ImplantTop': 'ImplantTop',
          'Veneer': 'Veneer',
          'RootCanal': 'RootCanal',
          'BracerBase': 'BracerBase',
          'CrownBase': 'CrownBase'
        };
        
        return typeMap[rawName] || rawName;
      });
      
      console.log(`📊 Plan - Diş ${toothNum}:`, plans.map((p: any) => p.treatment_name), '→', treatmentTypes);
      treatmentData[toothName] = treatmentTypes;
    });
    
    console.log('🎯 Canvas için hazırlanan plan datası:', treatmentData);
    return treatmentData;
  };

  const cellStyle = { borderBottom: '1px solid #e0e0e0', padding: '12px 16px' };

  return (
    <Container size="xl" px="xs">
      <Group justify="space-between" mb="md">
        <Group>
          <ActionIcon variant="subtle" onClick={() => navigate('/patients')}>
            <IconArrowLeft size={18} />
          </ActionIcon>
          <Title order={2}>Hasta Detayları</Title>
        </Group>
        <Group>
          <Button 
            onClick={() => setAiChatModalOpen(true)}
            leftSection={<IconBrain size={16} />}
          >
            Yeni Yapay Zeka Görüşü
          </Button>

          <Button
            leftSection={<IconEdit size={16} />}
            component={Link}
            to={`/patients/${patient.id}/edit`}
          >
            Düzenle
          </Button>
          <Button 
            color="red" 
            leftSection={<IconTrash size={18} />} 
            onClick={() => setDeleteModalOpen(true)}
          >
            Sil
          </Button>
        </Group>
      </Group>

      <Paper withBorder p="md">
        <Text fw={500} size="lg" mb="md">Kişisel Bilgiler</Text>
        <Stack gap="xs">
          <Group>
            <Text fw={500} size="sm" w={120}>Ad Soyad:</Text>
            <Text>{patient.first_name} {patient.last_name}</Text>
          </Group>
          <Group>
            <Text fw={500} size="sm" w={120}>T.C. Kimlik Numarası</Text>
            <Text>{patient.identity_number}</Text>
          </Group>
          <Group>
            <Text fw={500} size="sm" w={120}>E-posta:</Text>
            <Text>{patient.email}</Text>
          </Group>
          <Group>
            <Text fw={500} size="sm" w={120}>Telefon:</Text>
            <Text>{patient.phone_number}</Text>
          </Group>
          <Group>
            <Text fw={500} size="sm" w={120}>Doğum Tarihi:</Text>
            <Text>{patient.birth_date ? new Date(patient.birth_date).toLocaleDateString('tr-TR') : '-'}</Text>
          </Group>
          <Group align="flex-start">
            <Text fw={500} size="sm" w={120}>Adres:</Text>
            <Text>{patient.contact_info?.home_address || '-'}</Text>
          </Group>
        </Stack>
      </Paper>

      <Tabs value={activeTab} onChange={setActiveTab}>
      <Tabs.List
        style={{
          padding: "8px",
          gap: 6,
        }}
      >
        <Tabs.Tab value="info" leftSection={<IconUser size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Hasta Bilgileri
        </Tabs.Tab>

        <Tabs.Tab value="appointments" leftSection={<IconCalendarEvent size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Randevular
        </Tabs.Tab>

        <Tabs.Tab value="treatments" leftSection={<IconHeartPlus size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Tedaviler
        </Tabs.Tab>

        <Tabs.Tab value="treatment-plans" leftSection={<IconCalendarEvent size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Tedavi Planlaması
        </Tabs.Tab>

        <Tabs.Tab value="payments" leftSection={<IconFileInvoice size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Ödemeler
        </Tabs.Tab>

        <Tabs.Tab value="laboratory" leftSection={<IconMicroscope size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Laboratuvar
        </Tabs.Tab>

        <Tabs.Tab value="documents" leftSection={<IconFileText size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Belgeler
        </Tabs.Tab>

        <Tabs.Tab value="ai" leftSection={<IconBrain size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Yapay Zeka Görüşleri
        </Tabs.Tab>

        <Tabs.Tab value="notes" leftSection={<IconNotes size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Notlar
        </Tabs.Tab>

        <Tabs.Tab value="prescriptions" leftSection={<IconFileAnalytics size={14} />} style={{ padding: "6px 10px", fontSize: 14 }}>
          Reçeteler
        </Tabs.Tab>
        <Tabs.Tab value="anamnesis" leftSection={<IconFileText size={14} />}>
          Anamnez
        </Tabs.Tab>
      </Tabs.List>

        <Tabs.Panel value="info" pt="md">
          <Paper withBorder p="lg">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl">
              <div>
                <Text fw={500} size="lg" mb="md">Kişisel Bilgiler</Text>
                <Stack gap="xs">
                  <Group>
                    <Text fw={500} size="sm" w={120}>Ad Soyad:</Text>
                    <Text>
                      {patient.first_name} {patient.last_name} 
                      {patient.title ? ` (${patient.title})` : ''}
                    </Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>T.C. Kimlik Numarası:</Text>
                    <Text>{patient.identity_number}</Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>E-posta:</Text>
                    <Text>{patient.email}</Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>Telefon:</Text>
                    <Text>{patient.phone_number}</Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>Doğum Tarihi:</Text>
                    <Text>{new Date(patient.birth_date).toLocaleDateString('tr-TR')}</Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>Adres:</Text>
                    <Text>{patient.contact_info?.home_address}</Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>Cinsiyet:</Text>
                    <Text>
                      {patient.gender === "male" ? "Erkek" : patient.gender === "female" ? "Kadın" : "Diğer"}
                    </Text>
                  </Group>
                  {patient.how_found === 'gecenHasta' && patient.referred_by_patient_id && (
                  <Group align="flex-start">
                    <Text fw={500} size="sm" w={120}>Öneren Hasta:</Text>
                    <Text>
                      {patient.referred_by_patient?.first_name} {patient.referred_by_patient?.last_name}
                      {patient.referred_by_patient?.identity_number && ` (${patient.referred_by_patient.identity_number})`}
                    </Text>
                  </Group>
                )}
                </Stack>
              </div>

              <div>
                <Text fw={500} size="lg" mb="md">Sağlık Bilgileri</Text>
                <Stack gap="xs">
                  {patient.anamnesis?.dental_complaint && (
                    <Group align="flex-start">
                      <Text fw={500} size="sm" w={120}>Dental Şikayet:</Text>
                      <Text style={{ flex: 1 }}>{patient.anamnesis.dental_complaint}</Text>
                    </Group>
                  )}
                  <Group align="flex-start">
                    <Text fw={500} size="sm" w={120}>Şu Anki İlaç Kullanımı:</Text>
                    <Text>{patient.anamnesis?.current_medication || '-'}</Text>
                  </Group>
                  <Group align="flex-start">
                    <Text fw={500} size="sm" w={120}>Alerjiler:</Text>
                    <Text>{patient.anamnesis?.allergy_details || '-'}</Text>
                  </Group>
                  <Group align="flex-start">
                    <Text fw={500} size="sm" w={120}>Kronik Hastalıklar:</Text>
                    <Text>{patient.anamnesis?.disease_details || '-'}</Text>
                  </Group>
                  <Group align="flex-start">
                    <Text fw={500} size="sm" w={120}>Kötü Alışkanlıklar:</Text>
                    <Text>{patient.anamnesis?.bad_habits || '-'}</Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>Son Ziyaret:</Text>
                    <Text>
                      Dr.{patient.anamnesis?.previous_dentist || patient.anamnesis?.last_dental_visit
                        ? `${patient.anamnesis?.previous_dentist ?? ''}${patient.anamnesis?.previous_dentist && patient.anamnesis?.last_dental_visit ? ' – ' : ''}${patient.anamnesis?.last_dental_visit ? new Date(patient.anamnesis.last_dental_visit).toLocaleDateString('tr-TR') : ''}`
                        : '-'
                      }
                    </Text>
                  </Group>
                  {patient.anamnesis?.previoustreatments && (
                  <Group mt="xs">
                    <Text fw={500} size="sm" w={120}>Önceki İşlemler:</Text>
                    <Text>{patient.anamnesis.previoustreatments}</Text>
                  </Group>
                )}
                </Stack>
              </div>

              <div>
                <Text fw={500} size="lg" mb="md">Sigorta Bilgileri</Text>
                <Stack gap="xs">
                  <Group align="flex-start">
                    <Text fw={500} size="sm" w={120}>Sigorta Sağlayıcı:</Text>
                    <Text>{patient.insurance_provider || '-'}</Text>
                  </Group>
                  <Group>
                    <Text fw={500} size="sm" w={120}>Sigorta Numarası:</Text>
                    <Text>{patient.insurance_number || '-'}</Text>
                  </Group>
                </Stack>
              </div>
            </SimpleGrid>
          </Paper>
        </Tabs.Panel>

        <Tabs.Panel value="appointments" pt="md">
          <Group justify="space-between" mb="md">
            <Title order={3}>Randevular</Title>
            <Button onClick={handleCreateAppointment} leftSection={<IconCalendarEvent size={16} />}>
              Yeni Randevu
            </Button>
          </Group>

          {loadingAppointments ? (
            <Loader />
          ) : appointments.length === 0 ? (
            <Text>Bu hasta için henüz randevu bulunmamaktadır.</Text>
          ) : (
            <Paper withBorder p="md">
              <Table striped highlightOnHover verticalSpacing="md" horizontalSpacing="md" style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr style={{ textAlign: 'left' }}>
                    <th style={cellStyle}>Tarih & Saat</th>
                    <th style={cellStyle}>Doktor</th>
                    <th style={cellStyle}>Tedavi Çeşidi</th>
                    <th style={cellStyle}>Diş Bilgisi</th>
                    <th style={cellStyle}>Süre</th>
                    <th style={cellStyle}>Kooperasyon Düzeyi</th>
                    <th style={cellStyle}>Durum</th>
                    <th style={cellStyle}>Not</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appointment) => (
                    <tr key={appointment.id} style={{ height: '50px' }}>
                      <td style={cellStyle}>{formatDate(appointment.appointment_date)}</td>
                      <td style={cellStyle}>Dr. {appointment.doctor_first_name} {appointment.doctor_last_name}</td>
                      <td style={cellStyle}>{appointment.appointment_type}</td>
                      <td style={cellStyle}>
                        {appointment.tooth_count ? `${appointment.tooth_count} adet (${appointment.tooth_number})` : '-'}
                      </td>
                      <td style={cellStyle}>{appointment.duration}</td>
                      <td style={cellStyle}>
                        {appointment.patient_condition === 'easy' ? 'Kolay' :
                        appointment.patient_condition === 'medium' ? 'Orta' :
                        appointment.patient_condition === 'hard' ? 'Zor' :
                        appointment.patient_condition || '-'}
                      </td>
                      <td style={cellStyle}>
                        <Badge
                          color={
                            appointment.status === 'scheduled' ? 'blue' :
                            appointment.status === 'confirmed' ? 'green' :
                            appointment.status === 'waiting' ? 'orange' :
                            appointment.status === 'completed' ? 'green' :
                            appointment.status === 'cancelled' ? 'red' :
                            appointment.status === 'no-show' ? 'gray' :
                            'gray'
                          }
                          size="lg"
                          variant="filled"
                        >
                          {appointment.status === 'scheduled' ? 'Planlandı' :
                          appointment.status === 'confirmed' ? 'Onaylandı' :
                          appointment.status === 'waiting' ? 'Beklemede' :
                          appointment.status === 'completed' ? 'Tamamlandı' :
                          appointment.status === 'cancelled' ? 'İptal Edildi' :
                          appointment.status === 'no-show' ? 'Gelmedi' :
                          appointment.status}
                        </Badge>
                      </td>
                      <td style={cellStyle}>{appointment.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Paper>
          )}
        </Tabs.Panel>
        <Tabs.Panel value="treatments" pt="md">
          <Stack gap="lg">
            <Group justify="space-between">
              <Title order={3}>Tedaviler</Title>
              <Badge size="lg" variant="light" color="blue">
                {treatments.length} Tedavi Kaydı
              </Badge>
            </Group>

            {loadingTreatments ? (
              <Paper withBorder p="xl" style={{ textAlign: 'center' }}>
                <Loader size="lg" />
                <Text mt="md" c="dimmed">Tedaviler yükleniyor...</Text>
              </Paper>
            ) : treatments.length === 0 ? (
              <Paper withBorder p="xl" style={{ textAlign: 'center' }}>
                <IconHeartPlus size={48} color="gray" style={{ marginBottom: 16 }} />
                <Text size="lg" fw={500} mb="xs">Henüz Tedavi Kaydı Yok</Text>
                <Text size="sm" c="dimmed">Bu hasta için henüz tedavi bulunmamaktadır.</Text>
              </Paper>
            ) : (
              <>
                {/* 3D DİŞ MODELİ - TEDAVİ TİPLERİYLE */}
                <Paper withBorder p="md" radius="md">
                  <Title order={4} mb="md">3D Diş Modeli - Tedavi Görselleştirmesi</Title>
                  <Box style={{ 
                    height: '500px', 
                    position: 'relative', 
                    background: '#2c2c2c', 
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}>
                    {!canvasLoaded && (
                      <Box style={{ 
                        position: 'absolute', 
                        top: '50%', 
                        left: '50%', 
                        transform: 'translate(-50%, -50%)',
                        textAlign: 'center',
                        zIndex: 10
                      }}>
                        <Loader size="lg" />
                        <Text mt="md" c="white">3D Model Yükleniyor...</Text>
                      </Box>
                    )}
                    <CanvasComponent
                      pageKey="canvas"
                      completedLoad={() => setCanvasLoaded(true)}
                      highlightedTeeth={getHighlightedTeeth()}
                      treatmentData={getTreatmentDataForCanvas()}
                      readOnly={true}
                    />
                  </Box>
                </Paper>

                {/* DETAYLI TEDAVİ TABLOSU */}
                <Paper withBorder p="md" radius="md">
                  <Title order={4} mb="md">Tüm Tedavi Kayıtları</Title>
                  <Table striped highlightOnHover verticalSpacing="md" horizontalSpacing="md" style={{ borderCollapse: 'collapse', width: '100%' }}>
                    <thead>
                      <tr style={{ textAlign: 'left' }}>
                        <th style={cellStyle}>Tarih</th>
                        <th style={cellStyle}>Doktor</th>
                        <th style={cellStyle}>Tedavi Çeşidi</th>
                        <th style={cellStyle}>Diş Bilgileri</th>
                        <th style={cellStyle}>Durum</th>
                        <th style={cellStyle}>Ücret</th>
                        <th style={cellStyle}>Açıklama</th>
                      </tr>
                    </thead>
                    <tbody>
                      {treatments.map((treatment) => (
                        <tr key={treatment.id} style={{ height: '50px' }}>
                          <td style={cellStyle}>
                            {new Date(treatment.start_date || treatment.created_at).toLocaleDateString('tr-TR')}
                          </td>
                          <td style={cellStyle}>
                            {treatment.doctor?.name || `Doktor #${treatment.doctor_id}`}
                          </td>
                          <td style={cellStyle}>
                            <Group gap="xs">
                              <Badge 
                                size="sm" 
                                variant="light" 
                                color={
                                  treatment.treatment_type?.name?.includes('Kanal') ? 'red' :
                                  treatment.treatment_type?.name?.includes('İmplant') ? 'grey' :
                                  treatment.treatment_type?.name?.includes('Dolgu') ? 'blue' :
                                  treatment.treatment_type?.name?.includes('Beyazlatma') ? 'yellow' :
                                  treatment.treatment_type?.name?.includes('Ortodonti') ? 'orange' :
                                  'gray'
                                }
                              >
                                {treatment.treatment_type?.name || treatment.description || 'Tedavi Bilgisi Eksik'}
                              </Badge>
                            </Group>
                          </td>
                          <td style={cellStyle}>
                            {treatment.tooth_number ? (
                              <Group gap="xs">
                                <Badge size="sm" color="green">
                                  #{treatment.tooth_number}
                                </Badge>
                                {treatment.tooth_count && (
                                  <Text size="xs" c="dimmed">
                                    ({treatment.tooth_count} adet)
                                  </Text>
                                )}
                              </Group>
                            ) : (
                              <Text size="sm" c="dimmed">-</Text>
                            )}
                          </td>
                          <td style={cellStyle}>{getStatusBadge(treatment.status)}</td>
                          <td style={cellStyle}>
                            <Text fw={600} c="blue">
                              {treatment.price ? new Intl.NumberFormat('tr-TR', { 
                                style: 'currency', 
                                currency: 'TRY' 
                              }).format(treatment.price) : '-'}
                            </Text>
                          </td>
                          <td style={cellStyle}>
                            <Text size="sm" lineClamp={2}>
                              {treatment.treatment_type?.description || treatment.notes || '-'}
                            </Text>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Paper>

                {/* İSTATİSTİKLER */}
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
                  <Paper withBorder p="md" radius="md">
                    <Group gap="xs" mb="xs">
                      <IconHeartPlus size={20} color="green" />
                      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                        Tamamlanan
                      </Text>
                    </Group>
                    <Text size="xl" fw={700} c="green">
                      {treatments.filter(t => t.status === 'completed').length}
                    </Text>
                    <Progress 
                      value={(treatments.filter(t => t.status === 'completed').length / treatments.length) * 100} 
                      color="green" 
                      size="sm" 
                      mt="xs"
                    />
                  </Paper>

                  <Paper withBorder p="md" radius="md">
                    <Group gap="xs" mb="xs">
                      <IconClock size={20} color="blue" />
                      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                        Devam Eden
                      </Text>
                    </Group>
                    <Text size="xl" fw={700} c="blue">
                      {treatments.filter(t => t.status === 'active').length}
                    </Text>
                    <Progress 
                      value={(treatments.filter(t => t.status === 'active').length / treatments.length) * 100} 
                      color="blue" 
                      size="sm" 
                      mt="xs"
                    />
                  </Paper>

                  <Paper withBorder p="md" radius="md">
                    <Group gap="xs" mb="xs">
                      <IconCalendarEvent size={20} color="orange" />
                      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                        Planlanmış
                      </Text>
                    </Group>
                    <Text size="xl" fw={700} c="orange">
                      {treatments.filter(t => t.status === 'planned').length}
                    </Text>
                    <Progress 
                      value={(treatments.filter(t => t.status === 'planned').length / treatments.length) * 100} 
                      color="orange" 
                      size="sm" 
                      mt="xs"
                    />
                  </Paper>

                  <Paper withBorder p="md" radius="md">
                    <Group gap="xs" mb="xs">
                      <IconCash size={20} color="cyan" />
                      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                        Toplam Tutar
                      </Text>
                    </Group>
                    <Text size="xl" fw={700} c="cyan">
                      {new Intl.NumberFormat('tr-TR', { 
                        style: 'currency', 
                        currency: 'TRY',
                        maximumFractionDigits: 0
                      }).format(treatments.reduce((sum, t) => sum + (t.price || 0), 0))}
                    </Text>
                  </Paper>
                </SimpleGrid>
              </>
            )}
          </Stack>
        </Tabs.Panel>
        
        <Tabs.Panel value="treatment-plans" pt="md">
          <Stack gap="lg">
            <Group justify="space-between">
              <Title order={3}>Tedavi Planlaması</Title>
              <Group>
                <Badge size="lg" variant="light" color="orange">
                  {treatmentPlans.length} Plan
                </Badge>
                <Button
                  leftSection={<IconPlus size={16} />}
                  onClick={() => navigate('/treatmentPlan')}
                >
                  Yeni Plan Oluştur
                </Button>
              </Group>
            </Group>

            {loadingTreatmentPlans ? (
              <Paper withBorder p="xl" style={{ textAlign: 'center' }}>
                <Loader size="lg" />
                <Text mt="md" c="dimmed">Tedavi planları yükleniyor...</Text>
              </Paper>
            ) : treatmentPlans.length === 0 ? (
              <Paper withBorder p="xl" style={{ textAlign: 'center' }}>
                <IconCalendarEvent size={48} color="gray" style={{ marginBottom: 16 }} />
                <Text size="lg" fw={500} mb="xs">Henüz Tedavi Planı Yok</Text>
                <Text size="sm" c="dimmed" mb="md">Bu hasta için henüz tedavi planı oluşturulmamış.</Text>
                <Button
                  leftSection={<IconPlus size={16} />}
                  onClick={() => navigate('/treatment-plans')}
                >
                  İlk Planı Oluştur
                </Button>
              </Paper>
            ) : (
              <>
                {/* 3D DİŞ MODELİ - TEDAVİ PLANLARI */}
                <Paper withBorder p="md" radius="md">
                  <Title order={4} mb="md">3D Diş Modeli - Planlanmış Tedaviler</Title>
                  <Box style={{ 
                    height: '500px', 
                    position: 'relative', 
                    background: '#2c2c2c', 
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}>
                    {!canvasLoadedPlans && (
                      <Box style={{ 
                        position: 'absolute', 
                        top: '50%', 
                        left: '50%', 
                        transform: 'translate(-50%, -50%)',
                        textAlign: 'center',
                        zIndex: 10
                      }}>
                        <Loader size="lg" />
                        <Text mt="md" c="white">3D Model Yükleniyor...</Text>
                      </Box>
                    )}
                    <CanvasComponent
                      pageKey="canvas-plans"
                      completedLoad={() => setCanvasLoadedPlans(true)}
                      highlightedTeeth={getHighlightedTeethPlans()}
                      treatmentData={getTreatmentDataForCanvasPlans()}
                      readOnly={true}
                    />
                  </Box>
                </Paper>

                {/* PLANLAR TABLOSU */}
                <Paper withBorder p="md" radius="md">
                  <Title order={4} mb="md">Tüm Tedavi Planları</Title>
                  <Table striped highlightOnHover verticalSpacing="md" horizontalSpacing="md" style={{ borderCollapse: 'collapse', width: '100%' }}>
                    <thead>
                      <tr style={{ textAlign: 'left' }}>
                        <th style={cellStyle}>Plan Tarihi</th>
                        <th style={cellStyle}>Tedavi Çeşidi</th>
                        <th style={cellStyle}>Diş Bilgileri</th>
                        <th style={cellStyle}>Durum</th>
                        <th style={cellStyle}>Fiyat</th>
                        <th style={cellStyle}>Notlar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {treatmentPlans.map((plan) => (
                        <tr key={plan.id} style={{ height: '50px' }}>
                          <td style={cellStyle}>
                            {new Date(plan.treatment_date).toLocaleDateString('tr-TR')}
                          </td>
                          <td style={cellStyle}>
                            <Group gap="xs">
                              <Badge 
                                size="sm" 
                                variant="light" 
                                                                color={
                                  plan.treatment_name?.includes('Kanal') ? 'red' :
                                  plan.treatment_name?.includes('İmplant') ? 'grey' :
                                  plan.treatment_name?.includes('Dolgu') ? 'blue' :
                                  plan.treatment_name?.includes('Beyazlatma') ? 'yellow' :
                                  plan.treatment_name?.includes('Ortodonti') ? 'orange' :
                                  'gray'
                                }
                              
                              >
                                {plan.treatment_name || 'Plan'}
                              </Badge>
                            </Group>
                          </td>
                          <td style={cellStyle}>
                            {plan.tooth_number ? (
                              <Group gap="xs">
                                <Badge size="sm" color="blue">
                                  #{plan.tooth_number}
                                </Badge>
                              </Group>
                            ) : (
                              <Text size="sm" c="dimmed">-</Text>
                            )}
                          </td>
                          <td style={cellStyle}>
                            <Badge
                              color={
                                plan.status === 'planned' ? 'blue' :
                                plan.status === 'in_progress' ? 'yellow' :
                                plan.status === 'completed' ? 'green' :
                                'gray'
                              }
                            >
                              {plan.status === 'planned' ? 'Planlandı' :
                               plan.status === 'in_progress' ? 'Onaylandı' :
                               plan.status === 'completed' ? 'Tamamlandı' :
                               plan.status}
                            </Badge>
                          </td>
                          <td style={cellStyle}>
                            <Text fw={600} c="orange">
                              {plan.final_price ? new Intl.NumberFormat('tr-TR', { 
                                style: 'currency', 
                                currency: 'TRY' 
                              }).format(plan.final_price) : '-'}
                            </Text>
                          </td>
                          <td style={cellStyle}>
                            <Text size="sm" lineClamp={2}>
                              {plan.notes || '-'}
                            </Text>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Paper>

                {/* İSTATİSTİKLER */}
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                  <Paper withBorder p="md" radius="md">
                    <Group gap="xs" mb="xs">
                      <IconCalendarEvent size={20} color="blue" />
                      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                        Planlanmış
                      </Text>
                    </Group>
                    <Text size="xl" fw={700} c="blue">
                      {treatmentPlans.filter(p => p.status === 'planned').length}
                    </Text>
                    <Progress 
                      value={(treatmentPlans.filter(p => p.status === 'planned').length / treatmentPlans.length) * 100} 
                      color="blue" 
                      size="sm" 
                      mt="xs"
                    />
                  </Paper>

                  <Paper withBorder p="md" radius="md">
                    <Group gap="xs" mb="xs">
                      <IconCheck size={20} color="yellow" />
                      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                        Onaylanmış
                      </Text>
                    </Group>
                    <Text size="xl" fw={700} c="yellow">
                      {treatmentPlans.filter(p => p.status === 'in_progress').length}
                    </Text>
                    <Progress 
                      value={(treatmentPlans.filter(p => p.status === 'in_progress').length / treatmentPlans.length) * 100} 
                      color="yellow" 
                      size="sm" 
                      mt="xs"
                    />
                  </Paper>

                  <Paper withBorder p="md" radius="md">
                    <Group gap="xs" mb="xs">
                      <IconCash size={20} color="orange" />
                      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                        Toplam Tutar
                      </Text>
                    </Group>
                    <Text size="xl" fw={700} c="orange">
                    {new Intl.NumberFormat('tr-TR', { 
                      style: 'currency', 
                      currency: 'TRY',
                      maximumFractionDigits: 0
                    }).format(
                      (treatmentPlans || []).reduce(
                        (sum, p) => sum + Number(p.final_price || 0),
                        0
                      )
                    )}
                  </Text>
                  </Paper>
                </SimpleGrid>
              </>
            )}
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="payments" pt="md">
          <Title order={3} mb="md">Ödeme Geçmişi</Title>

          {loadingfinances ? (
            <Loader />
          ) : finances.length === 0 ? (
            <Text>Bu hasta için henüz ödeme bulunmamaktadır.</Text>
          ) : (
            <Paper withBorder p="md">
              <Table striped highlightOnHover verticalSpacing="md" horizontalSpacing="md" style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr style={{ textAlign: 'left' }}>
                    <th style={cellStyle}>Tarih</th>
                    <th style={cellStyle}>Tutar</th>
                    <th style={cellStyle}>Ödeme Yöntemi</th>
                    <th style={cellStyle}>Durum</th>
                    <th style={cellStyle}>Açıklama</th>
                  </tr>
                </thead>
                <tbody>
                  {finances.map((finance) => (
                    <tr key={finance.id} style={{ height: '50px' }}>
                      <td style={cellStyle}>{new Date(finance.date).toLocaleDateString('tr-TR')}</td>
                      <td style={cellStyle}>{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(finance.net_amount))}</td>
                      <td style={cellStyle}>{finance.payment_method}</td>
                      <td style={cellStyle}>
                        <Badge color={finance.status === 'paid' || finance.status === 'tamamlandı' ? 'green' : 'red'}>
                          {finance.status === 'paid' || finance.status === 'tamamlandı' ? 'Ödendi' : 'Ödenmedi'}
                        </Badge>
                      </td>
                      <td style={cellStyle}>{finance.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Paper>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="laboratory" pt="md">
          <Title order={3} mb="md">Laboratuvar Testleri</Title>

          {loadingLaboratory ? (
            <Loader />
          ) : laboratoryRequests.length === 0 ? (
            <Text>Bu hasta için henüz laboratuvar testi bulunmamaktadır.</Text>
          ) : (
            <Paper withBorder p="md">
              <Table striped highlightOnHover verticalSpacing="md" horizontalSpacing="md" style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr style={{ textAlign: 'left' }}>
                    <th style={cellStyle}>İstek No</th>
                    <th style={cellStyle}>Tarih</th>
                    <th style={cellStyle}>Doktor</th>
                    <th style={cellStyle}>Test Sayısı</th>
                    <th style={cellStyle}>Tamamlanan</th>
                    <th style={cellStyle}>Durum</th>
                    <th style={cellStyle}>Notlar</th>
                    <th style={cellStyle}>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {laboratoryRequests.map((request) => (
                    <tr key={request.id} style={{ height: '50px' }}>
                      <td style={cellStyle}>#{request.id}</td>
                      <td style={cellStyle}>{new Date(request.request_date).toLocaleDateString('tr-TR')}</td>
                      <td style={cellStyle}>{request.doctor_name}</td>
                      <td style={cellStyle}>{request.test_count}</td>
                      <td style={cellStyle}>{request.completed_count} / {request.test_count}</td>
                      <td style={cellStyle}>{getStatusBadge(request.status)}</td>
                      <td style={cellStyle}>{request.notes || '-'}</td>
                      <td style={cellStyle}>
                        <ActionIcon
                          variant="light"
                          color="blue"
                          size="md"
                          onClick={() => handleViewLabResults(request.id)}
                          title="Sonuçları Görüntüle"
                        >
                          <IconEye size={18} />
                        </ActionIcon>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Paper>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="documents" pt="md">
          <Group justify="space-between" mb="md">
            <Title order={3}>Hasta Belgeleri</Title>
            <Button 
              onClick={() => setDocumentUploadOpen(true)} 
              leftSection={<IconUpload size={16} />}
            >
              Belge Yükle
            </Button>
          </Group>

          {loadingDocuments ? (
            <Center p="xl">
              <Loader size="lg" />
            </Center>
          ) : documents.length === 0 ? (
            <Card withBorder padding="xl">
              <Center>
                <Stack align="center">
                  <IconFile size={48} color="gray" />
                  <Text c="dimmed">Henüz belge yüklenmemiş</Text>
                </Stack>
              </Center>
            </Card>
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
              {documents.map((document) => {
                const isImage = document.file_type?.startsWith('image/') || document.type === 'image';
                const isPDF = document.file_type === 'application/pdf';
                const isOfficeDoc = document.file_type?.includes('word') || 
                                  document.file_type?.includes('excel') || 
                                  document.file_type?.includes('spreadsheet') ||
                                  document.file_type?.includes('document');
                
                return (
                <Card key={document.id} withBorder padding="md">
                  <Card.Section p="md">
                    {isImage ? (
                      documentUrls[document.id] ? (
                        <Image 
                          src={documentUrls[document.id]} 
                          height={160} 
                          alt={document.name}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleDocumentView(document)}
                          fit="cover"
                        />
                      ) : (
                        <Box 
                          h={160} 
                          bg="gray.1" 
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center'
                          }}
                        >
                          {loadingUrls[document.id] ? (
                            <Loader size="sm" />
                          ) : (
                            <IconPhoto size={48} color="gray" />
                          )}
                        </Box>
                      )
                    ) : (isPDF || isOfficeDoc) && documentUrls[document.id] ? (
                      <Box
                        h={160}
                        style={{
                          cursor: 'pointer',
                          overflow: 'hidden',
                          position: 'relative',
                          backgroundColor: '#525659'
                        }}
                        onClick={() => handleDocumentView(document)}
                      >
                        <iframe
                          src={`${documentUrls[document.id]}#toolbar=0&navpanes=0&scrollbar=0`}
                          style={{
                            width: '100%',
                            height: '300px',
                            border: 'none',
                            pointerEvents: 'none',
                            transform: 'scale(0.8)',
                            transformOrigin: 'top left'
                          }}
                        />
                        <Box
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0,0,0,0.05)'
                          }}
                        />
                      </Box>
                    ) : (
                      <Box 
                        h={160} 
                        bg="gray.1" 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          cursor: 'pointer'
                        }}
                        onClick={() => handleDocumentView(document)}
                      >
                        {loadingUrls[document.id] ? (
                          <Loader size="sm" />
                        ) : (
                          <IconFile size={64} color="gray" />
                        )}
                      </Box>
                    )}
                  </Card.Section>

                  <Stack mt="md" gap="xs">
                    <Group justify="space-between">
                      <Text fw={500} lineClamp={1}>{document.name}</Text>
                      <Group gap="xs">
                        <ActionIcon
                          variant="light"
                          color="blue"
                          onClick={() => handleDocumentView(document)}
                          title="Görüntüle"
                        >
                          <IconEye size={16} />
                        </ActionIcon>
                        <ActionIcon
                          variant="light"
                          color="green"
                          onClick={() => handleDocumentDownload(document)}
                          title="İndir"
                        >
                          <IconDownload size={16} />
                        </ActionIcon>
                        <ActionIcon
                          variant="light"
                          color="red"
                          onClick={() => handleDocumentDelete(document.id)}
                          title="Sil"
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Group>
                    </Group>
                    
                    <Group gap="xs">
                      <Badge size="sm" variant="light">
                        {isImage ? 'Resim' : isPDF ? 'PDF' : isOfficeDoc ? 'Döküman' : 'Dosya'}
                      </Badge>
                      <Badge size="sm" variant="outline">
                        {formatFileSize(document.file_size)}
                      </Badge>
                    </Group>
                    
                    <Text size="sm" c="dimmed">
                      {new Date(document.created_at).toLocaleDateString('tr-TR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </Text>
                    
                    {document.description && (
                      <Text size="sm" lineClamp={2}>{document.description}</Text>
                    )}
                    
                    {document.uploader_name && (
                      <Text size="xs" c="dimmed">
                        Yükleyen: {document.uploader_name}
                      </Text>
                    )}
                  </Stack>
                </Card>
              )})}
            </SimpleGrid>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="ai" pt="md">
          <Stack gap="lg">
            <Group justify="space-between">
              <Title order={3}>Yapay Zeka Görüşleri</Title>
              <Group>
                <Badge size="lg" variant="light" color="cyan">
                  {aiConversations.length} Konuşma
                </Badge>
                <Button 
                  onClick={() => setAiChatModalOpen(true)}
                  leftSection={<IconBrain size={16} />}
                >
                  Yeni Yapay Zeka Görüşü
                </Button>
              </Group>
            </Group>

            {loadingConversations ? (
              <Paper withBorder p="xl" style={{ textAlign: 'center' }}>
                <Loader size="lg" />
                <Text mt="md" c="dimmed">AI konuşmaları yükleniyor...</Text>
              </Paper>
            ) : aiConversations.length === 0 ? (
              <Paper withBorder p="xl" style={{ textAlign: 'center' }}>
                <IconBrain size={48} color="gray" style={{ marginBottom: 16 }} />
                <Text size="lg" fw={500} mb="xs">Henüz AI Görüşü Yok</Text>
                <Text size="sm" c="dimmed" mb="md">
                  Bu hasta için henüz yapay zeka ile yapılmış bir görüşme bulunmuyor.
                  AI ile hastanın durumunu değerlendirin, tedavi önerileri alın.
                </Text>
                <Button 
                  onClick={() => setAiChatModalOpen(true)}
                  leftSection={<IconBrain size={16} />}
                >
                  İlk AI Görüşünü Başlat
                </Button>
              </Paper>
            ) : (
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                {aiConversations.map((conversation) => (
                  <Paper 
                    key={conversation.conversation_id} 
                    withBorder 
                    p="md"
                    style={{ 
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }
                    }}
                    onClick={() => fetchConversationMessages(conversation.conversation_id)}
                  >
                    <Group justify="space-between" mb="sm">
                      <Group gap="xs">
                        <IconRobot size={24} color="var(--mantine-color-blue-6)" />
                        <div>
                          <Text fw={600} size="sm">AI Konuşması</Text>
                          <Text size="xs" c="dimmed">
                            {new Date(conversation.started_at).toLocaleDateString('tr-TR', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </Text>
                        </div>
                      </Group>
                      <Badge size="md" variant="light" color="cyan">
                        {conversation.message_count} mesaj
                      </Badge>
                    </Group>

                    <Divider my="sm" />

                    <Group gap="xs">
                      <IconClock size={14} color="gray" />
                      <Text size="xs" c="dimmed">
                        Son mesaj: {new Date(conversation.last_message_at).toLocaleString('tr-TR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Text>
                    </Group>

                    <Group mt="sm" gap="xs">
                      <Button 
                        size="xs" 
                        variant="light"
                        onClick={(e) => {
                          e.stopPropagation();
                          fetchConversationMessages(conversation.conversation_id);
                        }}
                      >
                        Görüntüle
                      </Button>
                    </Group>
                  </Paper>
                ))}
              </SimpleGrid>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="notes" pt="md">
          <PatientNotesTimeline
            notes={notes}
            appointments={appointments}
            treatments={treatments}
            finances={finances}
            prescriptions={prescriptions}
            laboratoryRequests={laboratoryRequests}
            loading={
              loadingNotes || 
              loadingAppointments || 
              loadingTreatments || 
              loadingfinances || 
              loadingPrescriptions || 
              loadingLaboratory
            }
            onAddNote={() => setNoteModalOpen(true)}
            patientImportantNote={patient.important_note}
          />
        </Tabs.Panel>

        <Tabs.Panel value="prescriptions" pt="md">
          <Group justify="space-between" mb="md">
            <Title order={3}>Reçeteler</Title>
            <Button onClick={handleCreatePrescriptions} leftSection={<IconCalendarEvent size={16} />}>
              Yeni Reçete
            </Button>
          </Group>

          {loadingPrescriptions ? (
            <Loader />
          ) : prescriptions.length === 0 ? (
            <Text>Bu hasta için henüz reçete bulunmamaktadır.</Text>
          ) : (
            <Paper withBorder p="md">
              <Table striped highlightOnHover verticalSpacing="md" horizontalSpacing="md" style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr style={{ textAlign: 'left' }}>
                    <th style={cellStyle}>Tarih</th>
                    <th style={cellStyle}>Doktor</th>
                    <th style={cellStyle}>Tanı</th>
                    <th style={cellStyle}>Açıklama</th>
                    <th style={cellStyle}>Durum</th>
                    <th style={cellStyle}>İlaçlar</th>
                    <th style={cellStyle}>Yazdır</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((prescription) => (
                    <tr key={prescription.id} style={{ height: '50px' }}>
                      <td style={cellStyle}>{new Date(prescription.prescription_date).toLocaleDateString('tr-TR')}</td>
                      <td style={cellStyle}>{prescription.doctor_name}</td>
                      <td style={cellStyle}>{prescription.diagnosis}</td>
                      <td style={cellStyle}>{prescription.notes || '-'}</td>
                      <td style={cellStyle}>{getStatusBadge(prescription.status)}</td>
                      <td style={cellStyle}>
                        {prescription.medications.length > 0 ? (
                          prescription.medications.map((med, idx) => (
                            <div key={idx}>
                              <strong>{med.name}</strong> — {med.dosage}, {med.frequency}x/gün, {med.duration} gün
                            </div>
                          ))
                        ) : (
                          <Text size="sm" color="dimmed">İlaç bulunmamaktadır</Text>
                        )}
                      </td>
                      <td style={cellStyle}>
                        <ActionIcon
                          variant="light"
                          color="blue"
                          size="md"
                          onClick={() => {
                            setSelectedPrescription(prescription);
                            setDetailModalOpened(true);
                          }}
                          title="Detay Görüntüle"
                        >
                          <IconDownload size={18} />
                        </ActionIcon>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Paper>
          )}
          </Tabs.Panel>
          <Tabs.Panel value="anamnesis" pt="md">
            <AnamnesisView patientId={patient.id} />
          </Tabs.Panel>

      </Tabs>
      
      {/* Yapay Zeka Sorgulama Modalı */}
      <AIChatModal
        opened={aiChatModalOpen}
        onClose={() => setAiChatModalOpen(false)}
        patientId={patient.id}
        userId={currentUserId}
        patientName={`${patient.first_name} ${patient.last_name}`}
      />

     {/* döküman görüntüleme Modalı */}
    <Modal
      opened={opened}
      onClose={() => setOpened(false)}
      title="Doküman"
      size="90%"
      centered
      styles={{
        body: { 
          padding: 0,
          height: 'calc(90vh - 60px)', // Modal header'ı çıkar
        },
        content: {
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
        },
      }}
    >
      {docUrl && (
        <div style={{ 
          width: '100%', 
          height: '100%', 
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#f5f5f5'
        }}>
          {/* Eğer resim ise */}
          {docUrl.includes('image') || selectedDocument?.type === 'image' ? (
            <img
              src={docUrl}
              alt="Doküman"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                display: 'block'
              }}
            />
          ) : (
            /* Eğer PDF veya diğer dokümanlar ise */
            <iframe
              src={docUrl}
              width="100%"
              height="100%"
              style={{ 
                border: 'none',
                minHeight: '70vh'
              }}
            />
          )}
        </div>
      )}
    </Modal>

      {/* Silme Modal */}
      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Hastayı Sil"
        centered
      >
        <Text mb="md">Bu hastayı silmek istediğinizden emin misiniz?</Text>
        <Group style={{textAlign:"right"}}>
          <Button variant="default" onClick={() => setDeleteModalOpen(false)}>İptal</Button>
          <Button color="red" onClick={handleDeletePatient} loading={deleting}>Sil</Button>
        </Group>
      </Modal>

      {/* Belge Yükleme Modalı */}
      <Modal
        opened={documentUploadOpen}
        onClose={() => {
          setDocumentUploadOpen(false);
          setNewDocument(null);
          setDocumentName('');
          setDocumentDescription('');
        }}
        title="Hasta Belgesi Yükle"
        size="md"
      >
        <Stack>
          <FileInput
            label="Belge Seçin"
            placeholder="Dosya seçin veya sürükleyip bırakın"
            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx"
            value={newDocument}
            onChange={setNewDocument}
            leftSection={<IconUpload size={16} />}
            required
            description="Maksimum 10MB - Resim, PDF veya Office dökümanları"
          />
          
          <TextInput
            label="Belge Adı"
            placeholder="Örn: Panoramik Röntgen"
            value={documentName}
            onChange={(e) => setDocumentName(e.currentTarget.value)}
            required
          />
          
          <Textarea
            label="Açıklama (İsteğe Bağlı)"
            placeholder="Belge hakkında kısa bir açıklama"
            value={documentDescription}
            onChange={(e) => setDocumentDescription(e.currentTarget.value)}
            minRows={3}
          />
          
          <Group justify="flex-end" mt="md">
            <Button 
              variant="default" 
              onClick={() => {
                setDocumentUploadOpen(false);
                setNewDocument(null);
                setDocumentName('');
                setDocumentDescription('');
              }}
            >
              İptal
            </Button>
            <Button 
              onClick={handleDocumentUpload} 
              loading={uploadLoading}
              leftSection={<IconUpload size={16} />}
              disabled={!newDocument || !documentName.trim()}
            >
              Yükle
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Not Ekleme Modalı */}
      <Modal
        opened={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title="Hasta Notu Ekle"
        overlayProps={{ 
          color: 'var(--mantine-color-dental-dark)',
          opacity: 0.55,
          blur: 3
        }}
      >
        <Stack>
          <Text size="sm" c="dimmed">
            {patient?.first_name} {patient?.last_name} için yeni not ekleyin
          </Text>
          
          <Textarea
            label="Not İçeriği"
            placeholder="Hasta hakkında not yazın..."
            minRows={4}
            value={newNote}
            onChange={(e) => setNewNote(e.currentTarget.value)}
            required
          />
          
          <Group justify="flex-end" mt="md">
            <Button 
              variant="default" 
              onClick={() => {
                setNoteModalOpen(false);
                setNewNote('');
              }}
            >
              İptal
            </Button>
            <Button 
              onClick={handleAddNote} 
              loading={addingNote}
              leftSection={<IconMessageCircle size={16} />}
            >
              Not Ekle
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Reçete Detay Modalı */}
      <ModernPrescriptionDetailModal
        opened={detailModalOpened}
        onClose={() => setDetailModalOpened(false)}
        prescription={selectedPrescription}
      />

      {/* Laboratuvar Sonuç Modalı */}
      {selectedLabRequestId && (
        <LaboratoryResultModal
          isOpen={labResultModalOpen}
          onClose={() => {
            setLabResultModalOpen(false);
            setSelectedLabRequestId(null);
          }}
          requestId={selectedLabRequestId}
          onSuccess={refreshLaboratoryRequests}
        />
      )}

      {/* Konuşma Detay Modalı */}
      <Modal
        opened={viewingConversation}
        onClose={() => {
          setViewingConversation(false);
          setSelectedConversationId(null);
          setConversationMessages([]);
        }}
        title={
          <Group gap="xs">
            <IconBrain size={24} />
            <Text fw={600}>AI Konuşması</Text>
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
            height: '80vh',
            display: 'flex',
            flexDirection: 'column'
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
        <ScrollArea style={{ flex: 1, padding: '1rem' }}>
          <Stack gap="md">
            {conversationMessages.length === 0 ? (
              <Paper p="xl" style={{ textAlign: 'center' }}>
                <Loader size="md" />
                <Text mt="md" c="dimmed">Mesajlar yükleniyor...</Text>
              </Paper>
            ) : (
              conversationMessages.map((message, index) => (
                <Paper
                  key={index}
                  p="md"
                  withBorder
                  style={{
                    alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '80%',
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
                    <Text size="xs" c="dimmed">
                      {new Date(message.created_at).toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Text>
                  </Group>
                  <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                    {message.content}
                  </Text>
                </Paper>
              ))
            )}
          </Stack>
        </ScrollArea>

        <Box p="md" style={{ borderTop: '1px solid var(--mantine-color-gray-3)' }}>
          <Group justify="flex-end">
            <Button 
              variant="default"
              onClick={() => {
                setViewingConversation(false);
                setSelectedConversationId(null);
                setConversationMessages([]);
              }}
            >
              Kapat
            </Button>
            <Button
              leftSection={<IconBrain size={16} />}
              onClick={() => {
                setViewingConversation(false);
                setAiChatModalOpen(true);
              }}
            >
              Yeni Görüşme Başlat
            </Button>
          </Group>
        </Box>
      </Modal>

      {/* Yapay Zeka Sorgulama Modalı */}
      <AIChatModal
        opened={aiChatModalOpen}
        onClose={() => {
          setAiChatModalOpen(false);
          // ✅ Modal kapatıldığında konuşmaları yenile
          fetchAiConversations();
        }}
        patientId={patient.id}
        userId={currentUserId}
        patientName={`${patient.first_name} ${patient.last_name}`}
      />
      
    </Container>
  );
};

export default PatientDetails;