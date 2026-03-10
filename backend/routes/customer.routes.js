const express = require('express');
const router = express.Router();
const CustomerController = require('../controllers/customer.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/', CustomerController.getAll);
router.get('/active', CustomerController.getActive);
router.get('/:id', CustomerController.getById);
router.post('/', CustomerController.create);
router.put('/:id', CustomerController.update);
router.get('/:id/purchases', CustomerController.getPurchaseHistory);

module.exports = router;
