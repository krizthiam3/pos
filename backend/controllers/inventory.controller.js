const InventoryModel = require('../models/inventory.model');
const pool = require('../config/database');

const InventoryController = {
  async getMovements(req, res) {
    try {
      const { product_id, date_from, date_to } = req.query;
      const movements = await InventoryModel.findAll(product_id, date_from, date_to);
      res.json({ success: true, data: movements });
    } catch (error) {
      console.error('Get inventory movements error:', error);
      res.status(500).json({ success: false, message: 'Error fetching inventory movements.' });
    }
  },

  async getCurrentStock(req, res) {
    try {
      const [rows] = await pool.query(
        `SELECT p.id, p.name, p.barcode, p.stock, p.min_stock, c.name as category_name,
                CASE WHEN p.stock <= p.min_stock THEN 1 ELSE 0 END as low_stock
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.active = 1
         ORDER BY p.name ASC`
      );
      res.json({ success: true, data: rows });
    } catch (error) {
      console.error('Get current stock error:', error);
      res.status(500).json({ success: false, message: 'Error fetching stock report.' });
    }
  }
};

module.exports = InventoryController;
