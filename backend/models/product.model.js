const { sql, poolPromise } = require('../config/database');

const ProductModel = {
  async findAll(search, category_id) {
    const pool = await poolPromise;
    const request = pool.request();
    let query = 'SELECT p.*, p.tax_rate, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1';

    if (search) {
      query += ' AND (p.name LIKE @search OR p.barcode LIKE @search)';
      request.input('search', sql.NVarChar, `%${search}%`);
    }
    if (category_id) {
      query += ' AND p.category_id = @category_id';
      request.input('category_id', sql.Int, category_id);
    }

    query += ' ORDER BY p.name ASC';
    const result = await request.query(query);
    return result.recordset;
  },

  async findAllActive(search, category_id) {
    const pool = await poolPromise;
    const request = pool.request();
    let query = 'SELECT p.*, p.tax_rate, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.status = 1';

    if (search) {
      query += ' AND (p.name LIKE @search OR p.barcode LIKE @search)';
      request.input('search', sql.NVarChar, `%${search}%`);
    }
    if (category_id) {
      query += ' AND p.category_id = @category_id';
      request.input('category_id', sql.Int, category_id);
    }

    query += ' ORDER BY p.name ASC';
    const result = await request.query(query);
    return result.recordset;
  },

  async toggleStatus(id, status) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('status', sql.Bit, status)
      .input('id', sql.Int, id)
      .query('UPDATE products SET status = @status WHERE id = @id');
    return result.rowsAffected[0];
  },

  async findById(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT p.*, p.tax_rate, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = @id');
    return result.recordset[0] || null;
  },

  async create(productData) {
    const pool = await poolPromise;
    const { name, barcode, description, purchase_price, sale_price, stock, stock_min, category_id, supplier_id, tax_rate } = productData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('barcode', sql.NVarChar, barcode || null)
      .input('description', sql.NVarChar, description)
      .input('purchase_price', sql.Decimal(10, 2), purchase_price || 0)
      .input('sale_price', sql.Decimal(10, 2), sale_price)
      .input('stock', sql.Int, stock || 0)
      .input('stock_min', sql.Int, stock_min || 0)
      .input('category_id', sql.Int, category_id || null)
      .input('supplier_id', sql.Int, supplier_id || null)
      .input('tax_rate', sql.Decimal(5, 2), tax_rate || 0)
      .query(`INSERT INTO products (name, barcode, description, purchase_price, sale_price, stock, stock_min, category_id, supplier_id, tax_rate)
              OUTPUT INSERTED.id
              VALUES (@name, @barcode, @description, @purchase_price, @sale_price, @stock, @stock_min, @category_id, @supplier_id, @tax_rate)`);
    return result.recordset[0].id;
  },

  async update(id, productData) {
    const pool = await poolPromise;
    const { name, barcode, description, purchase_price, sale_price, stock_min, category_id, supplier_id, tax_rate, status } = productData;
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('barcode', sql.NVarChar, barcode || null)
      .input('description', sql.NVarChar, description)
      .input('purchase_price', sql.Decimal(10, 2), purchase_price || 0)
      .input('sale_price', sql.Decimal(10, 2), sale_price)
      .input('stock_min', sql.Int, stock_min)
      .input('category_id', sql.Int, category_id || null)
      .input('supplier_id', sql.Int, supplier_id || null)
      .input('tax_rate', sql.Decimal(5, 2), tax_rate || 0)
      .input('status', sql.Bit, status !== undefined ? status : 1)
      .input('id', sql.Int, id)
      .query(`UPDATE products SET name = @name, barcode = @barcode, description = @description,
              purchase_price = @purchase_price, sale_price = @sale_price, stock_min = @stock_min,
              category_id = @category_id, supplier_id = @supplier_id, tax_rate = @tax_rate, status = @status
              WHERE id = @id`);
    return result.rowsAffected[0];
  },

  async delete(id) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('UPDATE products SET status = 0 WHERE id = @id');
    return result.rowsAffected[0];
  },

  async updateStock(id, quantity) {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('quantity', sql.Int, quantity)
      .input('id', sql.Int, id)
      .query('UPDATE products SET stock = stock + @quantity WHERE id = @id');
    return result.rowsAffected[0];
  },

  async findLowStock() {
    const pool = await poolPromise;
    const result = await pool.request()
      .query(`SELECT p.*, c.name as category_name
              FROM products p
              LEFT JOIN categories c ON p.category_id = c.id
              WHERE p.stock <= p.stock_min AND p.status = 1
              ORDER BY (p.stock - p.stock_min) ASC`);
    return result.recordset;
  }
};

module.exports = ProductModel;
