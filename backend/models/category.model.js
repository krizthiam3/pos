const { sql, poolPromise } = require('../config/database');

const CategoryModel = {
  async findAll() {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM categories ORDER BY name ASC');
    return result.recordset;
  },

  async findById(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM categories WHERE id = @id');
    return result.recordset[0] || null;
  },

  async findAllActive() {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM categories WHERE is_active = 1 ORDER BY name ASC');
    return result.recordset;
  },

  async create(categoryData) {
    const pool = await poolPromise;
    const { name, description } = categoryData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('description', sql.NVarChar, description)
      .query(`INSERT INTO categories (name, description, is_active)
              OUTPUT INSERTED.id
              VALUES (@name, @description, 1)`);
    return result.recordset[0].id;
  },

  async update(id, categoryData) {
    const pool = await poolPromise;
    const { name, description, is_active } = categoryData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('description', sql.NVarChar, description)
      .input('is_active', sql.Bit, is_active !== undefined ? is_active : 1)
      .input('id', sql.Int, id)
      .query('UPDATE categories SET name = @name, description = @description, is_active = @is_active WHERE id = @id');
    return result.rowsAffected[0];
  }
};

module.exports = CategoryModel;
