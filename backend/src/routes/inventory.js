const express = require('express');
const { check, query } = require('express-validator');
const inventoryController = require('../controllers/inventory');
const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');


const router = express.Router();

/* Statik listeleme route’ları */
router.get('/suppliers', auth,checkPermission('inventory.view'), inventoryController.getSuppliers); // listeleme
router.get('/units', auth, checkPermission('inventory.view'), inventoryController.getUnits); // listeleme
router.get('/categories', auth, checkPermission('inventory.view'), inventoryController.getCategories); // listeleme

/* Tüm ürünler */
router.get('/', auth, checkPermission('inventory.view'), inventoryController.getAllProducts);

/* Belirli bir kategoriye göre ürünler */
router.get('/category/:category', auth, checkPermission('inventory.view'), inventoryController.getProductsByCategory);

/* Belirli bir tedarikçiye göre ürünler */
router.get('/supplier/:supplier', auth, checkPermission('inventory.view'), inventoryController.getProductsBySupplier);

/* Düşük stok ürünleri */
router.get('/low-stock/list', auth, checkPermission('inventory.view'), inventoryController.getLowStockProducts);

/* Son kullanma tarihi yaklaşan ürünler */
router.get('/near-expiry/list', auth, checkPermission('inventory.view'), inventoryController.getNearExpiryProducts);

/* Yeni ürün ekleme */
router.post(
  '/',
  [
    auth, checkPermission('inventory.create'),
    check('product_name').notEmpty().withMessage('Ürün adı gereklidir'),
    check('category').notEmpty().withMessage('Kategori gereklidir'),
    check('quantity').isNumeric().withMessage('Miktar sayısal olmalıdır'),
    check('unit').notEmpty().withMessage('Birim gereklidir'),
    check('unit_price').isNumeric().withMessage('Birim fiyat sayısal olmalıdır'),
    check('expiry_date').optional().isDate().withMessage('Son kullanma tarihi geçerli bir tarih olmalıdır'),
    check('min_stock_level').optional().isNumeric().withMessage('Minimum stok seviyesi sayısal olmalıdır')
  ],
  inventoryController.addProduct
);

/* Ürün güncelleme */
router.put(
  '/:id',
  [
    auth, checkPermission('inventory.update'),
    check('product_name').optional().notEmpty().withMessage('Ürün adı boş olamaz'),
    check('category').optional().notEmpty().withMessage('Kategori boş olamaz'),
    check('quantity').optional().isNumeric().withMessage('Miktar sayısal olmalıdır'),
    check('unit').optional().notEmpty().withMessage('Birim boş olamaz'),
    check('unit_price').optional().isNumeric().withMessage('Birim fiyat sayısal olmalıdır'),
    check('expiry_date').optional().isDate().withMessage('Son kullanma tarihi geçerli bir tarih olmalıdır'),
    check('min_stock_level').optional().isNumeric().withMessage('Minimum stok seviyesi sayısal olmalıdır')
  ],
  inventoryController.updateProduct
);

/* Stok güncelleme */
router.patch(
  '/:id/stock',
  [
    auth, checkPermission('inventory.stock_movement'),
    check('quantity').isNumeric().withMessage('Miktar sayısal olmalıdır'),
    check('operation').optional().isIn(['add', 'subtract', 'set']).withMessage('Geçersiz işlem. "add", "subtract" veya "set" kullanın')
  ],
  inventoryController.updateStock
);

/* Ürün silme */
router.delete('/:id', auth, checkPermission('inventory.delete'), inventoryController.deleteProduct);

/* Stok hareketleri */
router.post(
  '/movements',
  [
    auth, checkPermission('inventory.stock_movement'),
    check('product_id').isInt().withMessage('Ürün ID\'si geçerli bir tamsayı olmalıdır'),
    check('movement_type').isIn(['in', 'out']).withMessage('Hareket tipi "in" veya "out" olmalıdır'),
    check('quantity').isNumeric().withMessage('Miktar sayısal olmalıdır'),
    check('unit_price').optional().isNumeric().withMessage('Birim fiyat sayısal olmalıdır')
  ],
  inventoryController.addStockMovement
);

router.get('/movements/product/:product_id', auth, checkPermission('inventory.view'), inventoryController.getProductMovements);

/* Raporlar */
router.get('/reports/stock', auth, checkPermission('inventory.reports'), inventoryController.getStockReport);

router.get(
  '/reports/movements',
  [
    auth, checkPermission('inventory.reports'),
    query('start_date').isDate().withMessage('Başlangıç tarihi geçerli bir tarih olmalıdır (YYYY-MM-DD)'),
    query('end_date').isDate().withMessage('Bitiş tarihi geçerli bir tarih olmalıdır (YYYY-MM-DD)')
  ],
  inventoryController.getMovementReportByDateRange
);

router.get('/reports/value', auth, checkPermission('inventory.reports'), inventoryController.getStockValueReport);

router.get('/:id', auth, checkPermission('inventory.reports'), inventoryController.getProductById);

module.exports = router;
