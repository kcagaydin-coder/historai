const ROLES = {
    SUPER_ADMIN: 'super_admin',
    CLINIC_ADMIN: 'clinic_admin',
    DOCTOR: 'doctor',
    ASSISTANT: 'assistant',
    OPTIVA_SUPPORT: 'optiva_support',
    MASTER_ADMIN: 'master_admin'
  };
  
  const PERMISSIONS = {
    // Hasta İşlemleri
    'patients.view_full': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR, 
      ROLES.MASTER_ADMIN,
      ROLES.ASSISTANT
    ],
    'patients.view_masked': [ROLES.OPTIVA_SUPPORT],
    'patients.create': [
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR, 
      ROLES.ASSISTANT, 
      ROLES.MASTER_ADMIN
    ],
    'patients.update': [
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR, 
      ROLES.MASTER_ADMIN
    ],
    'patients.delete': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.MASTER_ADMIN
    ],
    
    // Randevu İşlemleri
    'appointments.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR, 
      ROLES.ASSISTANT,
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    'appointments.create': [
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR, 
      ROLES.ASSISTANT,
      ROLES.MASTER_ADMIN
    ],
    'appointments.update': [
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR, 
      ROLES.ASSISTANT,
      ROLES.MASTER_ADMIN
    ],
    'appointments.delete': [
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
    
    // Tıbbi Kayıtlar
    'medical_records.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
    'medical_records.create': [ROLES.DOCTOR, ROLES.MASTER_ADMIN],
    'medical_records.update': [ROLES.DOCTOR, ROLES.MASTER_ADMIN],
    
    // Klinik Yönetimi
    'clinic.settings': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'clinic.reports': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    
    // Sistem
    'system.logs': [
      ROLES.SUPER_ADMIN, 
      ROLES.OPTIVA_SUPPORT,
      ROLES.MASTER_ADMIN
    ],
    'system.users': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
      // Fatura İşlemleri
    'transaction.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan faturaları görebilir
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    'transaction.create': [
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan fatura oluşturabilir
      ROLES.MASTER_ADMIN
    ],
    'transaction.update': [
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'transaction.delete': [
      ROLES.SUPER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
  
    // Tedavi İşlemleri
    'treatments.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan tedavileri görebilir (ama detaylı tıbbi notları değil)
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    'treatments.view_details': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
      // ASSISTANT YOK - tıbbi detaylara erişemez
    ],
    'treatments.create': [
      ROLES.DOCTOR, // Sadece doktor tedavi oluşturabilir
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'treatments.update': [
      ROLES.DOCTOR,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'treatments.delete': [
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
    // laboratory İşlemleri
    'laboratory.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan laboratory görebilir (ama detaylı tıbbi notları değil)
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    'laboratory.view_details': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
      // ASSISTANT YOK - tıbbi detaylara erişemez
    ],
    'laboratory.create': [
      ROLES.DOCTOR, // Sadece doktor tedavi oluşturabilir
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'laboratory.update': [
      ROLES.DOCTOR,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'laboratory.delete': [
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
    // Fatura İşlemleri
    'invoices.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan faturaları görebilir
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    'invoices.create': [
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan fatura oluşturabilir
      ROLES.MASTER_ADMIN
    ],
    'invoices.update': [
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'invoices.delete': [
      ROLES.SUPER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    // reçete İşlemleri
    'prescriptions.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan reçete görebilir (ama detaylı tıbbi notları değil)
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    'prescriptions.create': [
      ROLES.DOCTOR, // Sadece doktor tedavi oluşturabilir
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'prescriptions.update': [
      ROLES.DOCTOR,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'prescriptions.delete': [
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
     // Envanter Görüntüleme
    'inventory.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT,
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    
    // Envanter Detayları - Fiyat ve Tedarikçi Bilgileri
    'inventory.view_details': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT,
      ROLES.MASTER_ADMIN
      // OPTIVA_SUPPORT YOK - Hassas bilgileri göremez
    ],
    
    // Ürün Ekleme
    'inventory.create': [
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.ASSISTANT,
      ROLES.MASTER_ADMIN
    ],
    
    // Ürün Güncelleme
    'inventory.update': [
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
    
    // Ürün Silme
    'inventory.delete': [
      ROLES.SUPER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN,
      ROLES.DOCTOR,
    ],
    
    // Stok Hareketi Ekleme
    'inventory.stock_movement': [
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.ASSISTANT,
      ROLES.MASTER_ADMIN
    ],
    
    // Raporlar
    'inventory.reports': [
      ROLES.SUPER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
      // ASSISTANT ve OPTIVA_SUPPORT sınırlı erişim
    ],
    
    // Kategori/Tedarikçi/Birim Yönetimi
    'inventory.manage_categories': [
      ROLES.SUPER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    
    'inventory.manage_suppliers': [
      ROLES.SUPER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    
    'inventory.manage_units': [
      ROLES.SUPER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
     // Tedavi plan İşlemleri
     'treatmentPlans.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.ASSISTANT, // Asistan tedavi planlarını görebilir (ama detaylı tıbbi notları değil)
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT
    ],
    'treatmentPlans.view_details': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
      // ASSISTANT YOK - tıbbi detaylara erişemez
    ],
    'treatmentPlans.create': [
      ROLES.DOCTOR, // Sadece doktor tedavi planı oluşturabilir
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'treatmentPlans.update': [
      ROLES.DOCTOR,
      ROLES.CLINIC_ADMIN,
      ROLES.MASTER_ADMIN
    ],
    'treatmentPlans.delete': [
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
    'treatmentType.create' : [
      ROLES.CLINIC_ADMIN
    ],
    'treatmentType.update' : [
      ROLES.CLINIC_ADMIN
    ],
    'treatmentType.delete' : [
      ROLES.CLINIC_ADMIN
    ],
    'documents.view': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],

    'documents.create': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],

    'documents.update': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],

    'documents.delete': [
      ROLES.SUPER_ADMIN, 
      ROLES.CLINIC_ADMIN, 
      ROLES.DOCTOR,
      ROLES.MASTER_ADMIN
    ],
    'anamnesis.view': [
      ROLES.MASTER_ADMIN,
      ROLES.OPTIVA_SUPPORT,
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR
    ],
    'anamnesis.approve': [
      ROLES.MASTER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR
    ],
    'anamnesis.send': [
      ROLES.MASTER_ADMIN,
      ROLES.CLINIC_ADMIN,
      ROLES.DOCTOR,
      ROLES.ASSISTANT
    ],
    'anamnesis.create': ['public'], // Hasta herkes doldurabilir
  };
  
  module.exports = { ROLES, PERMISSIONS };