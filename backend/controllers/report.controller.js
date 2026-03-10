const pool = require('../config/database');

const ReportController = {
  async salesByDay(req, res) {
    try {
      const { start_date, end_date } = req.query;
      let query = `SELECT DATE(created_at) as date, COUNT(*) as total_sales, SUM(total) as total_amount
                   FROM sales WHERE 1=1`;
      const params = [];

      if (start_date) {
        query += ' AND DATE(created_at) >= ?';
        params.push(start_date);
      }
      if (end_date) {
        query += ' AND DATE(created_at) <= ?';
        params.push(end_date);
      }

      query += ' GROUP BY DATE(created_at) ORDER BY DATE(created_at) DESC';

      const [rows] = await pool.query(query, params);
      res.json({ success: true, data: rows });
    } catch (error) {
      console.error('Sales by day report error:', error);
      res.status(500).json({ success: false, message: 'Error generating sales report.' });
    }
  },

  async salesByProduct(req, res) {
    try {
      const { start_date, end_date } = req.query;
      let query = `SELECT p.id, p.name, p.barcode, SUM(sd.quantity) as total_quantity,
                          SUM(sd.subtotal) as total_amount
                   FROM sale_details sd
                   JOIN products p ON sd.product_id = p.id
                   JOIN sales s ON sd.sale_id = s.id
                   WHERE 1=1`;
      const params = [];

      if (start_date) {
        query += ' AND DATE(s.created_at) >= ?';
        params.push(start_date);
      }
      if (end_date) {
        query += ' AND DATE(s.created_at) <= ?';
        params.push(end_date);
      }

      query += ' GROUP BY p.id, p.name, p.barcode ORDER BY total_amount DESC';

      const [rows] = await pool.query(query, params);
      res.json({ success: true, data: rows });
    } catch (error) {
      console.error('Sales by product report error:', error);
      res.status(500).json({ success: false, message: 'Error generating product sales report.' });
    }
  },

  async topProducts(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const [rows] = await pool.query(
        `SELECT p.id, p.name, p.barcode, SUM(sd.quantity) as total_quantity,
                SUM(sd.subtotal) as total_amount, COUNT(DISTINCT sd.sale_id) as total_sales
         FROM sale_details sd
         JOIN products p ON sd.product_id = p.id
         GROUP BY p.id, p.name, p.barcode
         ORDER BY total_quantity DESC
         LIMIT ?`,
        [limit]
      );
      res.json({ success: true, data: rows });
    } catch (error) {
      console.error('Top products report error:', error);
      res.status(500).json({ success: false, message: 'Error generating top products report.' });
    }
  },

  async currentInventory(req, res) {
    try {
      const [rows] = await pool.query(
        `SELECT p.id, p.name, p.barcode, p.stock, p.stock_min, p.purchase_price, p.sale_price,
                c.name as category_name,
                (p.stock * p.purchase_price) as stock_value,
                CASE WHEN p.stock <= p.stock_min THEN 1 ELSE 0 END as low_stock
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.status = 1
         ORDER BY p.name ASC`
      );

      const totalValue = rows.reduce((sum, row) => sum + parseFloat(row.stock_value || 0), 0);

      res.json({
        success: true,
        data: {
          products: rows,
          total_products: rows.length,
          low_stock_count: rows.filter(r => r.low_stock).length,
          total_stock_value: totalValue
        }
      });
    } catch (error) {
      console.error('Current inventory report error:', error);
      res.status(500).json({ success: false, message: 'Error generating inventory report.' });
    }
  },

  async purchasesBySupplier(req, res) {
    try {
      const { start_date, end_date } = req.query;
      let query = `SELECT s.id as supplier_id, s.name as supplier_name,
                          COUNT(p.id) as total_purchases, SUM(p.total) as total_amount
                   FROM purchases p
                   JOIN suppliers s ON p.supplier_id = s.id
                   WHERE 1=1`;
      const params = [];

      if (start_date) {
        query += ' AND DATE(p.created_at) >= ?';
        params.push(start_date);
      }
      if (end_date) {
        query += ' AND DATE(p.created_at) <= ?';
        params.push(end_date);
      }

      query += ' GROUP BY s.id, s.name ORDER BY total_amount DESC';

      const [rows] = await pool.query(query, params);
      res.json({ success: true, data: rows });
    } catch (error) {
      console.error('Purchases by supplier report error:', error);
      res.status(500).json({ success: false, message: 'Error generating supplier purchases report.' });
    }
  }
};

module.exports = ReportController;
