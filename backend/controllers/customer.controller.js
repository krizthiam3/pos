const CustomerModel = require('../models/customer.model');
const pool = require('../config/database');

const CustomerController = {
  async getAll(req, res) {
    try {
      const customers = await CustomerModel.findAll();
      res.json({ success: true, data: customers });
    } catch (error) {
      console.error('Get customers error:', error);
      res.status(500).json({ success: false, message: 'Error fetching customers.' });
    }
  },

  async getActive(req, res) {
    try {
      const customers = await CustomerModel.findAllActive();
      res.json({ success: true, data: customers });
    } catch (error) {
      console.error('Get active customers error:', error);
      res.status(500).json({ success: false, message: 'Error fetching active customers.' });
    }
  },

  async getById(req, res) {
    try {
      const customer = await CustomerModel.findById(req.params.id);
      if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found.' });
      }
      res.json({ success: true, data: customer });
    } catch (error) {
      console.error('Get customer error:', error);
      res.status(500).json({ success: false, message: 'Error fetching customer.' });
    }
  },

  async create(req, res) {
    try {
      const { name, document_number, email, phone, address } = req.body;
      if (!name) {
        return res.status(400).json({ success: false, message: 'Name is required.' });
      }

      const id = await CustomerModel.create({ name, document_number, email, phone, address });
      const customer = await CustomerModel.findById(id);
      res.status(201).json({ success: true, data: customer });
    } catch (error) {
      console.error('Create customer error:', error);
      res.status(500).json({ success: false, message: 'Error creating customer.' });
    }
  },

  async update(req, res) {
    try {
      const { name, document_number, email, phone, address, is_active } = req.body;
      const customer = await CustomerModel.findById(req.params.id);

      if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found.' });
      }

      await CustomerModel.update(req.params.id, { name, document_number, email, phone, address, is_active });
      const updated = await CustomerModel.findById(req.params.id);
      res.json({ success: true, data: updated });
    } catch (error) {
      console.error('Update customer error:', error);
      res.status(500).json({ success: false, message: 'Error updating customer.' });
    }
  },

  async getPurchaseHistory(req, res) {
    try {
      const customer = await CustomerModel.findById(req.params.id);
      if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found.' });
      }

      const [sales] = await pool.query(
        `SELECT s.*, u.full_name as user_name
         FROM sales s
         LEFT JOIN users u ON s.user_id = u.id
         WHERE s.customer_id = ?
         ORDER BY s.created_at DESC`,
        [req.params.id]
      );

      res.json({ success: true, data: sales });
    } catch (error) {
      console.error('Get purchase history error:', error);
      res.status(500).json({ success: false, message: 'Error fetching purchase history.' });
    }
  }
};

module.exports = CustomerController;
