const pool = require('../config/database');

const SaleModel = {
  async findAll(date_from, date_to) {
    let query = `SELECT s.*, s.invoice_number, s.status, s.cash_received, c.name as customer_name, u.full_name as user_name
       FROM sales s
       LEFT JOIN customers c ON s.customer_id = c.id
       LEFT JOIN users u ON s.user_id = u.id
       WHERE 1=1`;
    const params = [];

    if (date_from) {
      query += ' AND s.created_at >= ?';
      params.push(date_from + ' 00:00:00');
    }
    if (date_to) {
      query += ' AND s.created_at <= ?';
      params.push(date_to + ' 23:59:59');
    }

    query += ' ORDER BY s.created_at DESC';
    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT s.*, s.invoice_number, s.status, s.cash_received, c.name as customer_name, u.full_name as user_name
       FROM sales s
       LEFT JOIN customers c ON s.customer_id = c.id
       LEFT JOIN users u ON s.user_id = u.id
       WHERE s.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async create(saleData, details) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Check if user has open cash register
      const [openRegisters] = await connection.query(
        'SELECT id FROM cash_registers WHERE user_id = ? AND status = ?',
        [saleData.user_id, 'open']
      );

      if (openRegisters.length === 0) {
        throw new Error('Debe abrir la caja antes de realizar ventas');
      }

      // Generate invoice number
      const [maxIdResult] = await connection.query('SELECT MAX(id) as max_id FROM sales');
      const nextId = (maxIdResult[0].max_id || 0) + 1;
      const invoice_number = 'FAC-' + String(nextId).padStart(8, '0');

      const { customer_id, user_id, total, tax, discount, payment_method, notes, cash_received } = saleData;
      
      // Build INSERT query dynamically based on available columns
      const insertFields = ['customer_id', 'user_id', 'total', 'tax', 'discount', 'payment_method', 'notes'];
      const insertValues = [customer_id, user_id, total, tax || 0, discount || 0, payment_method || 'cash', notes];
      const insertParams = [];

      // Add cash_received if provided
      if (cash_received !== undefined && cash_received !== null) {
        insertFields.push('cash_received');
        insertValues.push(cash_received);
      }

      const [saleResult] = await connection.query(
        `INSERT INTO sales (${insertFields.join(', ')}, invoice_number) VALUES (${insertFields.map(() => '?').join(', ')}, ?)`,
        [...insertValues, invoice_number]
      );
      const saleId = saleResult.insertId;

      for (const detail of details) {
        await connection.query(
          'INSERT INTO sale_details (sale_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)',
          [saleId, detail.product_id, detail.quantity, detail.unit_price, detail.quantity * detail.unit_price]
        );

        await connection.query(
          'UPDATE products SET stock = stock - ? WHERE id = ?',
          [detail.quantity, detail.product_id]
        );

        await connection.query(
          'INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes) VALUES (?, ?, ?, ?, ?, ?)',
          [detail.product_id, 'exit', detail.quantity, 'sale', saleId, `Sale #${saleId}`]
        );
      }

      // Add cash register movement for all sales
      if (payment_method === 'cash' && cash_received && cash_received > 0) {
        await connection.query(
          'INSERT INTO cash_movements (cash_register_id, type, amount, description, reference_type, reference_id) VALUES (?, ?, ?, ?, ?, ?)',
          [openRegisters[0].id, 'sale', total, `Venta #${saleId}`, 'sale', saleId]
        );
      }

      await connection.commit();
      return { saleId, invoice_number };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async cancel(saleId, userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Get sale details
      const [saleRows] = await connection.query('SELECT * FROM sales WHERE id = ?', [saleId]);
      if (saleRows.length === 0) {
        throw new Error('Sale not found');
      }
      const sale = saleRows[0];

      // Check if already cancelled
      if (sale.status === 'cancelled') {
        throw new Error('Sale is already cancelled');
      }

      // Get sale detail items
      const [details] = await connection.query('SELECT * FROM sale_details WHERE sale_id = ?', [saleId]);

      // Restore stock and create reverse inventory movements
      for (const detail of details) {
        await connection.query(
          'UPDATE products SET stock = stock + ? WHERE id = ?',
          [detail.quantity, detail.product_id]
        );

        await connection.query(
          'INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes) VALUES (?, ?, ?, ?, ?, ?)',
          [detail.product_id, 'adjustment', detail.quantity, 'sale', saleId, `Anulacion venta #${saleId}`]
        );
      }

      // Update sale status to cancelled
      await connection.query('UPDATE sales SET status = ? WHERE id = ?', ['cancelled', saleId]);

      // If there was a cash movement for this sale, create a reverse expense movement
      const [cashMovements] = await connection.query(
        'SELECT * FROM cash_movements WHERE reference_type = ? AND reference_id = ? AND type = ?',
        ['sale', saleId, 'sale']
      );

      if (cashMovements.length > 0) {
        const originalMovement = cashMovements[0];
        await connection.query(
          'INSERT INTO cash_movements (cash_register_id, type, amount, description, reference_type, reference_id) VALUES (?, ?, ?, ?, ?, ?)',
          [originalMovement.cash_register_id, 'expense', originalMovement.amount, `Anulacion venta #${saleId}`, 'sale', saleId]
        );
      }

      await connection.commit();
      return { saleId, status: 'cancelled' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async getSaleDetails(saleId) {
    const [rows] = await pool.query(
      `SELECT sd.*, p.name as product_name, p.barcode
       FROM sale_details sd
       LEFT JOIN products p ON sd.product_id = p.id
       WHERE sd.sale_id = ?`,
      [saleId]
    );
    return rows;
  }
};

module.exports = SaleModel;
