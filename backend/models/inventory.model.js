const pool = require('../config/database');

const InventoryModel = {
  async findAll(product_id, date_from, date_to) {
    let query = `SELECT im.*, p.name as product_name, p.barcode
                 FROM inventory_movements im
                 LEFT JOIN products p ON im.product_id = p.id
                 WHERE 1=1`;
    const params = [];

    if (product_id) {
      query += ' AND im.product_id = ?';
      params.push(product_id);
    }
    if (date_from) {
      query += ' AND im.created_at >= ?';
      params.push(date_from + ' 00:00:00');
    }
    if (date_to) {
      query += ' AND im.created_at <= ?';
      params.push(date_to + ' 23:59:59');
    }

    query += ' ORDER BY im.created_at DESC';
    const [rows] = await pool.query(query, params);
    return rows;
  },

  async getMovements(productId) {
    const [rows] = await pool.query(
      `SELECT im.*, p.name as product_name
       FROM inventory_movements im
       LEFT JOIN products p ON im.product_id = p.id
       WHERE im.product_id = ?
       ORDER BY im.created_at DESC`,
      [productId]
    );
    return rows;
  },

  async createMovement(movementData) {
    const { product_id, type, quantity, reference_type, reference_id, notes } = movementData;
    const [result] = await pool.query(
      'INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [product_id, type, quantity, reference_type, reference_id, notes]
    );

    // Update product stock
    const stockChange = type === 'entry' ? quantity : -quantity;
    await pool.query('UPDATE products SET stock = stock + ? WHERE id = ?', [stockChange, product_id]);

    return result.insertId;
  }
};

module.exports = InventoryModel;
