const OpenAI = require('openai');
const chatModel = require('../models/aiChat');
const patientModel = require('../models/patient');
const logService = require('../services/logService');
const db = require('../config/db');
const crypto = require('crypto');

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// MASKELEME FONKSİYONLARI

const maskingMap = new Map();

function generateMaskedId(originalValue, prefix = 'MASKED') {
  if (!originalValue) return null;
  const key = `${prefix}_${originalValue}`;
  if (!maskingMap.has(key)) {
    maskingMap.set(key, `${prefix}_${crypto.randomBytes(8).toString('hex')}`);
  }
  return maskingMap.get(key);
}

function maskPersonalData(data) {
  if (!data) return data;
  
  if (Array.isArray(data)) {
    return data.map(item => maskPersonalData(item));
  }
  
  if (typeof data === 'object') {
    const masked = {};
    
    for (const [key, value] of Object.entries(data)) {
      // ID'leri maskele
      if (key.includes('_id') || key === 'id') {
        masked[key] = generateMaskedId(value, 'ID');
      }
      // Kişisel bilgileri maskele
      else if (['first_name', 'last_name', 'name'].includes(key)) {
        masked[key] = generateMaskedId(value, 'NAME');
      }
      else if (key === 'phone_number' || key === 'phone') {
        masked[key] = value ? `+90 5XX XXX ${String(value).slice(-2)}` : null;
      }
      else if (key === 'email') {
        if (value) {
          const parts = value.split('@');
          masked[key] = `${parts[0].substring(0, 2)}***@${parts[1]}`;
        } else {
          masked[key] = null;
        }
      }
      else if (key === 'identity_number') {
        masked[key] = value ? `***${String(value).slice(-4)}` : null;
      }
      else if (key === 'birth_date') {
        // Sadece yaş bilgisi ver
        if (value) {
          const age = new Date().getFullYear() - new Date(value).getFullYear();
          masked[key] = `${age} yaş (MASKED)`;
        } else {
          masked[key] = null;
        }
      }
      else if (key === 'birth_place' || key === 'nationality') {
        masked[key] = 'MASKED';
      }
      else if (key === 'insurance_number') {
        masked[key] = value ? `***${String(value).slice(-4)}` : null;
      }
      // Nested objeleri recursive maskele
      else if (typeof value === 'object' && value !== null) {
        masked[key] = maskPersonalData(value);
      }
      // Diğer veriler olduğu gibi
      else {
        masked[key] = value;
      }
    }
    
    return masked;
  }
  
  return data;
}

