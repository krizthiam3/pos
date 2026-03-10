const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/report.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/sales', ReportController.salesByDay);
router.get('/products', ReportController.salesByProduct);
router.get('/top-products', ReportController.topProducts);
router.get('/inventory', ReportController.currentInventory);
router.get('/purchases', ReportController.purchasesBySupplier);

module.exports = router;
