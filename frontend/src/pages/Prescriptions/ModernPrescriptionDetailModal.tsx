import React from 'react';
import { Modal, Stack, Group, Button, Table } from '@mantine/core';
import { IconPrinter, IconDownload, IconMail } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';

const ModernPrescriptionDetailModal = ({ opened, onClose, prescription }: any) => {
  const handlePrint = () => {
    if (!prescription) return;

    const medicationsHtml = prescription.medications?.map((m: any, idx: number) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${m.name}</td>
        <td>${m.dosage}</td>
        <td>${m.duration} gün</td>
        <td>${m.frequency} kez/gün</td>
      </tr>
    `).join('') || '';

    const htmlContent = `
      <html>
        <head>
          <title>Reçete - ${prescription.id}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding:30px; color:#333; }
            h2, h3 { color:#228be6; margin:5px 0; }
            table { width:100%; border-collapse:collapse; margin-bottom:20px; }
            th, td { text-align:center; padding:5px; border-bottom:1px solid #ccc; }
            th { border-bottom:2px solid #228be6; }
          </style>
        </head>
        <body>
          <div style="text-align:center; margin-bottom:25px;">
            <h2>HistorAI Clinic</h2>
            <div>Sağlık Hizmetleri • Tel: 0212 123 45 67</div>
            <div>info@historaiclinic.com • www.historaiclinic.com</div>
          </div>

          <h3>Hasta Bilgileri</h3>
          <div>${prescription.patient_name}</div>
          <div>Hasta ID: #${prescription.patient_id}</div>
          <div>Doktor: ${prescription.doctor_name}</div>

          <h3>Tanı</h3>
          <div>${prescription.diagnosis}</div>

          <h3>İlaçlar / Tedaviler</h3>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>İlaç / Tedavi</th>
                <th>Doz</th>
                <th>Süre (gün)</th>
                <th>Günlük Kullanım</th>
              </tr>
            </thead>
            <tbody>
              ${medicationsHtml}
            </tbody>
          </table>

          ${prescription.notes ? `<div><strong>Notlar:</strong> ${prescription.notes}</div>` : ''}

          <div style="text-align:center; font-size:12px; color:#868e96; margin-top:20px;">
            Bu reçete elektronik ortamda oluşturulmuştur. Yasal geçerliliği vardır.
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open("", "", "width=900,height=700");
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleDownloadPDF = async () => {
    if (!prescription) return;

    try {
      notifications.show({ 
        title: "PDF Oluşturuluyor", 
        message: "Reçete PDF olarak hazırlanıyor...", 
        color: "blue",
        loading: true,
        id: 'pdf-download'
      });

      const medicationsHtml = prescription.medications?.map((m: any, idx: number) => `
        <tr>
          <td>${idx + 1}</td>
          <td>${m.name}</td>
          <td>${m.dosage}</td>
          <td>${m.duration} gün</td>
          <td>${m.frequency} kez/gün</td>
        </tr>
      `).join('') || '';

      const htmlContent = `
        <html>
          <head>
            <title>Reçete - ${prescription.id}</title>
            <style>
              body { font-family: 'Segoe UI', Arial, sans-serif; padding:30px; color:#333; }
              h2, h3 { color:#228be6; margin:5px 0; }
              table { width:100%; border-collapse:collapse; margin-bottom:20px; }
              th, td { text-align:center; padding:5px; border-bottom:1px solid #ccc; }
              th { border-bottom:2px solid #228be6; }
            </style>
          </head>
          <body>
            <div style="text-align:center; margin-bottom:25px;">
              <h2>HistorAI Clinic</h2>
              <div>Sağlık Hizmetleri • Tel: 0212 123 45 67</div>
              <div>info@historaiclinic.com • www.historaiclinic.com</div>
            </div>

            <h3>Hasta Bilgileri</h3>
            <div>${prescription.patient_name}</div>
            <div>Hasta ID: #${prescription.patient_id}</div>
            <div>Doktor: ${prescription.doctor_name}</div>

            <h3>Tanı</h3>
            <div>${prescription.diagnosis}</div>

            <h3>İlaçlar / Tedaviler</h3>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>İlaç / Tedavi</th>
                  <th>Doz</th>
                  <th>Süre (gün)</th>
                  <th>Günlük Kullanım</th>
                </tr>
              </thead>
              <tbody>
                ${medicationsHtml}
              </tbody>
            </table>

            ${prescription.notes ? `<div><strong>Notlar:</strong> ${prescription.notes}</div>` : ''}

            <div style="text-align:center; font-size:12px; color:#868e96; margin-top:20px;">
              Bu reçete elektronik ortamda oluşturulmuştur. Yasal geçerliliği vardır.
            </div>
          </body>
        </html>
      `;

      // HTML içeriğini Blob olarak oluştur
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      
      // İndirme bağlantısı oluştur
      const link = document.createElement('a');
      link.href = url;
      link.download = `recete_${prescription.id}_${prescription.patient_name}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      notifications.update({ 
        id: 'pdf-download',
        title: "PDF İndirildi", 
        message: "Reçete başarıyla indirildi!", 
        color: "green",
        loading: false,
        autoClose: 3000
      });
    } catch (error) {
      notifications.update({ 
        id: 'pdf-download',
        title: "Hata", 
        message: "PDF oluşturulurken bir hata oluştu.", 
        color: "red",
        loading: false,
        autoClose: 3000
      });
    }
  };

  const handleSendEmail = async () => {
    if (!prescription) return;

    try {
      notifications.show({ 
        title: "E-posta Gönderiliyor", 
        message: "Reçete hastaya e-posta ile gönderiliyor...", 
        color: "blue",
        loading: true,
        id: 'email-send'
      });

      // E-posta içeriği hazırla
      const emailSubject = `Reçete #${prescription.id} - ${prescription.patient_name}`;
      const emailBody = `
Sayın ${prescription.patient_name},

Reçete bilgileriniz aşağıdadır:

Hasta ID: ${prescription.patient_id}
Doktor: ${prescription.doctor_name}
Tanı: ${prescription.diagnosis}

İlaçlar:
${prescription.medications?.map((m: any, idx: number) => 
  `${idx + 1}. ${m.name} - ${m.dosage} - ${m.duration} gün - ${m.frequency} kez/gün`
).join('\n')}

${prescription.notes ? `Notlar: ${prescription.notes}` : ''}

Sağlıklı günler dileriz.

HistorAI Clinic
Tel: 0212 123 45 67
info@historaiclinic.com
      `.trim();

      // mailto: link ile e-posta istemcisini aç
      const mailtoLink = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
      window.location.href = mailtoLink;

      // Simülasyon için 1 saniye bekle
      await new Promise(resolve => setTimeout(resolve, 1000));

      notifications.update({ 
        id: 'email-send',
        title: "E-posta Hazır", 
        message: "E-posta istemciniz açıldı. Alıcı adresini ekleyip gönderebilirsiniz.", 
        color: "green",
        loading: false,
        autoClose: 4000
      });
    } catch (error) {
      notifications.update({ 
        id: 'email-send',
        title: "Hata", 
        message: "E-posta gönderilirken bir hata oluştu.", 
        color: "red",
        loading: false,
        autoClose: 3000
      });
    }
  };

  if (!prescription) return null;

  return (
    <Modal opened={opened} onClose={onClose} size="xl" title={`Reçete #${prescription.id}`}>
      <Stack gap="md">
        <Group justify="flex-end">
          <Button leftSection={<IconPrinter size={16} />} variant="light" onClick={handlePrint} size="sm">Yazdır</Button>
          <Button leftSection={<IconDownload size={16} />} variant="light" onClick={handleDownloadPDF} size="sm">PDF İndir</Button>
          <Button leftSection={<IconMail size={16} />} variant="filled" onClick={handleSendEmail} size="sm">E-posta Gönder</Button>
        </Group>

        <div style={{ padding:'15px', background:'#f9f9f9', borderRadius:'8px' }}>
          <div><strong>Hasta:</strong> {prescription.patient_name} (ID: {prescription.patient_id})</div>
          <div><strong>Doktor:</strong> {prescription.doctor_name}</div>
          <div><strong>Tanı:</strong> {prescription.diagnosis}</div>

          <Table striped highlightOnHover style={{ textAlign: 'center' }}>
            <thead>
              <tr>
                <th>#</th>
                <th>İlaç / Tedavi</th>
                <th>Doz</th>
                <th>Süre (gün)</th>
                <th>Günlük Kullanım</th>
              </tr>
            </thead>
            <tbody>
              {prescription.medications?.map((m: any, idx: number) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>{m.name}</td>
                  <td>{m.dosage}</td>
                  <td>{m.duration}</td>
                  <td>{m.frequency}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          {prescription.notes && <div style={{ marginTop:'10px', background:'#fff8e1', padding:'10px', borderRadius:'6px' }}>
            <strong>Notlar:</strong> {prescription.notes}
          </div>}
        </div>
      </Stack>
    </Modal>
  );
};

export default ModernPrescriptionDetailModal;