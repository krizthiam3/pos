const pool = require('../config/database');

const CashRegisterModel = {
  async open(userId, initialAmount) {
    const [result] = await pool.query(
      'INSERT INTO cash_registers (user_id, opening_amount, status) VALUES (?, ?, ?)',
      [userId, initialAmount, 'open']
    );
    return result.insertId;
  },

  async close(registerId, closingAmount) {
    const [result] = await pool.query(
      'UPDATE cash_registers SET closing_amount = ?, status = ?, closed_at = NOW() WHERE id = ?',
      [closingAmount, 'closed', registerId]
    );
    return result.affectedRows;
  },

  async findOpen(userId) {
    const [rows] = await pool.query(
      'SELECT * FROM cash_registers WHERE user_id = ? AND status = ?',
      [userId, 'open']
    );
    return rows[0] || null;
  },

  async getMovements(registerId) {
    const [rows] = await pool.query(
      'SELECT * FROM cash_movements WHERE cash_register_id = ? ORDER BY created_at DESC',
      [registerId]
    );
    return rows;
  },

  async addMovement(movementData) {
    const { cash_register_id, type, amount, description, reference_type, reference_id } = movementData;
    const [result] = await pool.query(
      'INSERT INTO cash_movements (cash_register_id, type, amount, description, reference_type, reference_id) VALUES (?, ?, ?, ?, ?, ?)',
      [cash_register_id, type, amount, description, reference_type || null, reference_id || null]
    );
    return result.insertId;
  },

  async getClosingSummary(registerId) {
    // Get register info
    const [registerRows] = await pool.query('SELECT * FROM cash_registers WHERE id = ?', [registerId]);
    if (registerRows.length === 0) {
      throw new Error('Cash register not found');
    }
    const register = registerRows[0];

    // Get sales made during this register's open period, grouped by payment method
    const [salesByMethod] = await pool.query(
      `SELECT payment_method, COUNT(*) as count, COALESCE(SUM(total), 0) as total
       FROM sales
       WHERE user_id = ? AND status = 'completed'
         AND created_at >= ?
         AND (? IS NULL OR created_at <= ?)
       GROUP BY payment_method`,
      [register.user_id, register.created_at, register.closed_at, register.closed_at]
    );

    // Get total count of sales
    const [salesCount] = await pool.query(
      `SELECT COUNT(*) as total_sales
       FROM sales
       WHERE user_id = ? AND status = 'completed'
         AND created_at >= ?
         AND (? IS NULL OR created_at <= ?)`,
      [register.user_id, register.created_at, register.closed_at, register.closed_at]
    );

    // Get movements summary
    const [movements] = await pool.query(
      'SELECT * FROM cash_movements WHERE cash_register_id = ?',
      [registerId]
    );

    let totalIncomeMovements = 0;
    let totalExpenseMovements = 0;
    let cashSales = 0;

    for (const mov of movements) {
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
    const salesSummary = {
      cash: 0,
      card: 0,
      transfer: 0
    };
    for (const row of salesByMethod) {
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
      total_sales_count: salesCount[0].total_sales,
      total_income_movements: totalIncomeMovements,
      total_expense_movements: totalExpenseMovements,
      cash_sales: cashSales,
      expected_cash: expectedCash,
      difference: register.closing_amount ? parseFloat(register.closing_amount) - expectedCash : null
    };
  }
};

module.exports = CashRegisterModel;
