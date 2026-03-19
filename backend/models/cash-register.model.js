const { sql, poolPromise } = require('../config/database');

const CashRegisterModel = {
  async open(userId, initialAmount) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('user_id', sql.Int, userId)
      .input('opening_amount', sql.Decimal(10, 2), initialAmount)
      .input('status', sql.NVarChar, 'open')
      .query(`INSERT INTO cash_registers (user_id, opening_amount, status)
              OUTPUT INSERTED.id
              VALUES (@user_id, @opening_amount, @status)`);
    return result.recordset[0].id;
  },

  async close(registerId, closingAmount) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('closing_amount', sql.Decimal(10, 2), closingAmount)
      .input('status', sql.NVarChar, 'closed')
      .input('id', sql.Int, registerId)
      .query('UPDATE cash_registers SET closing_amount = @closing_amount, status = @status, closed_at = GETDATE() WHERE id = @id');
    return result.rowsAffected[0];
  },

  async findOpen(userId) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('user_id', sql.Int, userId)
      .input('status', sql.NVarChar, 'open')
      .query('SELECT * FROM cash_registers WHERE user_id = @user_id AND status = @status');
    return result.recordset[0] || null;
  },

  async getMovements(registerId) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('cash_register_id', sql.Int, registerId)
      .query('SELECT * FROM cash_movements WHERE cash_register_id = @cash_register_id ORDER BY created_at DESC');
    return result.recordset;
  },

  async addMovement(movementData) {
    const pool = await poolPromise;
    const { cash_register_id, type, amount, description, reference_type, reference_id } = movementData;
    const result = await pool.request()
      .input('cash_register_id', sql.Int, cash_register_id)
      .input('type', sql.NVarChar, type)
      .input('amount', sql.Decimal(10, 2), amount)
      .input('description', sql.NVarChar, description)
      .input('reference_type', sql.NVarChar, reference_type || null)
      .input('reference_id', sql.Int, reference_id || null)
      .query(`INSERT INTO cash_movements (cash_register_id, type, amount, description, reference_type, reference_id)
              OUTPUT INSERTED.id
              VALUES (@cash_register_id, @type, @amount, @description, @reference_type, @reference_id)`);
    return result.recordset[0].id;
  },

  async getClosingSummary(registerId) {
    const pool = await poolPromise;

    // Get register info
    const registerResult = await pool.request()
      .input('id', sql.Int, registerId)
      .query('SELECT * FROM cash_registers WHERE id = @id');
    if (registerResult.recordset.length === 0) {
      throw new Error('Cash register not found');
    }
    const register = registerResult.recordset[0];

    // Get sales made during this register's open period, grouped by payment method
    const salesByMethodResult = await pool.request()
      .input('user_id', sql.Int, register.user_id)
      .input('opened_at', sql.DateTime2, register.opened_at)
      .input('closed_at', sql.DateTime2, register.closed_at)
      .query(`SELECT payment_method, COUNT(*) as count, COALESCE(SUM(total), 0) as total
              FROM sales
              WHERE user_id = @user_id AND status = 'completed'
                AND created_at >= @opened_at
                AND (@closed_at IS NULL OR created_at <= @closed_at)
              GROUP BY payment_method`);

    // Get total count of sales
    const salesCountResult = await pool.request()
      .input('user_id', sql.Int, register.user_id)
      .input('opened_at', sql.DateTime2, register.opened_at)
      .input('closed_at', sql.DateTime2, register.closed_at)
      .query(`SELECT COUNT(*) as total_sales
              FROM sales
              WHERE user_id = @user_id AND status = 'completed'
                AND created_at >= @opened_at
                AND (@closed_at IS NULL OR created_at <= @closed_at)`);

    // Get movements summary
    const movementsResult = await pool.request()
      .input('cash_register_id', sql.Int, registerId)
      .query('SELECT * FROM cash_movements WHERE cash_register_id = @cash_register_id');

    let totalIncomeMovements = 0;
    let totalExpenseMovements = 0;
    let cashSales = 0;

    for (const mov of movementsResult.recordset) {
      const amount = parseFloat(mov.amount);
      if (mov.type === 'income') {
        totalIncomeMovements += amount;
      } else if (mov.type === 'expense' || mov.type === 'withdrawal') {
        totalExpenseMovements += amount;
      } else if (mov.type === 'sale') {
        cashSales += amount;
      }
    }

    // Build sales summary by payment method
    const salesSummary = { cash: 0, card: 0, transfer: 0 };
    for (const row of salesByMethodResult.recordset) {
      if (salesSummary.hasOwnProperty(row.payment_method)) {
        salesSummary[row.payment_method] = parseFloat(row.total);
      }
    }

    const expectedCash = parseFloat(register.opening_amount) + cashSales + totalIncomeMovements - totalExpenseMovements;

    return {
      register_id: registerId,
      opening_amount: parseFloat(register.opening_amount),
      closing_amount: register.closing_amount ? parseFloat(register.closing_amount) : null,
      sales_by_method: salesSummary,
      total_sales_count: salesCountResult.recordset[0].total_sales,
      total_income_movements: totalIncomeMovements,
      total_expense_movements: totalExpenseMovements,
      cash_sales: cashSales,
      expected_cash: expectedCash,
      difference: register.closing_amount ? parseFloat(register.closing_amount) - expectedCash : null
    };
  }
};

module.exports = CashRegisterModel;
