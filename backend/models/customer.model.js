const { sql, poolPromise } = require('../config/database');

const CustomerModel = {
  async findAll() {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM customers ORDER BY name ASC');
    return result.recordset;
  },

  async findAllActive() {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM customers WHERE is_active = 1 ORDER BY name ASC');
    return result.recordset;
  },

  async findById(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM customers WHERE id = @id');
    return result.recordset[0] || null;
  },

  async create(customerData) {
    const pool = await poolPromise;
    const { name, document_number, email, phone, address } = customerData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('document_number', sql.NVarChar, document_number)
      .input('email', sql.NVarChar, email)
      .input('phone', sql.NVarChar, phone)
      .input('address', sql.NVarChar, address)
      .query(`INSERT INTO customers (name, document_number, email, phone, address)
              OUTPUT INSERTED.id
              VALUES (@name, @document_number, @email, @phone, @address)`);
    return result.recordset[0].id;
  },

  async update(id, customerData) {
    const pool = await poolPromise;
    const { name, document_number, email, phone, address, is_active } = customerData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('document_number', sql.NVarChar, document_number)
      .input('email', sql.NVarChar, email)
      .input('phone', sql.NVarChar, phone)
      .input('address', sql.NVarChar, address)
      .input('is_active', sql.Bit, is_active !== undefined ? is_active : 1)
      .input('id', sql.Int, id)
      .query('UPDATE customers SET name = @name, document_number = @document_number, email = @email, phone = @phone, address = @address, is_active = @is_active WHERE id = @id');
    return result.rowsAffected[0];
  }
};

module.exports = CustomerModel;
