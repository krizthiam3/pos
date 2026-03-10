const pool = require('../config/database');

const CustomerModel = {
  async findAll() {
    const [rows] = await pool.query('SELECT * FROM customers ORDER BY name ASC');
    return rows;
  },

  async findAllActive() {
    const [rows] = await pool.query('SELECT * FROM customers WHERE is_active = 1 ORDER BY name ASC');
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create(customerData) {
    const { name, document_number, email, phone, address } = customerData;
    const [result] = await pool.query(
      'INSERT INTO customers (name, document_number, email, phone, address) VALUES (?, ?, ?, ?, ?)',
      [name, document_number, email, phone, address]
    );
    return result.insertId;
  },

  async update(id, customerData) {
    const { name, document_number, email, phone, address, is_active } = customerData;
    const [result] = await pool.query(
      'UPDATE customers SET name = ?, document_number = ?, email = ?, phone = ?, address = ?, is_active = ? WHERE id = ?',
      [name, document_number, email, phone, address, is_active !== undefined ? is_active : 1, id]
    );
    return result.affectedRows;
  }
};

module.exports = CustomerModel;
