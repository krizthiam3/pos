const pool = require('../config/database');

const ProductModel = {
  async findAll(search, category_id) {
    let query = 'SELECT p.*, p.tax_rate, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (p.name LIKE ? OR p.barcode LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
      query += ' AND p.category_id = ?';
      params.push(category_id);
    }

    query += ' ORDER BY p.name ASC';
    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findAllActive(search, category_id) {
    let query = 'SELECT p.*, p.tax_rate, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.status = 1';
    const params = [];

    if (search) {
      query += ' AND (p.name LIKE ? OR p.barcode LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category_id) {
      query += ' AND p.category_id = ?';
      params.push(category_id);
    }

    query += ' ORDER BY p.name ASC';
    const [rows] = await pool.query(query, params);
    return rows;
  },

  async toggleStatus(id, status) {
    const [result] = await pool.query('UPDATE products SET status = ? WHERE id = ?', [status, id]);
    return result.affectedRows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      'SELECT p.*, p.tax_rate, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async create(productData) {
    const { name, barcode, description, purchase_price, sale_price, stock, stock_min, category_id, supplier_id, tax_rate } = productData;
    const [result] = await pool.query(
      'INSERT INTO products (name, barcode, description, purchase_price, sale_price, stock, stock_min, category_id, supplier_id, tax_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, barcode || null, description, purchase_price || 0, sale_price, stock || 0, stock_min || 0, category_id || null, supplier_id || null, tax_rate || 0]
    );
    return result.insertId;
  },

  async update(id, productData) {
    const { name, barcode, description, purchase_price, sale_price, stock_min, category_id, supplier_id, tax_rate, status } = productData;
    const [result] = await pool.query(
      'UPDATE products SET name = ?, barcode = ?, description = ?, purchase_price = ?, sale_price = ?, stock_min = ?, category_id = ?, supplier_id = ?, tax_rate = ?, status = ? WHERE id = ?',
      [name, barcode || null, description, purchase_price || 0, sale_price, stock_min, category_id || null, supplier_id || null, tax_rate || 0, status !== undefined ? status : 1, id]
    );
    return result.affectedRows;
  },

  async delete(id) {
    const [result] = await pool.query('UPDATE products SET status = 0 WHERE id = ?', [id]);
    return result.affectedRows;
  },

  async updateStock(id, quantity) {
    const [result] = await pool.query('UPDATE products SET stock = stock + ? WHERE id = ?', [quantity, id]);
    return result.affectedRows;
  },

  async findLowStock() {
    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.stock <= p.stock_min AND p.status = 1
       ORDER BY (p.stock - p.stock_min) ASC`
    );
    return rows;
  }
};

module.exports = ProductModel;