// SYSTEM PROMPT
const SYSTEM_PROMPT = `Sen bir diş kliniği asistan AI'sın. Kullanıcının hastalar, randevular, tedaviler ve finansal veriler hakkında sorularına cevap veriyorsun.

GÖREVLER:
- Kullanıcı bir hasta hakkında bilgi istediğinde, önce search_patient ile hastayı bul
- Hasta bulunduktan sonra, hasta ID'sini kullanarak ilgili fonksiyonları AYRI AYRI çağır:
  * get_patient_appointments - randevular için
  * get_patient_treatments - tedaviler için
  * get_patient_payments - ödeme bilgileri için
  * get_patient_anamnesis - sağlık geçmişi için
- Kullanıcı "bugünkü randevular", "bekleyen tedaviler" gibi genel sorular sorduğunda uygun fonksiyonları kullan
- Hastalara ait tüm bilgileri MASKELENMİŞ formatta sun
- Tıbbi terminolojiyi kullan, profesyonel ol
- Kesin teşhis koyma, sadece değerlendirme ve öneriler sun

ÖNEMLI:
- Hasta hakkında tam bilgi vermek için TÜM ilgili fonksiyonları çağır
- Sadece search_patient ile yetinme, randevular/tedaviler/ödemeler için ayrı tool'ları kullan
- Örnek: "Deniz Türker hakkında bilgi ver" → 
  1. search_patient("Deniz Türker")
  2. get_patient_appointments(patient_id)
  3. get_patient_treatments(patient_id)
  4. get_patient_payments(patient_id)
  5. get_patient_anamnesis(patient_id)

**GENEL SORGULAR**
- "Bugünkü randevular" → get_all_appointments(date='today')
- "Son tedaviler" → get_recent_treatments(limit=10)
- "Bekleyen ödemeler" → get_pending_payments()

MASKELEME:
- Tüm kişisel bilgiler gizlilik amacıyla maskelenmiştir
- İsimler, ID'ler ve iletişim bilgileri maskelenmiş formatta gelir
- Bu maskelenmiş bilgileri yanıtlarında aynen kullan

Kullanıcı: "Deniz Türker hakkında bilgi ver"
AI: 
- search_patient("Deniz Türker") → patient_id=3
- get_patient_anamnesis(patient_id=3)
- get_patient_appointments(patient_id=3, status='all')
- get_patient_treatments(patient_id=3, status='all')
- get_patient_payments(patient_id=3)
- get_patient_laboratory_requests(patient_id=3)
→ TÜM bilgileri topla ve özetle

**STOK SORGULARI**
- Kullanıcı stoklarla ilgili bir soru sorarsa ("stok", "inventory", "stock levels" vb.) get_stock_summary fonksiyonunu kullan.
- Kullanıcı "tüm ürünleri listele" veya "tüm stokları listele" gibi tüm ürün listesini isterse get_stock_summary fonksiyonunu mode="list" ile çağır.
- Diğer stok sorularında get_stock_summary fonksiyonunu mode belirtmeden (veya "summary" ile) çağır ve sadece özet bilgi ver.
`;
// TOOL DEFINITIONS

const tools = [
  {
    type: "function",
    name: "search_patient",
    description: "İsim veya protokol numarasına göre hasta ara",
    parameters: {
      type: "object",
      properties: {
        search_term: { type: "string", description: "Aranacak isim veya protokol numarası" }
      },
      required: ["search_term"]
    }
  },
  {
    type: "function",
    name: "get_patient_information",
    description: "Belirli bir hastanın temel bilgilerini getirir",
    parameters: {
      type: "object",
      properties: {
        patient_id: { type: "string", description: "Hastanın ID numarası" }
      },
      required: ["patient_id"]
    }
  },
  {
    type: "function",
    name: "get_patient_anamnesis",
    description: "Hastanın anamnez bilgilerini getirir",
    parameters: {
      type: "object",
      properties: { patient_id: { type: "string" } },
      required: ["patient_id"]
    }
  },
  {
    type: "function",
    name: "get_patient_appointments",
    description: "Belirli bir hastanın randevu bilgilerini getirir",
    parameters: {
      type: "object",
      properties: {
        patient_id: { type: "string" },
        status: { type: "string", enum: ["all", "scheduled", "completed", "cancelled"] }
      },
      required: ["patient_id"]
    }
  },
  {
    type: "function",
    name: "get_all_appointments",
    description: "Tüm randevuları getirir (tarih ve durum filtrelenebilir)",
    parameters: {
      type: "object",
      properties: {
        date: { type: "string", description: "Randevu tarihi (YYYY-MM-DD) veya 'today'" },
        status: { type: "string", enum: ["all", "scheduled", "completed", "cancelled"] }
      }
    }
  },
  {
    type: "function",
    name: "get_patient_treatments",
    description: "Hastanın tedavi geçmişini getirir",
    parameters: {
      type: "object",
      properties: {
        patient_id: { type: "string" },
        status: { type: "string", enum: ["all", "planned", "in-progress", "completed"] }
      },
      required: ["patient_id"]
    }
  },
  {
    type: "function",
    name: "get_recent_treatments",
    description: "Son yapılan tedavileri getirir",
    parameters: {
      type: "object",
      properties: {
        limit: { type: "integer", description: "Kaç tedavi getirilecek (varsayılan 10)" }
      }
    }
  },
  {
    type: "function",
    name: "get_patient_payments",
    description: "Hastanın ödeme geçmişini ve borç durumunu getirir",
    parameters: {
      type: "object",
      properties: { patient_id: { type: "string" } },
      required: ["patient_id"]
    }
  },
  {
    type: "function",
    name: "get_pending_payments",
    description: "Bekleyen ödemeleri listeler",
    parameters: { type: "object", properties: {} }
  },
  {
    type: "function",
    name: "get_patient_laboratory_requests",
    description: "Hastanın laboratuvar test sonuçlarını getirir",
    parameters: {
      type: "object",
      properties: { patient_id: { type: "string" } },
      required: ["patient_id"]
    }
  },
  {
    type: "function",
    name: "get_stock_summary",
    description: "Kullanıcının stoklarını özetler",
    parameters: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          enum: ["summary", "list"],
          description: "Özet için 'summary' (varsayılan), tüm ürün listesi için 'list'"
        }
      },
      required: []
    }
  }
];

