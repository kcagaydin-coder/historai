const db = require('../config/db');

// Yeni fatura oluştur
const createInvoice = async (invoiceData) => {
  const {
    patient_id,
    invoice_date,
    due_date,
    total_amount,
    discount,
    tax,
    notes,
    status,
    user_id,
    tenant_id,
    treatments,
    paid_amount,
    payment_method,
  } = invoiceData;

  const client = await db.getClient();
  
  const amountToPay = total_amount || 0;
  const paid = paid_amount || 0;
  const remaining_amount = amountToPay - paid;
  
  let final_status = status || 'pending';
  if (paid > 0) {
      final_status = remaining_amount <= 0 ? 'paid' : 'partially_paid';
  }

  try {
    await client.query('BEGIN');

    const invoiceQuery = `
      INSERT INTO invoices (
        patient_id, invoice_date, due_date, total_amount,
        discount, tax, notes, status, user_id, tenant_id, paid_amount, remaining_amount
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `;
    const invoiceValues = [
      patient_id,
      invoice_date || new Date(),
      due_date,
      amountToPay,
      discount || 0,
      tax || 0,
      notes,
      final_status,
      user_id,
      tenant_id,
      paid,
      remaining_amount,
    ];
    const invoiceResult = await client.query(invoiceQuery, invoiceValues);
    const invoice = invoiceResult.rows[0];

    if (treatments && treatments.length > 0) {
      for (const t of treatments) {
        // Sadece mevcut treatment_id varsa işlem yap
        if (!t.treatment_id) {
          console.warn('⚠️ Treatment ID olmayan kayıt atlandı:', t);
          continue; // Bu kaydı atla
        }

        const unitPrice = t.price || 0;
        const quantity = t.quantity || 1;
        const subtotal = unitPrice * quantity;

        await client.query(
          `INSERT INTO invoice_treatments 
           (invoice_id, treatment_id, unit_price, quantity, subtotal, tenant_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            invoice.id,
            t.treatment_id,
            unitPrice,
            quantity,
            subtotal,
            tenant_id
          ]
        );
      }
    }
    if (paid > 0) {
      await client.query(
          `INSERT INTO payments (
             invoice_id, amount, payment_date, payment_method, created_by, patient_id, cashbox_id, tenant_id 
           ) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
             invoice.id, 
             paid, 
             invoice_date || new Date(), 
             payment_method || '', 
             user_id,
             patient_id,
             1,
             tenant_id
          ]
      );
    }

    await client.query('COMMIT');
    return invoice;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Fatura oluşturma hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

const getAllInvoices = async (tenant_id, userRole) => {
  try {
    let query = `
      SELECT 
        i.*,
        p.first_name AS patient_first_name,
        p.last_name AS patient_last_name,
        u.first_name AS user_first_name,
        u.last_name AS user_last_name,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
              'id', it.id,
              'treatment_id', it.treatment_id,
              'treatment_name', COALESCE(t.description, tt.name, 'Tedavi'),
              'treatment_type_id', t.treatment_type_id,
              'unit_price', it.unit_price,
              'quantity', it.quantity,
              'subtotal', it.subtotal,
              'treatment_date', t.treatment_date
          )) FILTER (WHERE it.id IS NOT NULL),
          '[]'
        ) AS treatments,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
              'id', pay.id,
              'amount', pay.amount,
              'payment_method', pay.payment_method,
              'payment_date', pay.payment_date,
              'notes', pay.notes
          )) FILTER (WHERE pay.id IS NOT NULL),
          '[]'
        ) AS payments
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id
      LEFT JOIN users u ON i.user_id = u.id
      LEFT JOIN invoice_treatments it ON it.invoice_id = i.id
      LEFT JOIN treatments t ON it.treatment_id = t.id
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
      LEFT JOIN payments pay ON pay.invoice_id = i.id
    `;
    
    const params = [];
    
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (!hasFullAccess && tenant_id) {
      query += `
        WHERE i.tenant_id = $1
        AND p.tenant_id = $1
        AND (u.tenant_id = $1 OR u.tenant_id IS NULL)
        AND (it.tenant_id = $1 OR it.tenant_id IS NULL)
        AND (t.tenant_id = $1 OR t.tenant_id IS NULL)
        AND (tt.tenant_id = $1 OR tt.tenant_id IS NULL)
        AND (pay.tenant_id = $1 OR pay.tenant_id IS NULL)
      `;
      params.push(tenant_id);
    }

    query += `
      GROUP BY i.id, p.first_name, p.last_name, u.first_name, u.last_name
      ORDER BY i.invoice_date DESC
    `;
    
    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Faturaları getirme hatası:', error);
    throw error;
  }
};

// ID'ye göre fatura getir
const getInvoiceById = async (id, tenant_id) => {
  try {
    const query = `
      SELECT i.*, 
        p.first_name AS patient_first_name, p.last_name AS patient_last_name,
        u.first_name AS user_first_name, u.last_name AS user_last_name
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id AND p.tenant_id = $2
      LEFT JOIN users u ON i.user_id = u.id AND u.tenant_id = $2
      WHERE i.id = $1 AND i.tenant_id = $2
    `;
    
    const result = await db.query(query, [id, tenant_id]);
    
    if (result.rows.length === 0) return null;

    const invoice = result.rows[0];

    const treatmentsQuery = `
      SELECT 
        it.id,
        it.invoice_id,
        it.treatment_id,
        it.quantity,
        it.unit_price,
        it.subtotal,
        it.created_at,
        t.description as treatment_description,
        t.treatment_type_id,
        t.treatment_date,
        t.tooth_number,
        t.tooth_count,
        tt.name as treatment_name,
        tt.price as treatment_type_price
      FROM invoice_treatments it
      LEFT JOIN treatments t ON it.treatment_id = t.id AND t.tenant_id = $2
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id AND tt.tenant_id = $2
      WHERE it.invoice_id = $1 AND it.tenant_id = $2
    `;
    
    const treatmentsResult = await db.query(treatmentsQuery, [id, tenant_id]);

    const paymentsQuery = `
      SELECT * FROM payments
      WHERE invoice_id = $1 AND tenant_id = $2
      ORDER BY payment_date ASC
    `;
    
    const paymentsResult = await db.query(paymentsQuery, [id, tenant_id]);

    invoice.treatments = treatmentsResult.rows;
    invoice.payments = paymentsResult.rows;
    
    return invoice;
  } catch (error) {
    console.error('Fatura getirme hatası:', error);
    throw error;
  }
};
// Hastaya göre fatura getir
const getInvoicesByPatient = async (patient_id, tenant_id) => {
  try {
    const query = `
      SELECT i.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id AND p.tenant_id = $2
      LEFT JOIN users u ON i.user_id = u.id AND u.tenant_id = $2
      WHERE i.patient_id = $1 AND i.tenant_id = $2
      ORDER BY i.invoice_date DESC
    `;
    
    const result = await db.query(query, [patient_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Hasta faturalarını getirme hatası:', error);
    throw error;
  }
};

// Duruma göre fatura getir
const getInvoicesByStatus = async (status, tenant_id) => {
  try {
    const query = `
      SELECT i.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id AND p.tenant_id = $2
      LEFT JOIN users u ON i.user_id = u.id AND u.tenant_id = $2
      WHERE i.status = $1 AND i.tenant_id = $2
      ORDER BY i.invoice_date DESC
    `;
    
    const result = await db.query(query, [status, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Durum bazlı faturaları getirme hatası:', error);
    throw error;
  }
};

// Tarih aralığına göre fatura getir
const getInvoicesByDateRange = async (start_date, end_date, tenant_id) => {
  try {
    const query = `
      SELECT i.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id AND p.tenant_id = $3
      LEFT JOIN users u ON i.user_id = u.id AND u.tenant_id = $3
      WHERE i.invoice_date BETWEEN $1 AND $2 AND i.tenant_id = $3
      ORDER BY i.invoice_date DESC
    `;
    
    const result = await db.query(query, [start_date, end_date, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Tarih aralığına göre faturaları getirme hatası:', error);
    throw error;
  }
};

// Vadesi geçmiş faturaları getir
const getOverdueInvoices = async (tenant_id) => {
  try {
    const query = `
      SELECT i.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name,
        (
          SELECT SUM(amount) 
          FROM payments 
          WHERE invoice_id = i.id AND tenant_id = $1
        ) as total_paid
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id AND p.tenant_id = $1
      LEFT JOIN users u ON i.user_id = u.id AND u.tenant_id = $1
      WHERE i.due_date < CURRENT_DATE
      AND (i.status = 'pending' OR i.status = 'partially_paid')
      AND i.tenant_id = $1
      ORDER BY i.due_date ASC
    `;
    
    const result = await db.query(query, [tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Vadesi geçmiş faturaları getirme hatası:', error);
    throw error;
  }
};

// Fatura güncelle
const updateInvoice = async (id, invoiceData, tenant_id) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const {
      patient_id,
      invoice_date,
      due_date,
      total_amount,
      discount,
      tax,
      notes,
      status,
      user_id,
      paid_amount,
      treatments = [],
      payment_method,
    } = invoiceData;

    const amountToPay = total_amount || 0;
    const paid = paid_amount || 0;
    const remaining_amount = amountToPay - paid;

    let final_status = status || 'pending';
    if (paid > 0) {
      final_status = remaining_amount <= 0 ? 'paid' : 'partially_paid';
    }

    const invoiceQuery = `
      UPDATE invoices
      SET patient_id = $1,
          invoice_date = $2,
          due_date = $3,
          total_amount = $4,
          discount = $5,
          tax = $6,
          notes = $7,
          status = $8,
          paid_amount = $9,
          remaining_amount = $10,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $11 AND tenant_id = $12
      RETURNING *
    `;
    const invoiceValues = [
      patient_id,
      invoice_date,
      due_date,
      amountToPay,
      discount || 0,
      tax || 0,
      notes || '',
      final_status,
      paid,
      remaining_amount,
      id,
      tenant_id,
    ];

    const result = await client.query(invoiceQuery, invoiceValues);
    if (result.rows.length === 0) throw new Error('Fatura bulunamadı');
    const invoice = result.rows[0];

    // Eski tedavileri sil
    await client.query(
      `DELETE FROM invoice_treatments WHERE invoice_id = $1 AND tenant_id = $2`,
      [id, tenant_id]
    );

    // Yeni tedavileri ekle
    for (const t of treatments) {
      const unitPrice = t.price || 0;
      const quantity = t.quantity || 1;
      const subtotal = unitPrice * quantity;

      let treatmentIdToUse = null;
      
      if (t.id_type) {
        const checkType = await client.query(
          'SELECT id FROM treatment_types WHERE id = $1 AND tenant_id = $2',
          [t.id_type, tenant_id]
        );
        
        if (checkType.rows.length > 0) {
          // ✅ treatments tablosunda quantity yok
          const newTreatment = await client.query(
            `INSERT INTO treatments 
             (patient_id, treatment_type_id, description, price, status, tenant_id, treatment_date, doctor_id)
             VALUES ($1, $2, $3, $4, 'completed', $5, $6, $7)
             RETURNING id`,
            [
              patient_id,
              t.id_type,
              t.description || t.name || 'Fatura kalemi',
              unitPrice,
              tenant_id,
              invoice_date || new Date(),
              user_id
            ]
          );
          treatmentIdToUse = newTreatment.rows[0].id;
        } else {
          treatmentIdToUse = t.id_type;
        }
      }

      await client.query(
        `INSERT INTO invoice_treatments 
         (invoice_id, treatment_id, unit_price, quantity, subtotal, tenant_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          id,
          treatmentIdToUse,
          unitPrice,
          quantity,
          subtotal,
          tenant_id
        ]
      );
    }

    // Ödeme güncelle
    if (paid > 0) {
      const existingPayments = await client.query(
        `SELECT id FROM payments WHERE invoice_id = $1 AND tenant_id = $2`,
        [id, tenant_id]
      );

      if (existingPayments.rows.length === 0) {
        await client.query(
          `INSERT INTO payments (
             invoice_id, amount, payment_date, payment_method, created_by, patient_id, cashbox_id, tenant_id
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            id,
            paid,
            invoice_date || new Date(),
            payment_method || '',
            user_id,
            patient_id,
            1,
            tenant_id,
          ]
        );
      } else {
        await client.query(
          `UPDATE payments
           SET amount = $1, payment_method = $2, updated_at = CURRENT_TIMESTAMP
           WHERE invoice_id = $3 AND tenant_id = $4`,
          [paid, payment_method || '', id, tenant_id]
        );
      }
    }

    await client.query('COMMIT');
    return invoice;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Fatura güncelleme hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Fatura durumu güncelle
const updateInvoiceStatus = async (id, status, tenant_id) => {
  try {
    const query = `
      UPDATE invoices
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND tenant_id = $3
      RETURNING *
    `;
    
    const result = await db.query(query, [status, id, tenant_id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Fatura durumu güncelleme hatası:', error);
    throw error;
  }
};

// Fatura sil
const deleteInvoice = async (id, tenant_id) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM invoice_treatments WHERE invoice_id = $1 AND tenant_id = $2', [id, tenant_id]);
    
    await client.query('DELETE FROM payments WHERE invoice_id = $1 AND tenant_id = $2', [id, tenant_id]);
    
    const query = 'DELETE FROM invoices WHERE id = $1 AND tenant_id = $2 RETURNING *';
    const result = await client.query(query, [id, tenant_id]);
    
    await client.query('COMMIT');
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Fatura silme hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Yeni ödeme ekle
const createPayment = async (paymentData) => {
  const {
    invoice_id,
    amount,
    payment_date,
    payment_method,
    reference,
    notes,
    user_id,
    tenant_id
  } = paymentData;

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const invoiceResult = await client.query('SELECT * FROM invoices WHERE id = $1 AND tenant_id = $2', [invoice_id, tenant_id]);
    
    if (invoiceResult.rows.length === 0) {
      throw new Error(`ID'si ${invoice_id} olan fatura bulunamadı`);
    }
    
    const invoice = invoiceResult.rows[0];
    
    const paymentsResult = await client.query('SELECT SUM(amount) as total_paid FROM payments WHERE invoice_id = $1 AND tenant_id = $2', [invoice_id, tenant_id]);
    const totalPaid = Number(paymentsResult.rows[0].total_paid) || 0;
    const newTotalPaid = totalPaid + Number(amount);
    
    const invoiceTotal = Number(invoice.total_amount);
    
    if (newTotalPaid > invoiceTotal) {
      throw new Error(`Ödeme miktarı fatura tutarını aşıyor. Fatura tutarı: ${invoiceTotal}, Toplam ödenen: ${totalPaid}, Yeni ödeme: ${amount}`);
    }
    
    const paymentQuery = `
      INSERT INTO payments (
        invoice_id, amount, payment_date, payment_method,
        reference, notes, user_id, tenant_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const paymentValues = [
      invoice_id,
      amount,
      payment_date || new Date(),
      payment_method,
      reference,
      notes,
      user_id,
      tenant_id
    ];
    
    const paymentResult = await client.query(paymentQuery, paymentValues);
    const payment = paymentResult.rows[0];
    
    let newStatus = invoice.status;
    
    if (newTotalPaid >= invoiceTotal) {
      newStatus = 'paid';
    } else if (newTotalPaid > 0) {
      newStatus = 'partially_paid';
    }
    
    if (newStatus !== invoice.status) {
      await client.query(
        'UPDATE invoices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3',
        [newStatus, invoice_id, tenant_id]
      );
    }
    
    await client.query('COMMIT');
    return payment;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Ödeme ekleme hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

// ID'ye göre ödeme getir
const getPaymentById = async (id, tenant_id) => {
  try {
    const query = `
      SELECT p.*, 
        i.invoice_date, i.total_amount as invoice_total,
        pt.first_name as patient_first_name, pt.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id AND i.tenant_id = $2
      JOIN patients pt ON i.patient_id = pt.id AND pt.tenant_id = $2
      LEFT JOIN users u ON p.user_id = u.id AND u.tenant_id = $2
      WHERE p.id = $1 AND p.tenant_id = $2
    `;
    
    const result = await db.query(query, [id, tenant_id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Ödeme getirme hatası:', error);
    throw error;
  }
};

// Faturaya göre ödeme getir
const getPaymentsByInvoice = async (invoice_id, tenant_id) => {
  try {
    const query = `
      SELECT p.*, 
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM payments p
      LEFT JOIN users u ON p.user_id = u.id AND u.tenant_id = $2
      WHERE p.invoice_id = $1 AND p.tenant_id = $2
      ORDER BY p.payment_date ASC
    `;
    
    const result = await db.query(query, [invoice_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Fatura ödemelerini getirme hatası:', error);
    throw error;
  }
};

// Tarih aralığına göre ödeme getir
const getPaymentsByDateRange = async (start_date, end_date, tenant_id) => {
  try {
    const query = `
      SELECT p.*, 
        i.invoice_date, i.total_amount as invoice_total,
        pt.id as patient_id, pt.first_name as patient_first_name, pt.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id AND i.tenant_id = $3
      JOIN patients pt ON i.patient_id = pt.id AND pt.tenant_id = $3
      LEFT JOIN users u ON p.user_id = u.id AND u.tenant_id = $3
      WHERE p.payment_date BETWEEN $1 AND $2 AND p.tenant_id = $3
      ORDER BY p.payment_date DESC
    `;
    
    const result = await db.query(query, [start_date, end_date, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Tarih aralığına göre ödemeleri getirme hatası:', error);
    throw error;
  }
};

// Ödeme güncelle
const updatePayment = async (id, paymentData, tenant_id) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    
    const paymentResult = await client.query('SELECT * FROM payments WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
    
    if (paymentResult.rows.length === 0) {
      throw new Error(`ID'si ${id} olan ödeme bulunamadı`);
    }
    
    const payment = paymentResult.rows[0];
    const oldAmount = Number(payment.amount);
    const newAmount = paymentData.amount !== undefined ? Number(paymentData.amount) : oldAmount;
    
    const invoiceResult = await client.query('SELECT * FROM invoices WHERE id = $1 AND tenant_id = $2', [payment.invoice_id, tenant_id]);
    const invoice = invoiceResult.rows[0];
    
    const otherPaymentsResult = await client.query(
      'SELECT SUM(amount) as total FROM payments WHERE invoice_id = $1 AND id != $2 AND tenant_id = $3',
      [payment.invoice_id, id, tenant_id]
    );
    
    const otherPaymentsTotal = Number(otherPaymentsResult.rows[0].total) || 0;
    const newTotalPaid = otherPaymentsTotal + newAmount;
    
    const invoiceTotal = Number(invoice.total_amount);
    
    if (newTotalPaid > invoiceTotal) {
      throw new Error(`Ödeme miktarı fatura tutarını aşıyor. Fatura tutarı: ${invoiceTotal}, Diğer ödemeler: ${otherPaymentsTotal}, Yeni ödeme: ${newAmount}`);
    }
    
    const updateFields = [];
    const values = [];
    let valueIndex = 1;
    
    Object.keys(paymentData).forEach(key => {
      if (paymentData[key] !== undefined) {
        updateFields.push(`${key} = $${valueIndex}`);
        values.push(paymentData[key]);
        valueIndex++;
      }
    });
    
    if (updateFields.length === 0) {
      throw new Error('Güncellenecek veri bulunamadı');
    }
    
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    const query = `
      UPDATE payments
      SET ${updateFields.join(', ')}
      WHERE id = $${valueIndex} AND tenant_id = $${valueIndex + 1}
      RETURNING *
    `;
    
    values.push(id, tenant_id);
    
    const result = await client.query(query, values);
    
    let newStatus = invoice.status;
    
    if (newTotalPaid >= invoiceTotal) {
      newStatus = 'paid';
    } else if (newTotalPaid > 0) {
      newStatus = 'partially_paid';
    } else {
      newStatus = 'pending';
    }
    
    if (newStatus !== invoice.status) {
      await client.query(
        'UPDATE invoices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3',
        [newStatus, payment.invoice_id, tenant_id]
      );
    }
    
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Ödeme güncelleme hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Ödeme sil
const deletePayment = async (id, tenant_id) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    
    const paymentResult = await client.query('SELECT * FROM payments WHERE id = $1 AND tenant_id = $2', [id, tenant_id]);
    
    if (paymentResult.rows.length === 0) {
      return null;
    }
    
    const payment = paymentResult.rows[0];
    
    const invoiceResult = await client.query('SELECT * FROM invoices WHERE id = $1 AND tenant_id = $2', [payment.invoice_id, tenant_id]);
    const invoice = invoiceResult.rows[0];
    
    const query = 'DELETE FROM payments WHERE id = $1 AND tenant_id = $2 RETURNING *';
    const result = await client.query(query, [id, tenant_id]);
    
    const remainingPaymentsResult = await client.query(
      'SELECT SUM(amount) as total FROM payments WHERE invoice_id = $1 AND tenant_id = $2',
      [payment.invoice_id, tenant_id]
    );
    
    const remainingTotal = Number(remainingPaymentsResult.rows[0].total) || 0;
    
    let newStatus = invoice.status;
    
    if (remainingTotal >= Number(invoice.total_amount)) {
      newStatus = 'paid';
    } else if (remainingTotal > 0) {
      newStatus = 'partially_paid';
    } else {
      newStatus = 'pending';
    }
    
    if (newStatus !== invoice.status) {
      await client.query(
        'UPDATE invoices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3',
        [newStatus, payment.invoice_id, tenant_id]
      );
    }
    
    await client.query('COMMIT');
    
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Ödeme silme hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Gelir raporu oluştur
const getIncomeReport = async (start_date, end_date, tenant_id) => {
  try {
    const query = `
      SELECT 
        SUM(p.amount) as total_income,
        COUNT(DISTINCT p.id) as payment_count,
        COUNT(DISTINCT p.invoice_id) as invoice_count,
        COUNT(DISTINCT i.patient_id) as patient_count,
        json_agg(
          json_build_object(
            'payment_method', p.payment_method,
            'total', SUM(p.amount),
            'count', COUNT(p.id)
          )
        ) as payment_methods
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE p.payment_date BETWEEN $1 AND $2
      AND p.tenant_id = $3
      GROUP BY payment_method
    `;
    
    const result = await db.query(query, [start_date, end_date, tenant_id]);
    
    // Günlük gelir dağılımı
    const dailyQuery = `
      SELECT 
        DATE(p.payment_date) as date,
        SUM(p.amount) as total,
        COUNT(p.id) as count
      FROM payments p
      WHERE p.payment_date BETWEEN $1 AND $2
      AND p.tenant_id = $3
      GROUP BY DATE(p.payment_date)
      ORDER BY date ASC
    `;
    
    const dailyResult = await db.query(dailyQuery, [start_date, end_date, tenant_id]);
    
    // Tedavi türüne göre gelir dağılımı
    const treatmentTypeQuery = `
      SELECT 
        tt.name as treatment_type,
        SUM(p.amount * (t.price / i.total_amount)) as total
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      JOIN invoice_treatments it ON i.id = it.invoice_id
      JOIN treatments t ON it.treatment_id = t.id
      JOIN treatment_types tt ON t.treatment_type_id = tt.id
      WHERE p.payment_date BETWEEN $1 AND $2
      AND p.tenant_id = $3
      GROUP BY tt.name
      ORDER BY total DESC
    `;
    
    const treatmentTypeResult = await db.query(treatmentTypeQuery, [start_date, end_date, tenant_id]);
    
    const reportData = {
      ...result.rows[0],
      daily_income: dailyResult.rows,
      treatment_type_income: treatmentTypeResult.rows
    };
    
    return reportData;
  } catch (error) {
    console.error('Gelir raporu oluşturma hatası:', error);
    throw error;
  }
};

// Özet finansal verileri getir
const getFinancialSummary = async (tenant_id) => {
  try {
    const query = `
      SELECT 
        (SELECT SUM(total_amount) FROM invoices WHERE tenant_id = $1) as total_invoiced,
        (SELECT SUM(amount) FROM payments WHERE tenant_id = $1) as total_received,
        (SELECT SUM(total_amount) FROM invoices WHERE tenant_id = $1 AND (status = 'pending' OR status = 'partially_paid')) as total_pending,
        (SELECT COUNT(*) FROM invoices WHERE tenant_id = $1 AND status = 'paid') as paid_invoice_count,
        (SELECT COUNT(*) FROM invoices WHERE tenant_id = $1 AND status = 'pending') as pending_invoice_count,
        (SELECT COUNT(*) FROM invoices WHERE tenant_id = $1 AND status = 'partially_paid') as partially_paid_invoice_count,
        (SELECT COUNT(*) FROM invoices WHERE tenant_id = $1 AND due_date < CURRENT_DATE AND (status = 'pending' OR status = 'partially_paid')) as overdue_invoice_count
    `;
    
    const result = await db.query(query, [tenant_id]);
    return result.rows[0];
  } catch (error) {
    console.error('Finansal özet getirme hatası:', error);
    throw error;
  }
};

const addTransaction = async (transactionData) => {
  const {
    type,
    amount,
    date,
    description,
    category,
    payment_method,
    status,
    related_id,
    notes,
    tax_rate,
    discount,
    net_amount,
    created_by,
    tenant_id
  } = transactionData;

  try {
    const query = `
      INSERT INTO transactions
      (type, amount, date, description, category, payment_method, status, related_id, notes, tax_rate, discount, net_amount, created_by, tenant_id)
      VALUES
      ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *;
    `;

    const values = [
      type,
      amount,
      date || new Date(),
      description || null,
      category || null,
      payment_method || null,
      status || 'tamamlandı',
      related_id || null,
      notes || null,
      tax_rate || 0,
      discount || 0,
      net_amount || 0,
      created_by || null,
      tenant_id
    ];

    const result = await db.query(query, values);
    return result.rows[0];

  } catch (error) {
    console.error('Transaction ekleme hatası:', error);
    throw error;
  }
};

// Tüm işlemleri getir
const getTransactions = async (tenant_id, role) => {
  try {
    let query = `SELECT * FROM transactions WHERE 1=1`;
    let params = [];

    // master admin ve optiva_support değilse tenant filtresi uygula
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

    if (!hasFullAccess) {
      query += ` AND tenant_id = $1`;
      params.push(tenant_id);
    }

    query += ` ORDER BY date DESC`;

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Transaction getirme hatası:', error);
    throw error;
  }
};

const deleteTransaction = async (id, tenant_id, role) => {
  let query;
  let values;

  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

  if (hasFullAccess) {
    query = 'DELETE FROM transactions WHERE id = $1 RETURNING *';
    values = [id];
  } else {
    query = 'DELETE FROM transactions WHERE id = $1 AND tenant_id = $2 RETURNING *';
    values = [id, tenant_id];
  }

  const result = await db.query(query, values);
  return result.rows[0] || null;
};


const getTransactionById = async (id, tenant_id, role) => {
  let query;
  let values;

  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

  if (hasFullAccess) {
    query = 'SELECT * FROM transactions WHERE id = $1';
    values = [id];
  } else {
    query = 'SELECT * FROM transactions WHERE id = $1 AND tenant_id = $2';
    values = [id, tenant_id];
  }

  const result = await db.query(query, values);
  return result.rows[0] || null;
};


const updateTransaction = async (id, transactionData, tenant_id, role) => {
  try {
    const updateFields = [];
    const values = [];
    let i = 1;

    Object.keys(transactionData).forEach(key => {
      if (transactionData[key] !== undefined) {
        updateFields.push(`${key} = $${i}`);
        values.push(transactionData[key]);
        i++;
      }
    });

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);

    if (updateFields.length === 0) {
      throw new Error('Güncellenecek veri yok');
    }

    let query;

    const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

    if (hasFullAccess) {
      query = `
        UPDATE transactions
        SET ${updateFields.join(', ')}
        WHERE id = $${i}
        RETURNING *
      `;
      values.push(id);
    } else {
      query = `
        UPDATE transactions
        SET ${updateFields.join(', ')}
        WHERE id = $${i} AND tenant_id = $${i + 1}
        RETURNING *
      `;
      values.push(id, tenant_id);
    }

    const result = await db.query(query, values);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Transaction güncelleme hatası:', error);
    throw error;
  }
};

const getTransactionCategories = async (tenant_id, role) => {
  let query = `SELECT * FROM finance_categories WHERE 1=1`;
  let params = [];

  // Master admin ve optiva_support değilse TENANT filtresi uygula
  const hasFullAccess = ["master_admin", "optiva_support", "doctor", "clinic_admin", "assistant"].includes(role);

  if (!hasFullAccess) {
    query += ` AND tenant_id = $1`;
    params.push(tenant_id);
  }
  query += ` ORDER BY name`;

  const result = await db.query(query, params);
  return result.rows;
};
// const getPaymentMethods = async (tenant_id, role) => {
//   try {
//     let query;
//     let values;

//     const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

//     if (hasFullAccess) {
//       // Tüm tenant'ların ödeme yöntemlerini görür
//       query = `SELECT id, name, value FROM payment_methods ORDER BY name`;
//       values = [];
//     } else {
//       // Sadece kendi tenant'ı
//       query = `
//         SELECT id, name, value 
//         FROM payment_methods 
//         WHERE tenant_id = $1
//         ORDER BY name
//       `;
//       values = [tenant_id];
//     }

//     const result = await db.query(query, values);
//     return result.rows;
//   } catch (error) {
//     console.error('Payment methods fetch error:', error);
//     throw error;
//   }
// };

// ödeme türünde tenant komntrolü yapma
const getPaymentMethods = async (userRole) => {
  try {
    let query;
    
    if (userRole === 'master_admin' || userRole === 'optiva_support') {
      // Master admin tenant_id'yi de görsün
      query = `SELECT id, name, value, tenant_id FROM payment_methods ORDER BY name`;
    } else {
      query = `SELECT id, name, value FROM payment_methods ORDER BY name`;
    }

    const result = await db.query(query);
    return result.rows;
  } catch (error) {
    console.error('Payment methods fetch error:', error);
    throw error;
  }
};

const getAllTransactions = async (tenant_id, userRole) => {
  try {
    let query = `
      SELECT a.*, 
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON a.doctor_id = u.id
    `;
    
    const params = [];
    
    // Master admin ve optiva_support değilse tenant kontrolü yap
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (!hasFullAccess && tenant_id) {
      query += ' WHERE a.tenant_id = $1';
      params.push(tenant_id);
    }
    
    query += ' ORDER BY a.appointment_date ASC';
    
    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('İşlemleri getirme hatası:', error);
    throw error;
  }
};

module.exports = {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  getInvoicesByPatient,
  getInvoicesByStatus,
  getInvoicesByDateRange,
  getOverdueInvoices,
  updateInvoice,
  updateInvoiceStatus,
  deleteInvoice,
  createPayment,
  getPaymentById,
  getPaymentsByInvoice,
  getPaymentsByDateRange,
  updatePayment,
  deletePayment,
  getIncomeReport,
  getFinancialSummary,
  addTransaction,
  getTransactions,
  deleteTransaction,
  getTransactionById,
  updateTransaction,
  getTransactionCategories,
  getPaymentMethods,
  getAllTransactions
}; 