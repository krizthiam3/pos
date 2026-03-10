const express = require('express');
const router = express.Router();
const SaleController = require('../controllers/sale.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/', SaleController.getAll);
router.get('/:id', SaleController.getById);
router.get('/:id/receipt', SaleController.getReceipt);
router.post('/', SaleController.create);
router.put('/:id/cancel', SaleController.cancel);

module.exports = router;
