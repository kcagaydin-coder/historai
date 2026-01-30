const axios = require('axios');

class AIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    this.model = 'gpt-4o';
    this.baseURL = 'https://api.openai.com/v1/chat/completions';
  }

  // Anamnez formunu analiz et
  async analyzeAnamnesis(anamnesisData) {
    try {
      if (!this.apiKey) {
        console.warn('⚠️ OpenAI API key bulunamadı - Demo mod');
        return this.getDemoAnalysis(anamnesisData);
      }

      // Anamnez verisini metne çevir
      const anamnesisText = this.formatAnamnesisForAI(anamnesisData);

      const prompt = `
Sen bir diş hekimi asistanı AI'sın. Aşağıdaki hasta anamnez formunu analiz et ve diş hekimi için detaylı bir özet hazırla.

${anamnesisText}

Lütfen şu formatta JSON yanıt ver:
{
  "summary": "Hastanın genel durumu hakkında özet (2-3 cümle)",
  "risk_level": "low/medium/high - Risk seviyesi",
  "important_notes": "Diş hekiminin dikkat etmesi gereken önemli noktalar",
  "treatment_considerations": "Tedavi planlaması için öneriler",
  "precautions": "Alınması gereken önlemler (varsa)",
  "medical_alerts": "Tıbbi uyarılar ve alerjiler (varsa)",
  "recommendations": "Hastaya özel öneriler"
}

Risk seviyesi değerlendirmesi:
- LOW: Normal hasta, özel bir durum yok
- MEDIUM: Kronik hastalık, alerji veya hafif risk faktörü var
- HIGH: Ciddi sağlık sorunu, yüksek risk faktörü, acil dikkat gerekiyor
`;

      const response = await axios.post(
        this.baseURL,
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content: 'Sen profesyonel bir diş hekimi asistanı AI\'sın. Hasta anamnez formlarını analiz edip doktorlara yardımcı oluyorsun. Yanıtların her zaman Türkçe, net ve profesyonel olmalı.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3, // Daha tutarlı sonuçlar için düşük
          max_tokens: 1000,
          response_format: { type: 'json_object' }
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const aiResponse = JSON.parse(response.data.choices[0].message.content);

      console.log('✅ AI Analiz tamamlandı');

      return {
        age: anamnesisData.age,
        gender: anamnesisData.gender,
        summary: aiResponse.summary || 'Analiz tamamlandı',
        risk_level: aiResponse.risk_level || 'low',
        important_notes: aiResponse.important_notes || 'Not yok',
        treatment_considerations: aiResponse.treatment_considerations || '',
        precautions: aiResponse.precautions || '',
        medical_alerts: aiResponse.medical_alerts || '',
        recommendations: aiResponse.recommendations || '',
        analyzed_at: new Date().toISOString()
      };

    } catch (error) {
      console.error('❌ AI Analiz hatası:', error.message);
      
      // Hata durumunda basit bir analiz döndür
      return this.getFallbackAnalysis(anamnesisData);
    }
  }

  // Anamnez verisini AI için formatla
  formatAnamnesisForAI(data) {
    return `
HASTA BİLGİLERİ:
- Ad: ${data.name}
- Yaş: ${data.age}
- Cinsiyet: ${data.gender}
- Genel Şikayet: ${data.general_complaint || 'Belirtilmemiş'}

SORULARIN CEVAPLARI:

1. Ağız/diş ağrısı, hassasiyet, şişlik: ${data.q1_pain ? 'EVET' : 'Hayır'}

2. Tatlı, ekşi, sıcak-soğuk hassasiyeti: ${data.q2_sensitivity ? 'EVET' : 'Hayır'}

3. Çene, yüz, eklem ağrısı/çıtırtı: ${data.q3_jaw_pain ? 'EVET' : 'Hayır'}

4. İltihaplanma belirtileri: ${data.q4_inflammation ? 'EVET' : 'Hayır'}

5. Protez/restorasyon sorunu: ${data.q5_prosthesis_problem ? 'EVET' : 'Hayır'}
   ${data.q5_prosthesis_details ? `Detay: ${data.q5_prosthesis_details}` : ''}

6. İlaç kullanımı: ${data.q6_medication ? 'EVET' : 'Hayır'}
   ${data.q6_medication_details ? `İlaçlar: ${data.q6_medication_details}` : ''}

7. Kronik hastalık: ${data.q7_chronic_disease ? 'EVET' : 'Hayır'}
   ${data.q7_disease_details ? `Hastalıklar: ${data.q7_disease_details}` : ''}

8. Alerji: ${data.q8_allergies ? 'EVET' : 'Hayır'}
   ${data.q8_allergy_details ? `Alerjiler: ${data.q8_allergy_details}` : ''}

9. Gastrointestinal sorun: ${data.q9_gastrointestinal ? 'EVET' : 'Hayır'}
   ${data.q9_gastrointestinal_details ? `Detay: ${data.q9_gastrointestinal_details}` : ''}

10. Sigara: ${data.q10_smoking ? 'EVET' : 'Hayır'}
    ${data.q10_smoking_amount ? `Günlük: ${data.q10_smoking_amount} adet` : ''}

11. Alkol: ${data.q11_alcohol ? 'EVET' : 'Hayır'}
    ${data.q11_alcohol_details ? `Detay: ${data.q11_alcohol_details}` : ''}

12. Gebelik/Menopoz: ${data.q12_pregnancy_menopause ? 'EVET' : 'Hayır'}
    ${data.q12_pregnancy_details ? `Detay: ${data.q12_pregnancy_details}` : ''}

13. Aile otoimmün hastalık geçmişi: ${data.q13_family_autoimmune ? 'EVET' : 'Hayır'}
    ${data.q13_autoimmune_details ? `Detay: ${data.q13_autoimmune_details}` : ''}

14. Kardiyovasküler sorun: ${data.q14_cardiovascular ? 'EVET' : 'Hayır'}
    ${data.q14_cardiovascular_details ? `Detay: ${data.q14_cardiovascular_details}` : ''}

15. Bağışıklık sistemi sorunu: ${data.q15_immune_system ? 'EVET' : 'Hayır'}
    ${data.q15_immune_details ? `Detay: ${data.q15_immune_details}` : ''}
`;
  }

  // Demo analiz (API key yoksa)
  getDemoAnalysis(data) {
    let riskLevel = 'low';
    let importantNotes = [];

    if (data.q7_chronic_disease || data.q8_allergies) riskLevel = 'medium';
    if (data.q14_cardiovascular || data.q15_immune_system) riskLevel = 'high';

    if (data.q8_allergies) importantNotes.push('Hasta alerjisi var');
    if (data.q7_chronic_disease) importantNotes.push('Kronik hastalık mevcut');
    if (data.q10_smoking) importantNotes.push('Sigara kullanıyor');

    return {
      age: data.age,
      gender: data.gender,
      summary: `${data.age} yaşında ${data.gender} hasta. Genel şikayet: ${data.general_complaint || 'Belirtilmemiş'}`,
      risk_level: riskLevel,
      important_notes: importantNotes.join(', ') || 'Özel not yok',
      treatment_considerations: 'Detaylı muayene önerilir',
      precautions: 'Standart önlemler',
      medical_alerts: data.q8_allergies ? 'Alerji var!' : 'Yok',
      recommendations: 'Rutin kontrol',
      analyzed_at: new Date().toISOString()
    };
  }

  // Hata durumunda fallback analiz
  getFallbackAnalysis(data) {
    return {
      age: data.age,
      gender: data.gender,
      summary: 'AI analizi şu anda kullanılamıyor. Lütfen formu manuel olarak inceleyin.',
      risk_level: 'medium',
      important_notes: 'Manuel inceleme gerekiyor',
      treatment_considerations: 'Form detaylarını inceleyin',
      precautions: 'Standart önlemler',
      medical_alerts: 'AI analizi yapılamadı',
      recommendations: 'Manuel değerlendirme',
      analyzed_at: new Date().toISOString()
    };
  }
}

module.exports = new AIService();