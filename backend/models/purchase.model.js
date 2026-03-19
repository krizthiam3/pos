const { sql, poolPromise } = require('../config/database');

const PurchaseModel = {
  async findAll(supplier_id, date_from, date_to) {
    const pool = await poolPromise;
    const request = pool.request();
    let query = `SELECT p.*, s.name as supplier_name, u.full_name as user_name
       FROM purchases p
       LEFT JOIN suppliers s ON p.supplier_id = s.id
       LEFT JOIN users u ON p.user_id = u.id
       WHERE 1=1`;

    if (supplier_id) {
      query += ' AND p.supplier_id = @supplier_id';
      request.input('supplier_id', sql.Int, supplier_id);
    }
    if (date_from) {
      query += ' AND p.created_at >= @date_from';
      request.input('date_from', sql.NVarChar, date_from + ' 00:00:00');
    }
    if (date_to) {
      query += ' AND p.created_at <= @date_to';
      request.input('date_to', sql.NVarChar, date_to + ' 23:59:59');
    }

    query += ' ORDER BY p.created_at DESC';
    const result = await request.query(query);
    return result.recordset;
  },

  async findById(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT p.*, s.name as supplier_name, u.full_name as user_name
              FROM purchases p
              LEFT JOIN suppliers s ON p.supplier_id = s.id
              LEFT JOIN users u ON p.user_id = u.id
              WHERE p.id = @id`);
    return result.recordset[0] || null;
  },

  async create(purchaseData, details) {
    const pool = await poolPromise;
    const transaction = new sql.Transaction(pool);
    try {
      await transaction.begin();

      const { supplier_id, user_id, total, notes } = purchaseData;
      const purchaseResult = await new sql.Request(transaction)
        .input('supplier_id', sql.Int, supplier_id)
        .input('user_id', sql.Int, user_id)
        .input('total', sql.Decimal(10, 2), total)
        .input('notes', sql.NVarChar, notes)
        .query(`INSERT INTO purchases (supplier_id, user_id, total, notes)
                OUTPUT INSERTED.id
                VALUES (@supplier_id, @user_id, @total, @notes)`);
      const purchaseId = purchaseResult.recordset[0].id;

      for (let i = 0; i < details.length; i++) {
        const detail = details[i];
        await new sql.Request(transaction)
          .input('purchase_id', sql.Int, purchaseId)
          .input('product_id', sql.Int, detail.product_id)
          .input('quantity', sql.Int, detail.quantity)
          .input('unit_price', sql.Decimal(10, 2), detail.unit_price)
          .input('subtotal', sql.Decimal(10, 2), detail.quantity * detail.unit_price)
          .query(`INSERT INTO purchase_details (purchase_id, product_id, quantity, unit_price, subtotal)
                  VALUES (@purchase_id, @product_id, @quantity, @unit_price, @subtotal)`);

        await new sql.Request(transaction)
          .input('quantity', sql.Int, detail.quantity)
          .input('product_id', sql.Int, detail.product_id)
          .query('UPDATE products SET stock = stock + @quantity WHERE id = @product_id');

        await new sql.Request(transaction)
          .input('product_id', sql.Int, detail.product_id)
          .input('type', sql.NVarChar, 'entry')
          .input('quantity', sql.Int, detail.quantity)
          .input('reference_type', sql.NVarChar, 'purchase')
          .input('reference_id', sql.Int, purchaseId)
          .input('notes', sql.NVarChar, `Purchase #${purchaseId}`)
          .query(`INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes)
                  VALUES (@product_id, @type, @quantity, @reference_type, @reference_id, @notes)`);
      }

      await transaction.commit();
      return purchaseId;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async getPurchaseDetails(purchaseId) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('purchase_id', sql.Int, purchaseId)
      .query(`SELECT pd.*, p.name as product_name, p.barcode
              FROM purchase_details pd
              LEFT JOIN products p ON pd.product_id = p.id
              WHERE pd.purchase_id = @purchase_id`);
    return result.recordset;
  }
};

module.exports = PurchaseModel;
