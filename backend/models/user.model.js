const pool = require('../config/database');

const UserModel = {
  async findByUsername(username) {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT id, username, full_name, email, role_id, active, created_at FROM users WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create(userData) {
    const { username, password, full_name, email, role_id } = userData;
    const [result] = await pool.query(
      'INSERT INTO users (username, password, full_name, email, role_id) VALUES (?, ?, ?, ?, ?)',
      [username, password, full_name, email, role_id]
    );
    return result.insertId;
  }
};

module.exports = UserModel;
