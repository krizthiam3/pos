const pool = require('../config/database');

const CategoryModel = {
  async findAll() {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name ASC');
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findAllActive() {
    const [rows] = await pool.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY name ASC');
    return rows;
  },

  async create(categoryData) {
    const { name, description } = categoryData;
    const [result] = await pool.query(
      'INSERT INTO categories (name, description, is_active) VALUES (?, ?, 1)',
      [name, description]
    );
    return result.insertId;
  },

  async update(id, categoryData) {
    const { name, description, is_active } = categoryData;
    const [result] = await pool.query(
      'UPDATE categories SET name = ?, description = ?, is_active = ? WHERE id = ?',
      [name, description, is_active !== undefined ? is_active : 1, id]
    );
    return result.affectedRows;
  }
};

module.exports = CategoryModel;
