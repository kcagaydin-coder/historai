const axios = require('axios');

class SMSService {
  constructor(apiKey, apiHash, sender) {
    this.apiKey = apiKey;
    this.apiHash = apiHash;
    if (sender) {
      const cleaned = sender.trim().replace(/[^A-Za-z0-9]/g, '');
      if (cleaned.length > 11) {
        console.warn(`⚠️ Gönderen adı çok uzun (${cleaned.length} karakter), ilk 11 karakter kullanılacak`);
        this.sender = cleaned.substring(0, 11);
      } else {
        this.sender = cleaned;
      }
    } else {
      this.sender = 'APITEST';
    }
    this.baseURL = 'https://api.iletimerkezi.com/v1';
    
    console.log(`📱 SMS Servisi başlatıldı - Gönderen: "${this.sender}"`);
  }

  // Telefon numarasını temizle ve formatla
  formatPhoneNumber(phone) {
    const cleaned = phone.replace(/\D/g, '');
    
    if (cleaned.startsWith('0')) {
      return cleaned.substring(1);
    }
    
    if (cleaned.startsWith('90')) {
      return cleaned.substring(2);
    }
    
    return cleaned;
  }

  addInvisibleUniqueId(message) {
    // Zero-width space karakterleri ile görünmez unique ID oluştur
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8);
    
    // Her karakteri zero-width space ile ayır (kullanıcı görmez)
    const invisible = (timestamp + random)
      .split('')
      .map(c => c + '\u200B') // Zero-width space
      .join('');
    
