const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/product.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/low-stock', ProductController.getLowStock);
router.get('/active', ProductController.getActive);
router.get('/', ProductController.getAll);
router.get('/:id', ProductController.getById);
router.post('/', ProductController.create);
router.put('/:id', ProductController.update);
router.put('/:id/status', ProductController.toggleStatus);
router.delete('/:id', ProductController.delete);

module.exports = router;
