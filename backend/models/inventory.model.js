const { sql, poolPromise } = require('../config/database');

const InventoryModel = {
  async findAll(product_id, date_from, date_to) {
    const pool = await poolPromise;
    const request = pool.request();
    let query = `SELECT im.*, p.name as product_name, p.barcode
                 FROM inventory_movements im
                 LEFT JOIN products p ON im.product_id = p.id
                 WHERE 1=1`;

    if (product_id) {
      query += ' AND im.product_id = @product_id';
      request.input('product_id', sql.Int, product_id);
    }
    if (date_from) {
      query += ' AND im.created_at >= @date_from';
      request.input('date_from', sql.NVarChar, date_from + ' 00:00:00');
    }
    if (date_to) {
      query += ' AND im.created_at <= @date_to';
      request.input('date_to', sql.NVarChar, date_to + ' 23:59:59');
    }

    query += ' ORDER BY im.created_at DESC';
    const result = await request.query(query);
    return result.recordset;
  },

  async getMovements(productId) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('product_id', sql.Int, productId)
      .query(`SELECT im.*, p.name as product_name
              FROM inventory_movements im
              LEFT JOIN products p ON im.product_id = p.id
              WHERE im.product_id = @product_id
              ORDER BY im.created_at DESC`);
    return result.recordset;
  },

  async createMovement(movementData) {
    const pool = await poolPromise;
    const { product_id, type, quantity, reference_type, reference_id, notes } = movementData;
    const result = await pool.request()
      .input('product_id', sql.Int, product_id)
      .input('type', sql.NVarChar, type)
      .input('quantity', sql.Int, quantity)
      .input('reference_type', sql.NVarChar, reference_type)
      .input('reference_id', sql.Int, reference_id)
      .input('notes', sql.NVarChar, notes)
      .query(`INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes)
              OUTPUT INSERTED.id
              VALUES (@product_id, @type, @quantity, @reference_type, @reference_id, @notes)`);

    // Update product stock
    const stockChange = type === 'entry' ? quantity : -quantity;
    await pool.request()
      .input('stockChange', sql.Int, stockChange)
      .input('product_id', sql.Int, product_id)
      .query('UPDATE products SET stock = stock + @stockChange WHERE id = @product_id');

    return result.recordset[0].id;
  }
};

module.exports = InventoryModel;