    // Mesajın sonuna görünmez ID ekle
    return message.trim() + invisible;
  }

  // Tekil SMS gönder
  async sendSMS(phoneNumber, message, addTimestamp = true) {
    let formattedPhone;
    
    try {
      if (!this.apiKey || !this.apiHash) {
        console.warn('⚠️ SMS API bilgileri eksik - Demo modda çalışıyor');
        return {
          success: true,
          messageId: 'demo-' + Date.now(),
          message: 'SMS başarıyla gönderildi (Demo Mod)',
          status: 'demo'
        };
      }

      formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Telefon numarası validasyonu
      if (formattedPhone.length !== 10) {
        return {
          success: false,
          error: `Geçersiz telefon numarası: ${phoneNumber} (Temizlenmiş: ${formattedPhone})`,
          message: 'SMS gönderilemedi - Geçersiz numara',
          status: 'error'
        };
      }
      
      //Görünmez unique ID ekle
      let finalMessage = message.trim();
      if (addTimestamp) {
        finalMessage = this.addInvisibleUniqueId(message);
      }
      
      console.log(`📱 SMS Gönderiliyor: ${formattedPhone}`);
      console.log(`📤 Gönderen: ${this.sender}`);
      console.log(`📝 Mesaj uzunluğu: ${message.trim().length} karakter (görünür)`);

      const url = `${this.baseURL}/send-sms/get/`;
      const params = {
        key: this.apiKey,
        hash: this.apiHash,
        text: finalMessage,
        receipents: formattedPhone,
        sender: this.sender,
        iys: '1',
        iysList: 'BIREYSEL'
      };

      console.log('İstek parametreleri:', {
        ...params,
        key: '***' + this.apiKey.substring(this.apiKey.length - 4),
        hash: '***' + this.apiHash.substring(this.apiHash.length - 4),
        text: message.trim() // Görünür mesajı logla
      });

      const response = await axios.get(url, { 
        params,
        timeout: 10000
      });

      console.log('📥 İletimerkezi Response:', response.data);

      const responseText = response.data.toString().trim();
      
      const codeMatch = responseText.match(/<code>(\d+)<\/code>/);
      const statusCode = codeMatch ? codeMatch[1] : null;

      if (statusCode === '200') {
        const orderIdMatch = responseText.match(/<id>(\d+)<\/id>/);
        const orderId = orderIdMatch ? orderIdMatch[1] : null;

        console.log('✅ SMS başarıyla gönderildi, Order ID:', orderId);

        return {
          success: true,
          messageId: orderId,
          message: 'SMS başarıyla gönderildi',
          status: 'sent',
          recipient: formattedPhone
        };
      } else {
        const errorMatch = responseText.match(/<message>(.*?)<\/message>/);
        const errorCode = statusCode || 'unknown';
        const errorMessage = errorMatch ? errorMatch[1] : 'Bilinmeyen hata';

        console.error('❌ SMS gönderilemedi:', errorCode, errorMessage);

        const errorDescriptions = {
          '450': `Gönderen adı "${this.sender}" İletimerkezi panelinde onaylı değil veya yanlış yazılmış.`,
          '451': 'Aynı mesaj 10 dakika içinde tekrar gönderilemez (Spam koruması).',
          '452': `Telefon numarası "${formattedPhone}" hatalı, engellenmiş veya IYS'de kayıtlı değil.`,
          '453': 'Mesaj çok uzun (maksimum 7 SMS / ~1120 karakter).',
          '454': 'Mesaj metni boş veya geçersiz.',
          '401': 'API Key veya Hash bilgileri hatalı.',
          '402': 'SMS kredisi yetersiz.',
          '468': 'IYS sorgulaması ayarlanmalı.',
          '469': 'IYS listesi seçilmeli (BIREYSEL/TACIR).',
          '470': 'IYS kodu ayarlanmalı.',
          '471': 'IYS\'de bu alıcı için izin bulunamadı.',
          '472': 'Bu numara İYS\'den ret almış.'
        };

        const detailedError = errorDescriptions[errorCode] || `${errorMessage} (Kod: ${errorCode})`;

        return {
          success: false,
          error: detailedError,
          message: 'SMS gönderilemedi',
          status: 'failed',
          errorCode: errorCode
        };
      }

    } catch (error) {
      console.error('❌ SMS gönderme hatası:', error.message);
      
      if (error.response) {
        console.error('API Response:', error.response.data);
        console.error('Status Code:', error.response.status);
        
        const responseText = error.response.data.toString().trim();
        const codeMatch = responseText.match(/<code>(\d+)<\/code>/);
        const errorCode = codeMatch ? codeMatch[1] : error.response.status.toString();
        const errorMatch = responseText.match(/<message>(.*?)<\/message>/);
        const errorMessage = errorMatch ? errorMatch[1] : 'Bilinmeyen hata';
        
        const errorDescriptions = {
          '450': `Gönderen adı "${this.sender}" İletimerkezi panelinde onaylı değil.`,
          '451': 'Aynı mesaj 10 dakika içinde tekrar gönderilemez.',
          '452': `Telefon numarası ${formattedPhone ? `"${formattedPhone}"` : ''} hatalı veya IYS'de kayıtlı değil.`,
          '453': 'Mesaj çok uzun.',
          '454': 'Mesaj metni boş veya geçersiz.',
          '401': 'API Key veya Hash bilgileri hatalı.',
          '402': 'SMS kredisi yetersiz.',
          '468': 'IYS sorgulaması ayarlanmalı.',
          '469': 'IYS listesi seçilmeli.',
          '470': 'IYS kodu ayarlanmalı.',
          '471': 'IYS\'de bu alıcı için izin bulunamadı.',
          '472': 'Bu numara İYS\'den ret almış.'
        };

        const detailedError = errorDescriptions[errorCode] || `${errorMessage} (Kod: ${errorCode})`;
        
        return {
          success: false,
          error: detailedError,
          message: 'SMS gönderilemedi',
          status: 'error',
          errorCode: errorCode
        };
      }
      
      if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
        return {
          success: false,
          error: 'İletimerkezi API bağlantısı zaman aşımına uğradı.',
          message: 'Bağlantı hatası',
          status: 'error'
        };
      }
      
      return {
        success: false,
        error: error.message,
        message: 'SMS gönderilirken hata oluştu',
        status: 'error'
      };
    }
  }

  // Toplu SMS gönder
  async sendBulkSMS(phoneNumbers, message, addTimestamp = true) {
    try {
      if (!this.apiKey || !this.apiHash) {
        console.warn('⚠️ SMS API bilgileri eksik - Demo modda çalışıyor');
        return {
          success: true,
          messageId: 'demo-bulk-' + Date.now(),
          message: 'Toplu SMS başarıyla gönderildi (Demo Mod)',
          status: 'demo',
          count: phoneNumbers.length
        };
      }

      const formattedPhones = phoneNumbers
        .map(phone => this.formatPhoneNumber(phone))
        .filter(phone => phone.length === 10)
        .join(',');

      if (!formattedPhones) {
        return {
          success: false,
          error: 'Geçerli telefon numarası bulunamadı',
          message: 'Toplu SMS gönderilemedi',
          status: 'error'
        };
      }

      // Görünmez unique ID ekle
      let finalMessage = message.trim();
      if (addTimestamp) {
        finalMessage = this.addInvisibleUniqueId(message);
      }

      console.log(`📱 Toplu SMS Gönderiliyor: ${phoneNumbers.length} kişi`);

      const url = `${this.baseURL}/send-sms/get/`;
      const params = {
        key: this.apiKey,
        hash: this.apiHash,
        text: finalMessage,
        receipents: formattedPhones,
        sender: this.sender,
        iys: '1',
        iysList: 'BIREYSEL'
      };

      const response = await axios.get(url, { 
        params,
        timeout: 15000
      });

      const responseText = response.data.toString().trim();
      const codeMatch = responseText.match(/<code>(\d+)<\/code>/);
      const statusCode = codeMatch ? codeMatch[1] : null;

      if (statusCode === '200') {
        const orderIdMatch = responseText.match(/<id>(\d+)<\/id>/);
        const orderId = orderIdMatch ? orderIdMatch[1] : null;

        console.log('✅ Toplu SMS başarıyla gönderildi, Order ID:', orderId);

        return {
          success: true,
          messageId: orderId,
          message: 'Toplu SMS başarıyla gönderildi',
          status: 'sent',
          count: phoneNumbers.length
        };
      } else {
        const errorMatch = responseText.match(/<message>(.*?)<\/message>/);
        const errorMessage = errorMatch ? errorMatch[1] : 'Bilinmeyen hata';
        const errorCode = statusCode || 'unknown';

        console.error('❌ Toplu SMS gönderilemedi:', errorCode, errorMessage);

        return {
          success: false,
          error: `${errorMessage} (Kod: ${errorCode})`,
          message: 'Toplu SMS gönderilemedi',
          status: 'failed',
          errorCode: errorCode
        };
      }

    } catch (error) {
      console.error('❌ Toplu SMS gönderme hatası:', error.message);
      return {
        success: false,
        error: error.message,
        message: 'Toplu SMS gönderilirken hata oluştu',
        status: 'error'
      };
    }
  }

  // SMS gönderimini iptal et
  async cancelOrder(orderId) {
    try {
      if (!this.apiKey || !this.apiHash) {
        return {
          success: false,
          message: 'API bilgileri eksik'
        };
      }

      const url = `${this.baseURL}/cancel-order/json`;
      const payload = {
        request: {
          authentication: {
            key: this.apiKey,
            hash: this.apiHash
          },
          order: {
            id: orderId
          }
        }
      };

      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.data?.response?.status?.code === 200) {
        console.log('✅ SMS gönderimi iptal edildi, Order ID:', orderId);
        return {
          success: true,
          message: 'SMS gönderimi iptal edildi'
        };
      } else {
        return {
          success: false,
          message: response.data?.response?.status?.message || 'İptal işlemi başarısız'
        };
      }

    } catch (error) {
      console.error('❌ SMS iptal hatası:', error.message);
      return {
        success: false,
        error: error.message,
        message: 'SMS iptal edilirken hata oluştu'
      };
    }
  }

  // Test SMS gönder
  async sendTestSMS(phoneNumber) {
    const testMessage = `Test mesajı - ${this.sender}
Bu bir test mesajıdır.
Tarih: ${new Date().toLocaleString('tr-TR')}`;
    return await this.sendSMS(phoneNumber, testMessage);
  }

  // SMS karakter sayısı hesapla
  calculateSMSCount(message) {
    const turkishChars = /[ğĞüÜşŞıİöÖçÇ]/;
    const hasTurkish = turkishChars.test(message);
    
    const maxLength = hasTurkish ? 70 : 160;
    const count = Math.ceil(message.length / maxLength);
    
    return {
      length: message.length,
      count: count,
      maxPerSMS: maxLength,
      hasTurkishChars: hasTurkish
    };
  }
}

