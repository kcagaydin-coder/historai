const db = require('../config/db');
const { ROLES } = require('../config/permissions');

// Tenant ID kontrolü helper fonksiyonu
const getTenantCondition = (tenant_id, userRole) => {
  // MASTER_ADMIN ve OPTIVA_SUPPORT için tenant_id kontrolü yapma
  if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
    return { condition: '', value: null };
  }
  
  // Diğer roller için tenant_id kontrolü yap
  return { condition: 'AND tenant_id::text = $', value: tenant_id };
};

// Yeni ürün ekle
const addProduct = async (productData, userRole) => {
  const {
    tenant_id,
    product_name,
    quantity,
    unit_price,
    category,
    supplier,
    expiry_date,
    min_stock_level,
    notes,
    unit,
    stock_code,
    location_number,
    location,
    description,
    reorder_quantity
  } = productData;

  const query = `
    INSERT INTO inventory (
      tenant_id,
      product_name,
      quantity,
      unit_price,
      category,
      supplier,
      created_at,
      updated_at,
      expiry_date,
      min_stock_level,
      notes,
      unit,
      stock_code,
      location_number,
      location,
      description,
      reorder_quantity
    )
    VALUES ($1,$2,$3,$4,$5,$6,NOW(),NOW(),$7,$8,$9,$10,$11,$12,$13,$14,$15)
    RETURNING *
  `;

  const values = [
    tenant_id,
    product_name,
    quantity,
    unit_price,
    category,
    supplier,
    expiry_date || null,
    min_stock_level || null,
    notes || null,
    unit || null,
    stock_code || null,
    location_number || null,
    location || null,
    description || null,
    reorder_quantity || null,
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Ürün ekleme hatası:', error);
    throw error;
  }
};

// Tüm ürünleri getir
const getAllProducts = async (tenant_id, userRole) => {
  try {
    console.log('🔍 getAllProducts - tenant_id:', tenant_id, 'role:', userRole);
    
    let query, values;
    
    // MASTER_ADMIN ve OPTIVA_SUPPORT için tüm tenant'ların verilerini getir
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT * FROM inventory
        ORDER BY category, product_name
      `;
      values = [];
    } else {
      // Diğer roller için sadece kendi tenant'ının verilerini getir
      query = `
        SELECT * FROM inventory
        WHERE tenant_id::text = $1::text
        ORDER BY category, product_name
      `;
      values = [tenant_id];
    }
    
    const result = await db.query(query, values);
    console.log('✅ Bulunan ürün sayısı:', result.rows.length);
    return result.rows;
  } catch (error) {
    console.error('❌ Ürünleri getirme hatası:', error);
    throw error;
  }
};

// ID'ye göre ürün getir
const getProductById = async (id, tenant_id, userRole) => {
  try {
    let query, values;
    
    // MASTER_ADMIN ve OPTIVA_SUPPORT için tenant kontrolü yapma
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `SELECT * FROM inventory WHERE id = $1`;
      values = [id];
    } else {
      query = `SELECT * FROM inventory WHERE id = $1 AND tenant_id::text = $2::text`;
      values = [id, tenant_id];
    }
    
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Ürün getirme hatası:', error);
    throw error;
  }
};

// Kategoriye göre ürünleri getir
const getProductsByCategory = async (category, tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT * FROM inventory
        WHERE category = $1
        ORDER BY product_name
      `;
      values = [category];
    } else {
      query = `
        SELECT * FROM inventory
        WHERE category = $1 AND tenant_id::text = $2::text
        ORDER BY product_name
      `;
      values = [category, tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Kategoriye göre ürün getirme hatası:', error);
    throw error;
  }
};

// Tedarikçiye göre ürünleri getir
const getProductsBySupplier = async (supplier, tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT * FROM inventory
        WHERE supplier = $1
        ORDER BY category, product_name
      `;
      values = [supplier];
    } else {
      query = `
        SELECT * FROM inventory
        WHERE supplier = $1 AND tenant_id::text = $2::text
        ORDER BY category, product_name
      `;
      values = [supplier, tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Tedarikçiye göre ürün getirme hatası:', error);
    throw error;
  }
};

// Düşük stok seviyesindeki ürünleri getir
const getLowStockProducts = async (tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT * FROM inventory
        WHERE quantity <= min_stock_level
        ORDER BY category, product_name
      `;
      values = [];
    } else {
      query = `
        SELECT * FROM inventory
        WHERE quantity <= min_stock_level AND tenant_id::text = $1::text
        ORDER BY category, product_name
      `;
      values = [tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Düşük stok ürünlerini getirme hatası:', error);
    throw error;
  }
};

// Son kullanma tarihi yaklaşan ürünleri getir
const getNearExpiryProducts = async (days = 30, tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT * FROM inventory
        WHERE expiry_date IS NOT NULL 
          AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '${days} days')
        ORDER BY expiry_date ASC
      `;
      values = [];
    } else {
      query = `
        SELECT * FROM inventory
        WHERE expiry_date IS NOT NULL 
          AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '${days} days')
          AND tenant_id::text = $1::text
        ORDER BY expiry_date ASC
      `;
      values = [tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Son kullanma tarihi yaklaşan ürünleri getirme hatası:', error);
    throw error;
  }
};

// Ürün güncelle
const updateProduct = async (id, productData, tenant_id, userRole) => {
  try {
    const updateFields = [];
    const values = [];
    let valueIndex = 1;
    
    // Dinamik güncelleme sorgusu oluştur
    Object.keys(productData).forEach(key => {
      if (productData[key] !== undefined) {
        updateFields.push(`${key} = $${valueIndex}`);
        values.push(productData[key]);
        valueIndex++;
      }
    });
    
    if (updateFields.length === 0) {
      throw new Error('Güncellenecek veri bulunamadı');
    }
    
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    let query;
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        UPDATE inventory
        SET ${updateFields.join(', ')}
        WHERE id = $${valueIndex}
        RETURNING *
      `;
      values.push(id);
    } else {
      query = `
        UPDATE inventory
        SET ${updateFields.join(', ')}
        WHERE id = $${valueIndex} AND tenant_id::text = $${valueIndex + 1}::text
        RETURNING *
      `;
      values.push(id, tenant_id);
    }
    
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Ürün güncelleme hatası:', error);
    throw error;
  }
};

