const ProductModel = require('../models/product.model');

const ProductController = {
  async getAll(req, res) {
    try {
      const { search, category_id } = req.query;
      const products = await ProductModel.findAll(search, category_id);
      res.json({ success: true, data: products });
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json({ success: false, message: 'Error fetching products.' });
    }
  },

  async getActive(req, res) {
    try {
      const { search, category_id } = req.query;
      const products = await ProductModel.findAllActive(search, category_id);
      res.json({ success: true, data: products });
    } catch (error) {
      console.error('Get active products error:', error);
      res.status(500).json({ success: false, message: 'Error fetching active products.' });
    }
  },

  async toggleStatus(req, res) {
    try {
      const { status } = req.body;
      const product = await ProductModel.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      await ProductModel.toggleStatus(req.params.id, status);
      const updated = await ProductModel.findById(req.params.id);
      res.json({ success: true, data: updated });
    } catch (error) {
      console.error('Toggle product status error:', error);
      res.status(500).json({ success: false, message: 'Error updating product status.' });
    }
  },

  async getById(req, res) {
    try {
      const product = await ProductModel.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      res.json({ success: true, data: product });
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json({ success: false, message: 'Error fetching product.' });
    }
  },

  async create(req, res) {
    try {
      const { name, barcode, description, purchase_price, sale_price, stock, stock_min, category_id, supplier_id, tax_rate } = req.body;

      if (!name || !sale_price) {
        return res.status(400).json({ success: false, message: 'Name and sale price are required.' });
      }

      const id = await ProductModel.create({ name, barcode: barcode || null, description, purchase_price, sale_price, stock, stock_min, category_id: category_id || null, supplier_id: supplier_id || null, tax_rate });
      const product = await ProductModel.findById(id);
      res.status(201).json({ success: true, data: product });
    } catch (error) {
      console.error('Create product error:', error);
      const detail = error.sqlMessage || error.message || 'Error creating product.';
      res.status(500).json({ success: false, message: detail });
    }
  },

  async update(req, res) {
    try {
      const { name, barcode, description, purchase_price, sale_price, stock_min, category_id, supplier_id, tax_rate, status } = req.body;
      const product = await ProductModel.findById(req.params.id);

      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }

      await ProductModel.update(req.params.id, { name, barcode: barcode || null, description, purchase_price, sale_price, stock_min, category_id: category_id || null, supplier_id: supplier_id || null, tax_rate, status });
      const updated = await ProductModel.findById(req.params.id);
      res.json({ success: true, data: updated });
    } catch (error) {
      console.error('Update product error:', error);
      res.status(500).json({ success: false, message: 'Error updating product.' });
    }
  },

  async delete(req, res) {
    try {
      const product = await ProductModel.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }

      await ProductModel.delete(req.params.id);
      res.json({ success: true, message: 'Product deleted successfully.' });
    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json({ success: false, message: 'Error deleting product.' });
    }
  },

  async getLowStock(req, res) {
    try {
      const products = await ProductModel.findLowStock();
      res.json({ success: true, data: products });
    } catch (error) {
      console.error('Get low stock error:', error);
      res.status(500).json({ success: false, message: 'Error fetching low stock products.' });
    }
  }
};

module.exports = ProductController;
