const pool = require('../config/database');

const PurchaseModel = {
  async findAll(supplier_id, date_from, date_to) {
    let query = `SELECT p.*, s.name as supplier_name, u.full_name as user_name
       FROM purchases p
       LEFT JOIN suppliers s ON p.supplier_id = s.id
       LEFT JOIN users u ON p.user_id = u.id
       WHERE 1=1`;
    const params = [];

    if (supplier_id) {
      query += ' AND p.supplier_id = ?';
      params.push(supplier_id);
    }
    if (date_from) {
      query += ' AND p.created_at >= ?';
      params.push(date_from + ' 00:00:00');
    }
    if (date_to) {
      query += ' AND p.created_at <= ?';
      params.push(date_to + ' 23:59:59');
    }

    query += ' ORDER BY p.created_at DESC';
    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT p.*, s.name as supplier_name, u.full_name as user_name
       FROM purchases p
       LEFT JOIN suppliers s ON p.supplier_id = s.id
       LEFT JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async create(purchaseData, details) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const { supplier_id, user_id, total, notes } = purchaseData;
      const [purchaseResult] = await connection.query(
        'INSERT INTO purchases (supplier_id, user_id, total, notes) VALUES (?, ?, ?, ?)',
        [supplier_id, user_id, total, notes]
      );
      const purchaseId = purchaseResult.insertId;

      for (const detail of details) {
        await connection.query(
          'INSERT INTO purchase_details (purchase_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)',
          [purchaseId, detail.product_id, detail.quantity, detail.unit_price, detail.quantity * detail.unit_price]
        );

        await connection.query(
          'UPDATE products SET stock = stock + ? WHERE id = ?',
          [detail.quantity, detail.product_id]
        );

        await connection.query(
          'INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes) VALUES (?, ?, ?, ?, ?, ?)',
          [detail.product_id, 'entry', detail.quantity, 'purchase', purchaseId, `Purchase #${purchaseId}`]
        );
      }

      await connection.commit();
      return purchaseId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async getPurchaseDetails(purchaseId) {
    const [rows] = await pool.query(
      `SELECT pd.*, p.name as product_name, p.barcode
       FROM purchase_details pd
       LEFT JOIN products p ON pd.product_id = p.id
       WHERE pd.purchase_id = ?`,
      [purchaseId]
    );
    return rows;
  }
};

module.exports = PurchaseModel;