// Stok miktarı güncelle
const updateStock = async (id, quantity, operation = 'add', tenant_id, userRole) => {
  try {
    let query, values;
    
    if (operation === 'add') {
      if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
        query = `
          UPDATE inventory
          SET quantity = quantity + $1, updated_at = CURRENT_TIMESTAMP
          WHERE id = $2
          RETURNING *
        `;
        values = [quantity, id];
      } else {
        query = `
          UPDATE inventory
          SET quantity = quantity + $1, updated_at = CURRENT_TIMESTAMP
          WHERE id = $2 AND tenant_id::text = $3::text
          RETURNING *
        `;
        values = [quantity, id, tenant_id];
      }
    } else if (operation === 'subtract') {
      if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
        query = `
          UPDATE inventory
          SET quantity = GREATEST(0, quantity - $1), updated_at = CURRENT_TIMESTAMP
          WHERE id = $2
          RETURNING *
        `;
        values = [quantity, id];
      } else {
        query = `
          UPDATE inventory
          SET quantity = GREATEST(0, quantity - $1), updated_at = CURRENT_TIMESTAMP
          WHERE id = $2 AND tenant_id::text = $3::text
          RETURNING *
        `;
        values = [quantity, id, tenant_id];
      }
    } else if (operation === 'set') {
      if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
        query = `
          UPDATE inventory
          SET quantity = $1, updated_at = CURRENT_TIMESTAMP
          WHERE id = $2
          RETURNING *
        `;
        values = [quantity, id];
      } else {
        query = `
          UPDATE inventory
          SET quantity = $1, updated_at = CURRENT_TIMESTAMP
          WHERE id = $2 AND tenant_id::text = $3::text
          RETURNING *
        `;
        values = [quantity, id, tenant_id];
      }
    } else {
      throw new Error('Geçersiz operasyon. "add", "subtract" veya "set" kullanın.');
    }
    
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Stok güncelleme hatası:', error);
    throw error;
  }
};

// Ürün sil
const deleteProduct = async (id, tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = 'DELETE FROM inventory WHERE id = $1 RETURNING *';
      values = [id];
    } else {
      query = 'DELETE FROM inventory WHERE id = $1 AND tenant_id::text = $2::text RETURNING *';
      values = [id, tenant_id];
    }
    
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Ürün silme hatası:', error);
    throw error;
  }
};

