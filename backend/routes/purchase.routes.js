const express = require('express');
const router = express.Router();
const PurchaseController = require('../controllers/purchase.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/', PurchaseController.getAll);
router.get('/:id', PurchaseController.getById);
router.post('/', PurchaseController.create);

module.exports = router;
