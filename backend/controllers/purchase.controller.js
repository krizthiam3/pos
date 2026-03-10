const PurchaseModel = require('../models/purchase.model');

const PurchaseController = {
  async getAll(req, res) {
    try {
      const { supplier_id, date_from, date_to } = req.query;
      const purchases = await PurchaseModel.findAll(supplier_id, date_from, date_to);
      res.json({ success: true, data: purchases });
    } catch (error) {
      console.error('Get purchases error:', error);
      res.status(500).json({ success: false, message: 'Error fetching purchases.' });
    }
  },

  async getById(req, res) {
    try {
      const purchase = await PurchaseModel.findById(req.params.id);
      if (!purchase) {
        return res.status(404).json({ success: false, message: 'Purchase not found.' });
      }

      const details = await PurchaseModel.getPurchaseDetails(req.params.id);
      res.json({ success: true, data: { ...purchase, details } });
    } catch (error) {
      console.error('Get purchase error:', error);
      res.status(500).json({ success: false, message: 'Error fetching purchase.' });
    }
  },

  async create(req, res) {
    try {
      const { supplier_id, details, notes } = req.body;

      if (!supplier_id || !details || !details.length) {
        return res.status(400).json({ success: false, message: 'Supplier and purchase details are required.' });
      }

      let total = 0;
      for (const detail of details) {
        if (!detail.product_id || !detail.quantity || !detail.unit_price) {
          return res.status(400).json({ success: false, message: 'Each detail must have product_id, quantity and unit_price.' });
        }
        total += detail.quantity * detail.unit_price;
      }

      const purchaseId = await PurchaseModel.create(
        { supplier_id, user_id: req.user.id, total, notes },
        details
      );

      const purchase = await PurchaseModel.findById(purchaseId);
      const purchaseDetails = await PurchaseModel.getPurchaseDetails(purchaseId);

      res.status(201).json({ success: true, data: { ...purchase, details: purchaseDetails } });
    } catch (error) {
      console.error('Create purchase error:', error);
      res.status(500).json({ success: false, message: 'Error creating purchase.' });
    }
  }
};

module.exports = PurchaseController;
