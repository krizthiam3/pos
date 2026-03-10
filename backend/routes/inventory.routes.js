const express = require('express');
const router = express.Router();
const InventoryController = require('../controllers/inventory.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/', InventoryController.getMovements);

module.exports = router;
