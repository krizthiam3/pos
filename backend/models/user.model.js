const { sql, poolPromise } = require('../config/database');

const UserModel = {
  async findByUsername(username) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('username', sql.NVarChar, username)
      .query('SELECT * FROM users WHERE username = @username');
    return result.recordset[0] || null;
  },

  async findById(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT id, username, full_name, email, role_id, status, created_at FROM users WHERE id = @id');
    return result.recordset[0] || null;
  },

  async create(userData) {
    const pool = await poolPromise;
    const { username, password, full_name, email, role_id } = userData;
    const result = await pool.request()
      .input('username', sql.NVarChar, username)
      .input('password', sql.NVarChar, password)
      .input('full_name', sql.NVarChar, full_name)
      .input('email', sql.NVarChar, email)
      .input('role_id', sql.Int, role_id)
      .query(`INSERT INTO users (username, password, full_name, email, role_id)
              OUTPUT INSERTED.id
              VALUES (@username, @password, @full_name, @email, @role_id)`);
    return result.recordset[0].id;
  }
};

module.exports = UserModel;
