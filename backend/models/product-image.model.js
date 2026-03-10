const pool = require('../config/database');

const ProductImageModel = {
  async findByProductId(productId) {
    const [rows] = await pool.query(
      'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, created_at ASC',
      [productId]
    );
    return rows;
  },

  async create(imageData) {
    const { product_id, image_url, is_primary } = imageData;
    const [result] = await pool.query(
      'INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)',
      [product_id, image_url, is_primary || false]
    );
    return result.insertId;
  },

  async delete(id) {
    const [result] = await pool.query('DELETE FROM product_images WHERE id = ?', [id]);
    return result.affectedRows;
  },

  async setPrimary(id, productId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query('UPDATE product_images SET is_primary = 0 WHERE product_id = ?', [productId]);
      await connection.query('UPDATE product_images SET is_primary = 1 WHERE id = ?', [id]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
};

module.exports = ProductImageModel;
