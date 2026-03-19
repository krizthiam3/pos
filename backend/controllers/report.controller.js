const { sql, poolPromise } = require('../config/database');

const ReportController = {
  async salesByDay(req, res) {
    try {
      const pool = await poolPromise;
      const request = pool.request();
      let query = `SELECT CAST(created_at AS DATE) as date, COUNT(*) as total_sales, SUM(total) as total_amount
                   FROM sales WHERE 1=1`;

      if (req.query.start_date) {
        query += ' AND CAST(created_at AS DATE) >= @start_date';
        request.input('start_date', sql.NVarChar, req.query.start_date);
      }
      if (req.query.end_date) {
        query += ' AND CAST(created_at AS DATE) <= @end_date';
        request.input('end_date', sql.NVarChar, req.query.end_date);
      }

      query += ' GROUP BY CAST(created_at AS DATE) ORDER BY CAST(created_at AS DATE) DESC';

      const result = await request.query(query);
      res.json({ success: true, data: result.recordset });
    } catch (error) {
      console.error('Sales by day report error:', error);
      res.status(500).json({ success: false, message: 'Error generating sales report.' });
    }
  },

  async salesByProduct(req, res) {
    try {
      const pool = await poolPromise;
      const request = pool.request();
      let query = `SELECT p.id, p.name, p.barcode, SUM(sd.quantity) as total_quantity,
                          SUM(sd.subtotal) as total_amount
                   FROM sale_details sd
                   JOIN products p ON sd.product_id = p.id
                   JOIN sales s ON sd.sale_id = s.id
                   WHERE 1=1`;

      if (req.query.start_date) {
        query += ' AND CAST(s.created_at AS DATE) >= @start_date';
        request.input('start_date', sql.NVarChar, req.query.start_date);
      }
      if (req.query.end_date) {
        query += ' AND CAST(s.created_at AS DATE) <= @end_date';
        request.input('end_date', sql.NVarChar, req.query.end_date);
      }

      query += ' GROUP BY p.id, p.name, p.barcode ORDER BY total_amount DESC';

      const result = await request.query(query);
      res.json({ success: true, data: result.recordset });
    } catch (error) {
      console.error('Sales by product report error:', error);
      res.status(500).json({ success: false, message: 'Error generating product sales report.' });
    }
  },

  async topProducts(req, res) {
    try {
      const pool = await poolPromise;
      const limit = parseInt(req.query.limit) || 10;
      const result = await pool.request()
        .input('limit', sql.Int, limit)
        .query(`SELECT TOP (@limit) p.id, p.name, p.barcode, SUM(sd.quantity) as total_quantity,
                SUM(sd.subtotal) as total_amount, COUNT(DISTINCT sd.sale_id) as total_sales
         FROM sale_details sd
         JOIN products p ON sd.product_id = p.id
         GROUP BY p.id, p.name, p.barcode
         ORDER BY total_quantity DESC`);
      res.json({ success: true, data: result.recordset });
    } catch (error) {
      console.error('Top products report error:', error);
      res.status(500).json({ success: false, message: 'Error generating top products report.' });
    }
  },

  async currentInventory(req, res) {
    try {
      const pool = await poolPromise;
      const result = await pool.request()
        .query(`SELECT p.id, p.name, p.barcode, p.stock, p.stock_min, p.purchase_price, p.sale_price,
                c.name as category_name,
                (p.stock * p.purchase_price) as stock_value,
                CASE WHEN p.stock <= p.stock_min THEN 1 ELSE 0 END as low_stock
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.status = 1
         ORDER BY p.name ASC`);

      const rows = result.recordset;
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
      const pool = await poolPromise;
      const request = pool.request();
      let query = `SELECT s.id as supplier_id, s.name as supplier_name,
                          COUNT(p.id) as total_purchases, SUM(p.total) as total_amount
                   FROM purchases p
                   JOIN suppliers s ON p.supplier_id = s.id
                   WHERE 1=1`;

      if (req.query.start_date) {
        query += ' AND CAST(p.created_at AS DATE) >= @start_date';
        request.input('start_date', sql.NVarChar, req.query.start_date);
      }
      if (req.query.end_date) {
        query += ' AND CAST(p.created_at AS DATE) <= @end_date';
        request.input('end_date', sql.NVarChar, req.query.end_date);
      }

      query += ' GROUP BY s.id, s.name ORDER BY total_amount DESC';

      const result = await request.query(query);
      res.json({ success: true, data: result.recordset });
    } catch (error) {
      console.error('Purchases by supplier report error:', error);
      res.status(500).json({ success: false, message: 'Error generating supplier purchases report.' });
    }
  }
};

module.exports = ReportController;