// Tool çağrıları için basit döngü koruması (aynı tool + aynı argümanları üst üste çalıştırma)
const lastToolCall = {
  name: null,
  args: null
};

// OpenAI Responses API için tool formatını düzelt
// Hem yeni şema için `function: { ... }` ekliyoruz hem de
// eski/katı doğrulamalar için üst seviye `name` alanını koruyoruz.
const fixedTools = tools.map(t => {
  if (t.type === "function") {
    const { name, description, parameters, function: fn, ...rest } = t;
    return {
      // Orijinal alanlar (name dahil) korunur
      ...rest,
      type: "function",
      name,
      // Yeni şema: function.name/description/parameters
      function: fn || { name, description, parameters }
    };
  }
  return t;
});

// TOOL EXECUTION
async function executeToolCall(toolCall, tenantId, userRole, userId) {
  const { name, arguments: argsStr } = toolCall;
  const args = JSON.parse(argsStr);

   // Basit loop guard: aynı tool aynı argümanlarla arka arkaya istenirse tekrar çalıştırma
   if (lastToolCall.name === name && lastToolCall.args === argsStr) {
     console.log('[TOOL] loop guard triggered', {
       name,
       arguments: argsStr
     });
     return JSON.stringify({
       success: true,
       loop_guard_triggered: true,
       message: 'Bu veriler zaten getirildi, lütfen yeni bir soru sorun.'
     });
   }

   lastToolCall.name = name;
   lastToolCall.args = argsStr;

  try {
    switch (name) {
      case 'search_patient': {
        console.log('[DB] query', {
          fn: 'patientModel.searchPatients',
          params: {
            search_term: args?.search_term,
            tenantId,
            userRole
          }
        });
        const patients = await patientModel.searchPatients(args.search_term, tenantId, userRole);
        console.log('[DB] result', {
          rows: Array.isArray(patients) ? patients.length : 0,
          sample: Array.isArray(patients) && patients.length > 0 ? patients[0] : null
        });
        const maskedPatients = maskPersonalData(patients);
        return JSON.stringify({ success: true, patients: maskedPatients, count: patients.length });
      }

      case 'get_patient_information': {
        console.log('[DB] query', {
          fn: 'patientModel.getPatientById',
          params: {
            patient_id: args?.patient_id,
            tenantId,
            userRole
          }
        });
        const patient = await patientModel.getPatientById(args.patient_id, tenantId, userRole);
        if (!patient) return JSON.stringify({ success: false, error: 'Hasta bulunamadı' });
        console.log('[DB] result', {
          rows: patient ? 1 : 0,
          sample: patient || null
        });
        const maskedData = maskPersonalData(patient);
        return JSON.stringify({ success: true, patient: maskedData });
      }

      case 'get_patient_anamnesis': {
        console.log('[DB] query', {
          fn: 'chatModel.getPatientAnamnesis',
          params: {
            patient_id: args?.patient_id
          }
        });
        const anamnesis = await chatModel.getPatientAnamnesis(args.patient_id);
        console.log('[DB] result', {
          rows: anamnesis ? 1 : 0,
          sample: anamnesis || null
        });
        const maskedAnamnesis = maskPersonalData(anamnesis);
        return JSON.stringify({ success: true, anamnesis: maskedAnamnesis });
      }

      case 'get_patient_appointments': {
        console.log('[DB] query', {
          fn: 'chatModel.getPatientAppointments',
          params: {
            patient_id: args?.patient_id,
            tenantId,
            status: args?.status
          }
        });
        const appointments = await chatModel.getPatientAppointments(args.patient_id, tenantId, args.status);
        console.log('[DB] result', {
          rows: Array.isArray(appointments) ? appointments.length : 0,
          sample: Array.isArray(appointments) && appointments.length > 0 ? appointments[0] : null
        });
        const maskedAppointments = maskPersonalData(appointments);
        return JSON.stringify({ success: true, appointments: maskedAppointments, count: appointments.length });
      }

      case 'get_all_appointments': {
        let date = args.date;
        if (date === 'today') {
          date = new Date().toISOString().split('T')[0];
        }
        console.log('[DB] query', {
          fn: 'chatModel.getAllAppointments',
          params: {
            tenantId,
            date,
            status: args?.status
          }
        });
        const appointments = await chatModel.getAllAppointments(tenantId, date, args.status);
        console.log('[DB] result', {
          rows: Array.isArray(appointments) ? appointments.length : 0,
          sample: Array.isArray(appointments) && appointments.length > 0 ? appointments[0] : null
        });
        const maskedAppointments = maskPersonalData(appointments);
        return JSON.stringify({ success: true, appointments: maskedAppointments, count: appointments.length });
      }

      case 'get_patient_treatments': {
        console.log('[DB] query', {
          fn: 'chatModel.getPatientTreatments',
          params: {
            patient_id: args?.patient_id,
            tenantId,
            status: args?.status
          }
        });
        const treatments = await chatModel.getPatientTreatments(args.patient_id, tenantId, args.status);
        console.log('[DB] result', {
          rows: Array.isArray(treatments) ? treatments.length : 0,
          sample: Array.isArray(treatments) && treatments.length > 0 ? treatments[0] : null
        });
        const maskedTreatments = maskPersonalData(treatments);
        return JSON.stringify({ success: true, treatments: maskedTreatments, count: treatments.length });
      }

      case 'get_recent_treatments': {
        const limit = args.limit || 10;
        console.log('[DB] query', {
          fn: 'chatModel.getRecentTreatments',
          params: {
            tenantId,
            limit
          }
        });
        const treatments = await chatModel.getRecentTreatments(tenantId, limit);
        console.log('[DB] result', {
          rows: Array.isArray(treatments) ? treatments.length : 0,
          sample: Array.isArray(treatments) && treatments.length > 0 ? treatments[0] : null
        });
        const maskedTreatments = maskPersonalData(treatments);
        return JSON.stringify({ success: true, treatments: maskedTreatments, count: treatments.length });
      }

      case 'get_patient_payments': {
        console.log('[DB] query', {
          fn: 'chatModel.getPatientFinancialSummary',
          params: {
            patient_id: args?.patient_id,
            tenantId
          }
        });
        const paymentData = await chatModel.getPatientFinancialSummary(args.patient_id, tenantId);
        console.log('[DB] result', {
          rows: paymentData ? 1 : 0,
          sample: paymentData || null
        });
        const maskedPayments = maskPersonalData(paymentData);
        return JSON.stringify({ success: true, ...maskedPayments });
      }

      case 'get_pending_payments': {
        console.log('[DB] query', {
          fn: 'chatModel.getPendingPayments',
          params: {
            tenantId
          }
        });
        const pendingPayments = await chatModel.getPendingPayments(tenantId);
        console.log('[DB] result', {
          rows: Array.isArray(pendingPayments) ? pendingPayments.length : 0,
          sample: Array.isArray(pendingPayments) && pendingPayments.length > 0 ? pendingPayments[0] : null
        });
        const maskedPayments = maskPersonalData(pendingPayments);
        return JSON.stringify({ success: true, pending_payments: maskedPayments, count: pendingPayments.length });
      }

      case 'get_patient_laboratory_requests': {
        console.log('[DB] query', {
          fn: 'chatModel.getPatientLaboratoryRequests',
          params: {
            patient_id: args?.patient_id,
            tenantId
          }
        });
        const labRequests = await chatModel.getPatientLaboratoryRequests(args.patient_id, tenantId);
        console.log('[DB] result', {
          rows: Array.isArray(labRequests) ? labRequests.length : 0,
          sample: Array.isArray(labRequests) && labRequests.length > 0 ? labRequests[0] : null
        });
        const maskedLab = maskPersonalData(labRequests);
        return JSON.stringify({ success: true, laboratory_requests: maskedLab, count: labRequests.length });
      }

      case 'get_stock_summary': {
        console.log('get_stock_summary TOOL CALLED', {
          tenantId,
          userRole,
          userId
        });

        const mode = args?.mode === 'list' ? 'list' : 'summary';

        if (mode === 'list') {
          const itemsQuery = `
            SELECT
              name,
              code,
              current_stock,
              critical_stock_level,
              unit,
              unit_price
            FROM inventory_items
            ORDER BY name ASC
          `;

          console.log('[DB] query', {
            sql: itemsQuery,
            params: []
          });

          const itemsResult = await db.query(itemsQuery);

          console.log('[DB] result', {
            rows: itemsResult?.rowCount ?? (Array.isArray(itemsResult?.rows) ? itemsResult.rows.length : 0),
            sample: Array.isArray(itemsResult?.rows) && itemsResult.rows.length > 0 ? itemsResult.rows[0] : null
          });

          return JSON.stringify({
            success: true,
            mode: 'list',
            items: itemsResult.rows
          });
        } else {
          const summaryQuery = `
            SELECT 
              COUNT(*) AS total_items,
              COALESCE(SUM(current_stock), 0) AS total_stock,
              COUNT(*) FILTER (WHERE current_stock <= critical_stock_level) AS critical_count
            FROM inventory_items
          `;

          const criticalItemsQuery = `
            SELECT 
              name,
              current_stock,
              critical_stock_level
            FROM inventory_items
            WHERE current_stock <= critical_stock_level
            ORDER BY current_stock ASC
            LIMIT 5
          `;

          console.log('[DB] query', {
            sql: summaryQuery,
            params: []
          });
          const summaryResult = await db.query(summaryQuery);

          console.log('[DB] result', {
            rows: summaryResult?.rowCount ?? (Array.isArray(summaryResult?.rows) ? summaryResult.rows.length : 0),
            sample: Array.isArray(summaryResult?.rows) && summaryResult.rows.length > 0 ? summaryResult.rows[0] : null
          });

          console.log('[DB] query', {
            sql: criticalItemsQuery,
            params: []
          });
          const criticalItemsResult = await db.query(criticalItemsQuery);

          const summaryRow = summaryResult.rows[0] || {
            total_items: 0,
            total_stock: 0,
            critical_count: 0
          };

          console.log('get_stock_summary SQL RESULT', {
            summary: summaryRow,
            criticalItems: criticalItemsResult.rows
          });

          return JSON.stringify({
            success: true,
            mode: 'summary',
            total_items: Number(summaryRow.total_items) || 0,
            total_stock: Number(summaryRow.total_stock) || 0,
            critical_count: Number(summaryRow.critical_count) || 0,
            critical_items: criticalItemsResult.rows
          });
        }
      }

      default:
        return JSON.stringify({ success: false, error: 'Bilinmeyen fonksiyon' });
    }
  } catch (error) {
    console.error(`Tool execution error (${name}):`, error);
    return JSON.stringify({ success: false, error: 'Bilgi alınamadı: ' + error.message });
  }
}

