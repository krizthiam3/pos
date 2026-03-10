const ProductImageModel = require('../models/product-image.model');
const ProductModel = require('../models/product.model');
const pool = require('../config/database');
const fs = require('fs');
const path = require('path');

const ProductImageController = {
  async upload(req, res) {
    try {
      const { productId } = req.params;

      const product = await ProductModel.findById(productId);
      if (!product) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }

      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No image file provided.' });
      }

      const existingImages = await ProductImageModel.findByProductId(productId);
      const isPrimary = existingImages.length === 0;

      const imageUrl = `/uploads/${req.file.filename}`;
      const id = await ProductImageModel.create({
        product_id: productId,
        image_url: imageUrl,
        is_primary: isPrimary
      });

      res.status(201).json({
        success: true,
        data: { id, product_id: parseInt(productId), image_url: imageUrl, is_primary: isPrimary }
      });
    } catch (error) {
      console.error('Upload image error:', error);
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ success: false, message: 'Error uploading image.' });
    }
  },

  async getByProduct(req, res) {
    try {
      const { productId } = req.params;
      const images = await ProductImageModel.findByProductId(productId);
      res.json({ success: true, data: images });
    } catch (error) {
      console.error('Get product images error:', error);
      res.status(500).json({ success: false, message: 'Error fetching images.' });
    }
  },

  async delete(req, res) {
    try {
      const { id } = req.params;

      const [rows] = await pool.query('SELECT * FROM product_images WHERE id = ?', [id]);

      if (rows.length > 0) {
        const imagePath = path.join(__dirname, '..', rows[0].image_url);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }

      await ProductImageModel.delete(id);
      res.json({ success: true, message: 'Image deleted successfully.' });
    } catch (error) {
      console.error('Delete image error:', error);
      res.status(500).json({ success: false, message: 'Error deleting image.' });
    }
  }
};

module.exports = ProductImageController;
