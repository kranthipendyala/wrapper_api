const RegistrationPriceModel = require('../models/registrationPriceModel');

const RegistrationPriceController = {
  // POST /registration-prices
  async create(req, res) {
    try {
      const data = req.body;

      if (!data.pc_id) return res.status(400).json({ success: false, message: 'pc_id is required' });
      if (!data.conference_id) return res.status(400).json({ success: false, message: 'conference_id is required' });
      if (!data.registration_type) return res.status(400).json({ success: false, message: 'registration_type is required' });

      data.pc_id = parseInt(data.pc_id);
      data.conference_id = parseInt(data.conference_id);
      data.sort_order = data.sort_order !== undefined ? parseInt(data.sort_order) : 0;
      data.status = data.status !== undefined ? parseInt(data.status) : 1;
      data.is_deleted = 0;
      data.created_dt = data.created_dt || new Date().toISOString().slice(0, 19).replace('T', ' ');

      const result = await RegistrationPriceModel.create(data);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /registration-prices
  async getAll(req, res) {
    try {
      const { limit, offset, q, ...filters } = req.query;

      if (q) {
        const result = await RegistrationPriceModel.search(q, filters, { limit, offset });
        return res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
      }

      const result = await RegistrationPriceModel.getAll(filters, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /registration-prices/search
  async search(req, res) {
    try {
      const { q, limit, offset, ...filters } = req.query;
      if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });

      const result = await RegistrationPriceModel.search(q, filters, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /registration-prices/:id
  async getById(req, res) {
    try {
      const result = await RegistrationPriceModel.getById(req.params.id);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Registration price not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // PUT /registration-prices/:id
  async update(req, res) {
    try {
      const result = await RegistrationPriceModel.update(req.params.id, req.body);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Registration price not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // DELETE /registration-prices/:id
  async delete(req, res) {
    try {
      await RegistrationPriceModel.delete(req.params.id);
      res.json({ success: true, message: 'Registration price deleted' });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Registration price not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = RegistrationPriceController;
