const express = require('express');
const router = express.Router();
const ProductImageController = require('../controllers/product-image.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const upload = require('../utils/multer.config');

router.use(authMiddleware);

router.post('/:productId/images', upload.single('image'), ProductImageController.upload);
router.get('/:productId/images', ProductImageController.getByProduct);
router.delete('/images/:id', ProductImageController.delete);

module.exports = router;
