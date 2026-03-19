const { sql, poolPromise } = require('../config/database');

const SaleModel = {
  async findAll(date_from, date_to) {
    const pool = await poolPromise;
    const request = pool.request();
    let query = `SELECT s.*, s.invoice_number, s.status, s.cash_received, c.name as customer_name, u.full_name as user_name
       FROM sales s
       LEFT JOIN customers c ON s.customer_id = c.id
       LEFT JOIN users u ON s.user_id = u.id
       WHERE 1=1`;

    if (date_from) {
      query += ' AND s.created_at >= @date_from';
      request.input('date_from', sql.NVarChar, date_from + ' 00:00:00');
    }
    if (date_to) {
      query += ' AND s.created_at <= @date_to';
      request.input('date_to', sql.NVarChar, date_to + ' 23:59:59');
    }

    query += ' ORDER BY s.created_at DESC';
    const result = await request.query(query);
    return result.recordset;
  },

  async findById(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT s.*, s.invoice_number, s.status, s.cash_received, c.name as customer_name, u.full_name as user_name
              FROM sales s
              LEFT JOIN customers c ON s.customer_id = c.id
              LEFT JOIN users u ON s.user_id = u.id
              WHERE s.id = @id`);
    return result.recordset[0] || null;
  },

  async create(saleData, details) {
    const pool = await poolPromise;
    const transaction = new sql.Transaction(pool);
    try {
      await transaction.begin();

      // Check if user has open cash register
      const openRegisters = await new sql.Request(transaction)
        .input('user_id', sql.Int, saleData.user_id)
        .input('status', sql.NVarChar, 'open')
        .query('SELECT id FROM cash_registers WHERE user_id = @user_id AND status = @status');

      if (openRegisters.recordset.length === 0) {
        throw new Error('Debe abrir la caja antes de realizar ventas');
      }

      // Generate invoice number
      const maxIdResult = await new sql.Request(transaction)
        .query('SELECT MAX(id) as max_id FROM sales');
      const nextId = (maxIdResult.recordset[0].max_id || 0) + 1;
      const invoice_number = 'FAC-' + String(nextId).padStart(8, '0');

      const { customer_id, user_id, total, tax, discount, payment_method, notes, cash_received } = saleData;

      // Build INSERT query dynamically based on available columns
      let insertQuery;
      const saleRequest = new sql.Request(transaction)
        .input('customer_id', sql.Int, customer_id)
        .input('user_id', sql.Int, user_id)
        .input('total', sql.Decimal(10, 2), total)
        .input('tax', sql.Decimal(10, 2), tax || 0)
        .input('discount', sql.Decimal(10, 2), discount || 0)
        .input('payment_method', sql.NVarChar, payment_method || 'cash')
        .input('notes', sql.NVarChar, notes)
        .input('invoice_number', sql.NVarChar, invoice_number);

      if (cash_received !== undefined && cash_received !== null) {
        saleRequest.input('cash_received', sql.Decimal(10, 2), cash_received);
        insertQuery = `INSERT INTO sales (customer_id, user_id, total, tax, discount, payment_method, cash_received, notes, invoice_number)
                       OUTPUT INSERTED.id
                       VALUES (@customer_id, @user_id, @total, @tax, @discount, @payment_method, @cash_received, @notes, @invoice_number)`;
      } else {
        insertQuery = `INSERT INTO sales (customer_id, user_id, total, tax, discount, payment_method, notes, invoice_number)
                       OUTPUT INSERTED.id
                       VALUES (@customer_id, @user_id, @total, @tax, @discount, @payment_method, @notes, @invoice_number)`;
      }

      const saleResult = await saleRequest.query(insertQuery);
      const saleId = saleResult.recordset[0].id;

      for (let i = 0; i < details.length; i++) {
        const detail = details[i];
        await new sql.Request(transaction)
          .input('sale_id', sql.Int, saleId)
          .input('product_id', sql.Int, detail.product_id)
          .input('quantity', sql.Int, detail.quantity)
          .input('unit_price', sql.Decimal(10, 2), detail.unit_price)
          .input('subtotal', sql.Decimal(10, 2), detail.quantity * detail.unit_price)
          .query(`INSERT INTO sale_details (sale_id, product_id, quantity, unit_price, subtotal)
                  VALUES (@sale_id, @product_id, @quantity, @unit_price, @subtotal)`);

        await new sql.Request(transaction)
          .input('quantity', sql.Int, detail.quantity)
          .input('product_id', sql.Int, detail.product_id)
          .query('UPDATE products SET stock = stock - @quantity WHERE id = @product_id');

        await new sql.Request(transaction)
          .input('product_id', sql.Int, detail.product_id)
          .input('type', sql.NVarChar, 'exit')
          .input('quantity', sql.Int, detail.quantity)
          .input('reference_type', sql.NVarChar, 'sale')
          .input('reference_id', sql.Int, saleId)
          .input('notes', sql.NVarChar, `Sale #${saleId}`)
          .query(`INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes)
                  VALUES (@product_id, @type, @quantity, @reference_type, @reference_id, @notes)`);
      }

      // Add cash register movement for cash sales
      if (payment_method === 'cash' && cash_received && cash_received > 0) {
        await new sql.Request(transaction)
          .input('cash_register_id', sql.Int, openRegisters.recordset[0].id)
          .input('type', sql.NVarChar, 'sale')
          .input('amount', sql.Decimal(10, 2), total)
          .input('description', sql.NVarChar, `Venta #${saleId}`)
          .input('reference_type', sql.NVarChar, 'sale')
          .input('reference_id', sql.Int, saleId)
          .query(`INSERT INTO cash_movements (cash_register_id, type, amount, description, reference_type, reference_id)
                  VALUES (@cash_register_id, @type, @amount, @description, @reference_type, @reference_id)`);
      }

      await transaction.commit();
      return { saleId, invoice_number };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async cancel(saleId, userId) {
    const pool = await poolPromise;
    const transaction = new sql.Transaction(pool);
    try {
      await transaction.begin();

      // Get sale details
      const saleRows = await new sql.Request(transaction)
        .input('id', sql.Int, saleId)
        .query('SELECT * FROM sales WHERE id = @id');
      if (saleRows.recordset.length === 0) {
        throw new Error('Sale not found');
      }
      const sale = saleRows.recordset[0];

      if (sale.status === 'cancelled') {
        throw new Error('Sale is already cancelled');
      }

      // Get sale detail items
      const detailsResult = await new sql.Request(transaction)
        .input('sale_id', sql.Int, saleId)
        .query('SELECT * FROM sale_details WHERE sale_id = @sale_id');

      // Restore stock and create reverse inventory movements
      for (let i = 0; i < detailsResult.recordset.length; i++) {
        const detail = detailsResult.recordset[i];
        await new sql.Request(transaction)
          .input('quantity', sql.Int, detail.quantity)
          .input('product_id', sql.Int, detail.product_id)
          .query('UPDATE products SET stock = stock + @quantity WHERE id = @product_id');

        await new sql.Request(transaction)
          .input('product_id', sql.Int, detail.product_id)
          .input('type', sql.NVarChar, 'adjustment')
          .input('quantity', sql.Int, detail.quantity)
          .input('reference_type', sql.NVarChar, 'sale')
          .input('reference_id', sql.Int, saleId)
          .input('notes', sql.NVarChar, `Anulacion venta #${saleId}`)
          .query(`INSERT INTO inventory_movements (product_id, type, quantity, reference_type, reference_id, notes)
                  VALUES (@product_id, @type, @quantity, @reference_type, @reference_id, @notes)`);
      }

      // Update sale status to cancelled
      await new sql.Request(transaction)
        .input('status', sql.NVarChar, 'cancelled')
        .input('id', sql.Int, saleId)
        .query('UPDATE sales SET status = @status WHERE id = @id');

      // If there was a cash movement for this sale, create a reverse expense movement
      const cashMovements = await new sql.Request(transaction)
        .input('reference_type', sql.NVarChar, 'sale')
        .input('reference_id', sql.Int, saleId)
        .input('type', sql.NVarChar, 'sale')
        .query('SELECT * FROM cash_movements WHERE reference_type = @reference_type AND reference_id = @reference_id AND type = @type');

      if (cashMovements.recordset.length > 0) {
        const originalMovement = cashMovements.recordset[0];
        await new sql.Request(transaction)
          .input('cash_register_id', sql.Int, originalMovement.cash_register_id)
          .input('type', sql.NVarChar, 'expense')
          .input('amount', sql.Decimal(10, 2), originalMovement.amount)
          .input('description', sql.NVarChar, `Anulacion venta #${saleId}`)
          .input('reference_type', sql.NVarChar, 'sale')
          .input('reference_id', sql.Int, saleId)
          .query(`INSERT INTO cash_movements (cash_register_id, type, amount, description, reference_type, reference_id)
                  VALUES (@cash_register_id, @type, @amount, @description, @reference_type, @reference_id)`);
      }

      await transaction.commit();
      return { saleId, status: 'cancelled' };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async getSaleDetails(saleId) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('sale_id', sql.Int, saleId)
      .query(`SELECT sd.*, p.name as product_name, p.barcode
              FROM sale_details sd
              LEFT JOIN products p ON sd.product_id = p.id
              WHERE sd.sale_id = @sale_id`);
    return result.recordset;
  }
};

module.exports = SaleModel;