// Tenant bazlı SMS servisi oluştur
const createSMSService = (settings) => {
  if (!settings) {
    return new SMSService(null, null, 'APITEST');
  }

  return new SMSService(
    settings.sms_api_key,
    settings.sms_api_hash,
    settings.sms_sender_name || 'APITEST'
  );
};

// Scheduler için helper fonksiyon
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const sendSMSWithSettings = async (tenantId, phoneNumber, message) => {
  try {
    const db = require('../config/db');
    
    const settingsQuery = `
      SELECT sms_api_key, sms_api_hash, sms_sender_name 
      FROM notification_settings 
      WHERE tenant_id = $1
    `;
    const result = await db.query(settingsQuery, [tenantId]);
    
    const tenantService = (result.rows.length === 0 || !result.rows[0].sms_api_key)
      ? defaultSMSService
      : createSMSService(result.rows[0]);
      
    // 451 hatasını önlemek için mesajlar arasına 2 saniye boşluk
    await sleep(2000); 
    return await tenantService.sendSMS(phoneNumber, message);
    
  } catch (error) {
    console.error('❌ SMS gönderim hatası:', error);
    return { success: false, error: error.message };
  }
};

// Global default servis
const defaultSMSService = new SMSService(
  process.env.SMS_API_KEY || null,
  process.env.SMS_API_HASH || null,
  process.env.SMS_SENDER || 'APITEST'
);

module.exports = {
  SMSService,
  createSMSService,
  defaultSMSService,
  sendSMS: (phone, message) => defaultSMSService.sendSMS(phone, message),
  sendTestSMS: (phone) => defaultSMSService.sendTestSMS(phone),
  sendSMSWithSettings
};