// Stok hareketi ekle
const addStockMovement = async (movementData, userRole) => {
  const {
    tenant_id,
    product_id,
    movement_type,
    quantity,
    unit_price,
    reference,
    notes,
    user_id
  } = movementData;

  const query = `
    INSERT INTO inventory_movements (
      tenant_id, product_id, movement_type, quantity, unit_price,
      reference, notes, user_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `;

  const values = [
    tenant_id,
    product_id,
    movement_type,
    quantity,
    unit_price,
    reference,
    notes,
    user_id
  ];

  try {
    const result = await db.query(query, values);
    
    // Hareket tipine göre stok güncelleme
    if (movement_type === 'in') {
      await updateStock(product_id, quantity, 'add', tenant_id, userRole);
    } else if (movement_type === 'out') {
      await updateStock(product_id, quantity, 'subtract', tenant_id, userRole);
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Stok hareketi ekleme hatası:', error);
    throw error;
  }
};

// Ürün stok hareketlerini getir
const getProductMovements = async (product_id, tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT m.*, 
          p.product_name,
          u.first_name as user_first_name, 
          u.last_name as user_last_name
        FROM inventory_movements m
        LEFT JOIN inventory p ON m.product_id = p.id
        LEFT JOIN users u ON m.user_id = u.id
        WHERE m.product_id = $1
        ORDER BY m.created_at DESC
      `;
      values = [product_id];
    } else {
      query = `
        SELECT m.*, 
          p.product_name,
          u.first_name as user_first_name, 
          u.last_name as user_last_name
        FROM inventory_movements m
        LEFT JOIN inventory p ON m.product_id = p.id
        LEFT JOIN users u ON m.user_id = u.id
        WHERE m.product_id = $1 AND m.tenant_id::text = $2::text
        ORDER BY m.created_at DESC
      `;
      values = [product_id, tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Ürün stok hareketlerini getirme hatası:', error);
    throw error;
  }
};

// Stok raporunu getir
const getStockReport = async (tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT 
          i.id,
          i.product_name,
          i.category,
          i.quantity,
          i.unit,
          i.unit_price,
          i.supplier,
          i.min_stock_level,
          i.expiry_date,
          i.tenant_id,
          CASE 
            WHEN i.quantity <= i.min_stock_level THEN true
            ELSE false
          END as is_low_stock,
          CASE 
            WHEN i.expiry_date IS NOT NULL AND i.expiry_date <= (CURRENT_DATE + INTERVAL '30 days') THEN true
            ELSE false
          END as is_near_expiry,
          (SELECT COUNT(*) 
           FROM inventory_movements
           WHERE product_id = i.id AND movement_type = 'in') as total_in_movements,
          (SELECT COUNT(*)
           FROM inventory_movements
           WHERE product_id = i.id AND movement_type = 'out') as total_out_movements,
          i.created_at,
          i.updated_at
        FROM inventory i
        ORDER BY i.category, i.product_name
      `;
      values = [];
    } else {
      query = `
        SELECT 
          i.id,
          i.product_name,
          i.category,
          i.quantity,
          i.unit,
          i.unit_price,
          i.supplier,
          i.min_stock_level,
          i.expiry_date,
          CASE 
            WHEN i.quantity <= i.min_stock_level THEN true
            ELSE false
          END as is_low_stock,
          CASE 
            WHEN i.expiry_date IS NOT NULL AND i.expiry_date <= (CURRENT_DATE + INTERVAL '30 days') THEN true
            ELSE false
          END as is_near_expiry,
          (SELECT COUNT(*) 
           FROM inventory_movements
           WHERE product_id = i.id AND movement_type = 'in' AND tenant_id::text = $1::text) as total_in_movements,
          (SELECT COUNT(*)
           FROM inventory_movements
           WHERE product_id = i.id AND movement_type = 'out' AND tenant_id::text = $1::text) as total_out_movements,
          i.created_at,
          i.updated_at
        FROM inventory i
        WHERE i.tenant_id::text = $1::text
        ORDER BY i.category, i.product_name
      `;
      values = [tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Stok raporu getirme hatası:', error);
    throw error;
  }
};

// Tarih aralığına göre stok hareket raporu
const getMovementReportByDateRange = async (start_date, end_date, tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT 
          m.id,
          m.movement_type,
          m.quantity,
          m.unit_price,
          m.created_at as movement_date,
          m.tenant_id,
          i.id as product_id,
          i.product_name,
          i.category,
          i.unit,
          u.id as user_id,
          u.first_name as user_first_name,
          u.last_name as user_last_name,
          m.reference,
          m.notes
        FROM inventory_movements m
        LEFT JOIN inventory i ON m.product_id = i.id
        LEFT JOIN users u ON m.user_id = u.id
        WHERE m.created_at BETWEEN $1 AND $2
        ORDER BY m.created_at DESC
      `;
      values = [start_date, end_date];
    } else {
      query = `
        SELECT 
          m.id,
          m.movement_type,
          m.quantity,
          m.unit_price,
          m.created_at as movement_date,
          i.id as product_id,
          i.product_name,
          i.category,
          i.unit,
          u.id as user_id,
          u.first_name as user_first_name,
          u.last_name as user_last_name,
          m.reference,
          m.notes
        FROM inventory_movements m
        LEFT JOIN inventory i ON m.product_id = i.id
        LEFT JOIN users u ON m.user_id = u.id
        WHERE m.created_at BETWEEN $1 AND $2 AND m.tenant_id::text = $3::text
        ORDER BY m.created_at DESC
      `;
      values = [start_date, end_date, tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Stok hareket raporu getirme hatası:', error);
    throw error;
  }
};

// Stok değer raporu getir
const getStockValueReport = async (tenant_id, userRole) => {
  try {
    let query, values;
    
    if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
      query = `
        SELECT 
          category,
          tenant_id,
          COUNT(*) as product_count,
          SUM(quantity) as total_quantity,
          SUM(quantity * unit_price) as total_value
        FROM inventory
        GROUP BY category, tenant_id
        ORDER BY category, tenant_id
      `;
      values = [];
    } else {
      query = `
        SELECT 
          category,
          COUNT(*) as product_count,
          SUM(quantity) as total_quantity,
          SUM(quantity * unit_price) as total_value
        FROM inventory
        WHERE tenant_id::text = $1::text
        GROUP BY category
        ORDER BY category
      `;
      values = [tenant_id];
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Stok değer raporu getirme hatası:', error);
    throw error;
  }
};

// Tüm kategorileri getir
// const getCategories = async (tenant_id, userRole) => {
//   let query, values;
  
//   if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
//     query = 'SELECT id, name, tenant_id FROM stock_categories ORDER BY name';
//     values = [];
//   } else {
//     query = 'SELECT id, name FROM stock_categories WHERE tenant_id::text = $1::text ORDER BY name';
//     values = [tenant_id];
//   }
  
//   const result = await db.query(query, values);
//   return result.rows;
// };

//tenant id'siz
const getCategories = async (userRole) => {
  let query;
  
  if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
    query = 'SELECT id, name, tenant_id FROM stock_categories ORDER BY name';
  } else {
    query = 'SELECT id, name FROM stock_categories ORDER BY name';
  }
  
  const result = await db.query(query);
  return result.rows;
};

// Tüm tedarikçileri getir
const getSuppliers = async (tenant_id, userRole) => {
  let query, values;
  
  if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
    query = 'SELECT id, name, tenant_id FROM suppliers ORDER BY name';
    values = [];
  } else {
    query = 'SELECT id, name FROM suppliers WHERE tenant_id::text = $1::text ORDER BY name';
    values = [tenant_id];
  }
  
  const result = await db.query(query, values);
  return result.rows;
};

// Tüm birimleri getir
// const getUnits = async (tenant_id, userRole) => {
//   let query, values;
  
//   if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
//     query = 'SELECT id, name, tenant_id FROM units ORDER BY name';
//     values = [];
//   } else {
//     query = 'SELECT id, name FROM units WHERE tenant_id::text = $1::text ORDER BY name';
//     values = [tenant_id];
//   }
  
//   const result = await db.query(query, values);
//   return result.rows;
// };

//tenant id'siz
const getUnits = async (userRole) => {
  let query;
  
  if (userRole === ROLES.MASTER_ADMIN || userRole === ROLES.OPTIVA_SUPPORT) {
    // Master admin tenant_id'yi de görsün
    query = 'SELECT id, name, tenant_id FROM units ORDER BY name';
  } else {
    query = 'SELECT id, name FROM units ORDER BY name';
  }
  
  const result = await db.query(query);
  return result.rows;
};

module.exports = {
  addProduct,
  getAllProducts,
  getProductById,
  getProductsByCategory,
  getProductsBySupplier,
  getLowStockProducts,
  getNearExpiryProducts,
  updateProduct,
  updateStock,
  deleteProduct,
  addStockMovement,
  getProductMovements,
  getStockReport,
  getMovementReportByDateRange,
  getStockValueReport,
  getCategories,
  getSuppliers,
  getUnits
};