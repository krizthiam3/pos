const pool = require('../config/database');

const SupplierModel = {
  async findAll() {
    const [rows] = await pool.query('SELECT * FROM suppliers ORDER BY name ASC');
    return rows;
  },

  async findAllActive() {
    const [rows] = await pool.query('SELECT * FROM suppliers WHERE is_active = 1 ORDER BY name ASC');
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM suppliers WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create(supplierData) {
    const { name, contact_name, email, phone, address } = supplierData;
    const [result] = await pool.query(
      'INSERT INTO suppliers (name, contact_name, email, phone, address) VALUES (?, ?, ?, ?, ?)',
      [name, contact_name, email, phone, address]
    );
    return result.insertId;
  },

  async update(id, supplierData) {
    const { name, contact_name, email, phone, address, is_active } = supplierData;
    const [result] = await pool.query(
      'UPDATE suppliers SET name = ?, contact_name = ?, email = ?, phone = ?, address = ?, is_active = ? WHERE id = ?',
      [name, contact_name, email, phone, address, is_active !== undefined ? is_active : 1, id]
    );
    return result.affectedRows;
  }
};

module.exports = SupplierModel;
