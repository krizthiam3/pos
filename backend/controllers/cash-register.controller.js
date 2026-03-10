const CashRegisterModel = require('../models/cash-register.model');

const CashRegisterController = {
  async open(req, res) {
    try {
      const { opening_amount } = req.body;

      if (opening_amount === undefined || opening_amount === null) {
        return res.status(400).json({ success: false, message: 'Opening amount is required.' });
      }

      const existing = await CashRegisterModel.findOpen(req.user.id);
      if (existing) {
        return res.status(400).json({ success: false, message: 'You already have an open cash register.' });
      }

      const id = await CashRegisterModel.open(req.user.id, opening_amount);
      res.status(201).json({ success: true, data: { id, opening_amount, status: 'open' } });
    } catch (error) {
      console.error('Open cash register error:', error);
      res.status(500).json({ success: false, message: 'Error opening cash register.' });
    }
  },

  async close(req, res) {
    try {
      const { closing_amount } = req.body;

      const register = await CashRegisterModel.findOpen(req.user.id);
      if (!register) {
        return res.status(400).json({ success: false, message: 'No open cash register found.' });
      }

      await CashRegisterModel.close(register.id, closing_amount || 0);

      // Get closing summary
      const summary = await CashRegisterModel.getClosingSummary(register.id);
      const movements = await CashRegisterModel.getMovements(register.id);

      res.json({
        success: true,
        data: {
          id: register.id,
          opening_amount: register.opening_amount,
          closing_amount: closing_amount || 0,
          status: 'closed',
          summary,
          movements
        }
      });
    } catch (error) {
      console.error('Close cash register error:', error);
      res.status(500).json({ success: false, message: 'Error closing cash register.' });
    }
  },

  async addMovement(req, res) {
    try {
      const { type, amount, description } = req.body;

      if (!type || !amount) {
        return res.status(400).json({ success: false, message: 'Type and amount are required.' });
      }

      const register = await CashRegisterModel.findOpen(req.user.id);
      if (!register) {
        return res.status(400).json({ success: false, message: 'No open cash register found.' });
      }

      const id = await CashRegisterModel.addMovement({
        cash_register_id: register.id,
        type,
        amount,
        description
      });

      res.status(201).json({ success: true, data: { id, type, amount, description } });
    } catch (error) {
      console.error('Add cash movement error:', error);
      res.status(500).json({ success: false, message: 'Error adding cash movement.' });
    }
  },

  async getStatus(req, res) {
    try {
      const register = await CashRegisterModel.findOpen(req.user.id);

      if (!register) {
        return res.json({ success: true, data: { is_open: false } });
      }

      const movements = await CashRegisterModel.getMovements(register.id);

      let totalIn = register.opening_amount;
      let totalOut = 0;
      for (const mov of movements) {
        if (mov.type === 'sale' || mov.type === 'income') {
          totalIn += parseFloat(mov.amount);
        } else if (mov.type === 'expense' || mov.type === 'withdrawal') {
          totalOut += parseFloat(mov.amount);
        }
      }

      res.json({
        success: true,
        data: {
          is_open: true,
          register_id: register.id,
          opening_amount: register.opening_amount,
          total_in: totalIn,
          total_out: totalOut,
          expected_amount: totalIn - totalOut,
          movements
        }
      });
    } catch (error) {
      console.error('Get cash register status error:', error);
      res.status(500).json({ success: false, message: 'Error fetching cash register status.' });
    }
  },

  async getSummary(req, res) {
    try {
      const register = await CashRegisterModel.findOpen(req.user.id);

      if (!register) {
        return res.status(400).json({ success: false, message: 'No open cash register found.' });
      }

      const summary = await CashRegisterModel.getClosingSummary(register.id);
      res.json({ success: true, data: summary });
    } catch (error) {
      console.error('Get cash register summary error:', error);
      res.status(500).json({ success: false, message: 'Error fetching cash register summary.' });
    }
  }
};

module.exports = CashRegisterController;
