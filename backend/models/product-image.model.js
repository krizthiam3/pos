const { sql, poolPromise } = require('../config/database');

const ProductImageModel = {
  async findByProductId(productId) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('product_id', sql.Int, productId)
      .query('SELECT * FROM product_images WHERE product_id = @product_id ORDER BY is_primary DESC, created_at ASC');
    return result.recordset;
  },

  async create(imageData) {
    const pool = await poolPromise;
    const { product_id, image_url, is_primary } = imageData;
    const result = await pool.request()
      .input('product_id', sql.Int, product_id)
      .input('image_url', sql.NVarChar, image_url)
      .input('is_primary', sql.Bit, is_primary || 0)
      .query(`INSERT INTO product_images (product_id, image_url, is_primary)
              OUTPUT INSERTED.id
              VALUES (@product_id, @image_url, @is_primary)`);
    return result.recordset[0].id;
  },

  async delete(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM product_images WHERE id = @id');
    return result.rowsAffected[0];
  },

  async setPrimary(id, productId) {
    const pool = await poolPromise;
    const transaction = new sql.Transaction(pool);
    try {
      await transaction.begin();
      await new sql.Request(transaction)
        .input('product_id', sql.Int, productId)
        .query('UPDATE product_images SET is_primary = 0 WHERE product_id = @product_id');
      await new sql.Request(transaction)
        .input('id', sql.Int, id)
        .query('UPDATE product_images SET is_primary = 1 WHERE id = @id');
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};

module.exports = ProductImageModel;
