const { sql, poolPromise } = require('../config/database');

const SupplierModel = {
  async findAll() {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM suppliers ORDER BY name ASC');
    return result.recordset;
  },

  async findAllActive() {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM suppliers ORDER BY name ASC');
    return result.recordset;
  },

  async findById(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM suppliers WHERE id = @id');
    return result.recordset[0] || null;
  },

  async create(supplierData) {
    const pool = await poolPromise;
    const { name, contact_name, email, phone, address } = supplierData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('contact_name', sql.NVarChar, contact_name)
      .input('email', sql.NVarChar, email)
      .input('phone', sql.NVarChar, phone)
      .input('address', sql.NVarChar, address)
      .query(`INSERT INTO suppliers (name, contact_name, email, phone, address)
              OUTPUT INSERTED.id
              VALUES (@name, @contact_name, @email, @phone, @address)`);
    return result.recordset[0].id;
  },

  async update(id, supplierData) {
    const pool = await poolPromise;
    const { name, contact_name, email, phone, address, is_active } = supplierData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('contact_name', sql.NVarChar, contact_name)
      .input('email', sql.NVarChar, email)
      .input('phone', sql.NVarChar, phone)
      .input('address', sql.NVarChar, address)
      .input('is_active', sql.Bit, is_active !== undefined ? is_active : 1)
      .input('id', sql.Int, id)
      .query('UPDATE suppliers SET name = @name, contact_name = @contact_name, email = @email, phone = @phone, address = @address, is_active = @is_active WHERE id = @id');
    return result.rowsAffected[0];
  }
};

module.exports = SupplierModel;
