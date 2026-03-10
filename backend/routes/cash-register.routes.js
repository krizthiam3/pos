const express = require('express');
const router = express.Router();
const CashRegisterController = require('../controllers/cash-register.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.post('/open', CashRegisterController.open);
router.post('/close', CashRegisterController.close);
router.post('/movement', CashRegisterController.addMovement);
router.get('/status', CashRegisterController.getStatus);
router.get('/summary', CashRegisterController.getSummary);

module.exports = router;
