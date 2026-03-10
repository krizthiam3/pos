const CategoryModel = require('../models/category.model');

const CategoryController = {
  async getAll(req, res) {
    try {
      const categories = await CategoryModel.findAll();
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ success: false, message: 'Error fetching categories.' });
    }
  },

  async getActive(req, res) {
    try {
      const categories = await CategoryModel.findAllActive();
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Get active categories error:', error);
      res.status(500).json({ success: false, message: 'Error fetching active categories.' });
    }
  },

  async getById(req, res) {
    try {
      const category = await CategoryModel.findById(req.params.id);
      if (!category) {
        return res.status(404).json({ success: false, message: 'Category not found.' });
      }
      res.json({ success: true, data: category });
    } catch (error) {
      console.error('Get category error:', error);
      res.status(500).json({ success: false, message: 'Error fetching category.' });
    }
  },

  async create(req, res) {
    try {
      const { name, description } = req.body;
      if (!name) {
        return res.status(400).json({ success: false, message: 'Name is required.' });
      }

      const id = await CategoryModel.create({ name, description });
      const category = await CategoryModel.findById(id);
      res.status(201).json({ success: true, data: category });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ success: false, message: 'Error creating category.' });
    }
  },

  async update(req, res) {
    try {
      const { name, description, is_active } = req.body;
      const category = await CategoryModel.findById(req.params.id);

      if (!category) {
        return res.status(404).json({ success: false, message: 'Category not found.' });
      }

      await CategoryModel.update(req.params.id, { name, description, is_active });
      const updated = await CategoryModel.findById(req.params.id);
      res.json({ success: true, data: updated });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({ success: false, message: 'Error updating category.' });
    }
  }
};

module.exports = CategoryController;
