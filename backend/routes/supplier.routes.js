const express = require('express');
const router = express.Router();
const SupplierController = require('../controllers/supplier.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/', SupplierController.getAll);
router.get('/active', SupplierController.getActive);
router.get('/:id', SupplierController.getById);
router.post('/', SupplierController.create);
router.put('/:id', SupplierController.update);

module.exports = router;