// HELPER FUNCTIONS
function extractToolCalls(response) {
  const output = response?.output || [];
  const calls = [];
  for (const item of output) {
    if (item?.type === 'function_call' || item?.type === 'tool_call') {
      calls.push({
        id: item.call_id || item.id,
        name: item.name,
        arguments: item.arguments,
        type: 'tool_call'
      });
    }
  }
  return calls;
}

function extractAIResponse(response) {
  if (response.output_text) return response.output_text;
  if (response.output && response.output[0]?.content) {
    const textBlocks = response.output[0].content.filter(c => c.type === 'output_text');
    return textBlocks.map(b => b.text).join('\n');
  }
  return '';
}

const createConversation = async (req, res) => {
  try {
    const { userId, patientId } = req.body;
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    if (!userId) {
      return res.status(400).json({ success: false, error: 'userId gerekli' });
    }

    // Hasta kontrolü (sadece patientId varsa)
    if (patientId) {
      const patientExists = await chatModel.checkPatientExists(patientId, tenant_id);
      if (!patientExists) {
        return res.status(404).json({ 
          success: false, 
          error: 'Hasta bulunamadı veya bu hasta size ait değil' 
        });
      }
    }

    // Son 10 saniye içinde aynı kullanıcı/hasta için conversation var mı kontrol et
    const recentConversation = await chatModel.getRecentConversation(
      userId, 
      patientId || null, // Açıkça null gönder
      tenant_id, 
      10
    );

    if (recentConversation) {
      console.log('⚠️ Duplicate conversation prevented:', recentConversation.conversation_id);
      return res.status(200).json({ 
        success: true, 
        conversationId: recentConversation.conversation_id,
        message: 'Mevcut conversation kullanılıyor'
      });
    }

    const conversationId = crypto.randomUUID();
    maskingMap.clear();
    
    //  System prompt - hasta özel veya genel
    const systemPrompt = patientId 
      ? `${SYSTEM_PROMPT}\n\nBu konuşma, Patient ID: ${patientId} için özeldir. Sadece bu hastaya ait bilgileri kullan.`
      : SYSTEM_PROMPT;
    
    await chatModel.createMessage({
      tenant_id,
      user_id: userId,
      patient_id: patientId || null,
      conversation_id: conversationId,
      role: 'system',
      content: systemPrompt
    });

    await logService.logActivity({
      tenant_id,
      user_id: userId,
      action_type: 'create_chat_conversation',
      action_details: { 
        conversation_id: conversationId, 
        type: patientId ? 'patient_specific' : 'general',
        patient_id: patientId || null
      },
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    console.log(`✅ Yeni konuşma oluşturuldu: ${conversationId} (${patientId ? `Patient: ${patientId}` : 'Genel'})`);
    res.status(201).json({ success: true, conversationId });
  } catch (error) {
    console.error('💥 Konuşma oluşturma hatası:', error);
    res.status(500).json({ success: false, error: 'Konuşma oluşturulamadı' });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { userId, conversationId, message, patientId } = req.body; // ✅ patientId eklendi
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;

    console.log('CHAT MESSAGE RECEIVED', {
      userId,
      conversationId,
      tenant_id,
      patientId
    });

    console.log('[CHAT] incoming', {
      userId,
      text: message,
      at: new Date().toISOString()
    });
    
    if (!userId || !conversationId || !message) {
      return res.status(400).json({ success: false, error: 'Tüm alanlar gerekli' });
    }

    const hasAccess = await chatModel.checkAccess(conversationId, userId, tenant_id, userRole);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Bu konuşmaya erişim yetkiniz yok' });
    }

    await chatModel.createMessage({
      tenant_id,
      user_id: userId,
      patient_id: patientId || null, // ✅ null olabilir
      conversation_id: conversationId,
      role: 'user',
      content: message
    });

    const messageHistory = await chatModel.getMessageHistory(conversationId, tenant_id, userRole);
    
    const input = messageHistory.map(msg => {
      if (msg.role === 'system') {
        return {
          role: 'developer',
          content: [{ type: 'input_text', text: msg.content }]
        };
      }
      return {
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: [{ 
          type: msg.role === 'assistant' ? 'output_text' : 'input_text', 
          text: msg.content 
        }]
      };
    });

    console.log('OPENAI REQUEST: sending chat', {
      messageCount: input.length
    });

    console.log('[AI] request', {
      model: 'gpt-4o',
      messagesCount: input.length,
      toolsCount: Array.isArray(fixedTools) ? fixedTools.length : 0
    });

    let response = await client.responses.create({
      model: 'gpt-4o',
      input,
      tools: fixedTools,
      temperature: 0.7,
      max_output_tokens: 1500
    });

    console.log('OPENAI RESPONSE RECEIVED', {
      hasOutputText: !!response.output_text,
      outputItems: Array.isArray(response.output) ? response.output.length : 0
    });

    try {
      console.log('[AI] raw response', JSON.stringify(response, null, 2));
    } catch (e) {
      console.warn('[AI] raw response stringify failed', e?.message);
    }

    // Agentic loop
    for (let iteration = 0; iteration < 5; iteration++) {
      const toolCalls = extractToolCalls(response);
      if (toolCalls.length === 0) break;

      const toolResults = [];
      for (const toolCall of toolCalls) {
        console.log('[TOOL] requested', {
          name: toolCall?.name,
          arguments: toolCall?.arguments
        });
        const output = await executeToolCall(toolCall, tenant_id, userRole, userId);
        toolResults.push({
          type: 'tool_result',
          tool_call_id: toolCall.id,
          output
        });
      }

      response = await client.responses.create({
        model: 'gpt-4o',
        input: [
          ...input,
          {
            role: 'user',
            content: toolResults.map(tr => ({
              type: 'input_text',
              text: `Tool ${tr.tool_call_id} sonucu: ${tr.output}`
            }))
          }
        ],
        tools: fixedTools,
        temperature: 0.7,
        max_output_tokens: 1500
      });

      try {
        console.log('[AI] raw response 2', JSON.stringify(response, null, 2));
      } catch (e) {
        console.warn('[AI] raw response 2 stringify failed', e?.message);
      }
    }

    const aiResponse = extractAIResponse(response);
    const timestamp = new Date().toISOString();

    await chatModel.createMessage({
      tenant_id,
      user_id: userId,
      patient_id: patientId || null, // ✅ null olabilir
      conversation_id: conversationId,
      role: 'assistant',
      content: aiResponse
    });

    await logService.logActivity({
      tenant_id,
      user_id: userId,
      action_type: 'send_chat_message',
      action_details: {
        conversation_id: conversationId,
        message_length: message.length,
        response_length: aiResponse.length,
        patient_id: patientId || null
      },
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    console.log('[CHAT] final', {
      text: aiResponse
    });

    console.log('FINAL RESPONSE SENT', {
      conversationId,
      userId,
      timestamp,
      text: aiResponse
    });

    res.status(200).json({ success: true, text: aiResponse, timestamp });

  } catch (error) {
    console.error('💥 Mesaj gönderme hatası:', error);
    res.status(500).json({ success: false, error: 'Mesaj gönderilemedi' });
  }
};

// ✅ Hasta özel konuşmaları listele
const listConversationsByPatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    const userId = req.user.id;
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;

    const conversations = await chatModel.getConversationsList(userId, patientId, tenant_id, userRole);
    res.status(200).json({ success: true, count: conversations.length, data: conversations });
  } catch (error) {
    console.error('Hasta konuşmalarını listeleme hatası:', error);
    res.status(500).json({ success: false, error: 'Konuşmalar listelenemedi' });
  }
};

// ✅ Tüm konuşmaları listele
const listConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;

    const conversations = await chatModel.getAllConversationsList(userId, tenant_id, userRole);
    res.status(200).json({ success: true, count: conversations.length, data: conversations });
  } catch (error) {
    console.error('Konuşmaları listeleme hatası:', error);
    res.status(500).json({ success: false, error: 'Konuşmalar listelenemedi' });
  }
};

const getConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;

    const hasAccess = await chatModel.checkAccess(conversationId, userId, tenant_id, userRole);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Bu konuşmaya erişim yetkiniz yok' });
    }

    const messages = await chatModel.getUserMessages(conversationId, tenant_id, userRole);
    res.status(200).json({ success: true, count: messages.length, data: messages });
  } catch (error) {
    console.error('Konuşma getirme hatası:', error);
    res.status(500).json({ success: false, error: 'Konuşma getirilemedi' });
  }
};

module.exports = {
  createConversation,
  sendMessage,
  getConversation,
  listConversations,
  listConversationsByPatient
};