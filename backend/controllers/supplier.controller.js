const SupplierModel = require('../models/supplier.model');

const SupplierController = {
  async getAll(req, res) {
    try {
      const suppliers = await SupplierModel.findAll();
      res.json({ success: true, data: suppliers });
    } catch (error) {
      console.error('Get suppliers error:', error);
      res.status(500).json({ success: false, message: 'Error fetching suppliers.' });
    }
  },

  async getActive(req, res) {
    try {
      const suppliers = await SupplierModel.findAllActive();
      res.json({ success: true, data: suppliers });
    } catch (error) {
      console.error('Get active suppliers error:', error);
      res.status(500).json({ success: false, message: 'Error fetching active suppliers.' });
    }
  },

  async getById(req, res) {
    try {
      const supplier = await SupplierModel.findById(req.params.id);
      if (!supplier) {
        return res.status(404).json({ success: false, message: 'Supplier not found.' });
      }
      res.json({ success: true, data: supplier });
    } catch (error) {
      console.error('Get supplier error:', error);
      res.status(500).json({ success: false, message: 'Error fetching supplier.' });
    }
  },

  async create(req, res) {
    try {
      const { name, contact_name, email, phone, address } = req.body;
      if (!name) {
        return res.status(400).json({ success: false, message: 'Name is required.' });
      }

      const id = await SupplierModel.create({ name, contact_name, email, phone, address });
      const supplier = await SupplierModel.findById(id);
      res.status(201).json({ success: true, data: supplier });
    } catch (error) {
      console.error('Create supplier error:', error);
      res.status(500).json({ success: false, message: 'Error creating supplier.' });
    }
  },

  async update(req, res) {
    try {
      const { name, contact_name, email, phone, address, is_active } = req.body;
      const supplier = await SupplierModel.findById(req.params.id);

      if (!supplier) {
        return res.status(404).json({ success: false, message: 'Supplier not found.' });
      }

      await SupplierModel.update(req.params.id, { name, contact_name, email, phone, address, is_active });
      const updated = await SupplierModel.findById(req.params.id);
      res.json({ success: true, data: updated });
    } catch (error) {
      console.error('Update supplier error:', error);
      res.status(500).json({ success: false, message: 'Error updating supplier.' });
    }
  }
};

module.exports = SupplierController;
