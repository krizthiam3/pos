const SaleModel = require('../models/sale.model');

const SaleController = {
  async getAll(req, res) {
    try {
      const { date_from, date_to } = req.query;
      const sales = await SaleModel.findAll(date_from, date_to);
      res.json({ success: true, data: sales });
    } catch (error) {
      console.error('Get sales error:', error);
      res.status(500).json({ success: false, message: 'Error fetching sales.' });
    }
  },

  async getById(req, res) {
    try {
      const sale = await SaleModel.findById(req.params.id);
      if (!sale) {
        return res.status(404).json({ success: false, message: 'Sale not found.' });
      }

      const details = await SaleModel.getSaleDetails(req.params.id);
      res.json({ success: true, data: { ...sale, details } });
    } catch (error) {
      console.error('Get sale error:', error);
      res.status(500).json({ success: false, message: 'Error fetching sale.' });
    }
  },

  async create(req, res) {
    try {
      const { customer_id, details, tax, discount, payment_method, notes, cash_received } = req.body;

      if (!details || !details.length) {
        return res.status(400).json({ success: false, message: 'Sale details are required.' });
      }

      // Validate cash_received for cash payments
      if (payment_method === 'cash' && (!cash_received || cash_received <= 0)) {
        return res.status(400).json({ success: false, message: 'Cash received amount is required for cash payments.' });
      }

      let subtotal = 0;
      let totalTax = 0;
      for (const detail of details) {
        if (!detail.product_id || !detail.quantity || !detail.unit_price) {
          return res.status(400).json({ success: false, message: 'Each detail must have product_id, quantity and unit_price.' });
        }
        const itemSubtotal = detail.quantity * detail.unit_price;
        subtotal += itemSubtotal;
        // Accept tax per item from frontend if provided
        if (detail.tax_amount !== undefined && detail.tax_amount !== null) {
          totalTax += parseFloat(detail.tax_amount);
        }
      }

      // Use per-item tax total if available, otherwise use tax field from the request body
      const finalTax = totalTax > 0 ? totalTax : (tax || 0);
      const total = subtotal + finalTax - (discount || 0);

      // Calculate change for cash payments
      let change = 0;
      if (payment_method === 'cash') {
        if (parseFloat(cash_received) < total) {
          return res.status(400).json({ success: false, message: 'Cash received is insufficient to cover the total amount.' });
        }
        change = parseFloat(cash_received) - total;
      }

      const result = await SaleModel.create(
        { customer_id, user_id: req.user.id, total, tax: finalTax, discount, payment_method, notes, cash_received },
        details
      );

      const sale = await SaleModel.findById(result.saleId);
      const saleDetails = await SaleModel.getSaleDetails(result.saleId);

      res.status(201).json({ success: true, data: { ...sale, details: saleDetails, change } });
    } catch (error) {
      console.error('Create sale error:', error);
      if (error.message === 'Debe abrir la caja antes de realizar ventas') {
        return res.status(400).json({ success: false, message: error.message });
      }
      res.status(500).json({ success: false, message: 'Error creating sale.' });
    }
  },

  async cancel(req, res) {
    try {
      const saleId = req.params.id;
      const result = await SaleModel.cancel(saleId, req.user.id);
      const sale = await SaleModel.findById(saleId);
      const details = await SaleModel.getSaleDetails(saleId);
      res.json({ success: true, data: { ...sale, details } });
    } catch (error) {
      console.error('Cancel sale error:', error);
      if (error.message === 'Sale not found') {
        return res.status(404).json({ success: false, message: 'Sale not found.' });
      }
      if (error.message === 'Sale is already cancelled') {
        return res.status(400).json({ success: false, message: 'Sale is already cancelled.' });
      }
      res.status(500).json({ success: false, message: 'Error cancelling sale.' });
    }
  },

  async getReceipt(req, res) {
    try {
      const sale = await SaleModel.findById(req.params.id);
      if (!sale) {
        return res.status(404).json({ success: false, message: 'Sale not found.' });
      }

      const details = await SaleModel.getSaleDetails(req.params.id);

      // Calculate change if cash was received
      let change = 0;
      if (sale.payment_method === 'cash' && sale.cash_received) {
        change = parseFloat(sale.cash_received) - parseFloat(sale.total);
      }

      const receipt = {
        business_name: 'MI NEGOCIO',
        business_address: '',
        business_phone: '',
        business_nit: '',
        invoice_number: sale.invoice_number,
        date: sale.created_at,
        customer_name: sale.customer_name || 'Consumidor Final',
        user_name: sale.user_name,
        items: details.map(d => ({
          product_name: d.product_name,
          barcode: d.barcode,
          quantity: d.quantity,
          unit_price: parseFloat(d.unit_price),
          subtotal: parseFloat(d.subtotal)
        })),
        subtotal: details.reduce((sum, d) => sum + parseFloat(d.subtotal), 0),
        tax: parseFloat(sale.tax),
        discount: parseFloat(sale.discount),
        total: parseFloat(sale.total),
        cash_received: sale.cash_received ? parseFloat(sale.cash_received) : null,
        change: change,
        payment_method: sale.payment_method,
        status: sale.status,
        notes: sale.notes
      };

      res.json({ success: true, data: receipt });
    } catch (error) {
      console.error('Get receipt error:', error);
      res.status(500).json({ success: false, message: 'Error fetching receipt.' });
    }
  }
};

module.exports = SaleController;
