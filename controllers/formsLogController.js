const FormsLogModel = require('../models/formsLogModel');

const FormsLogController = {
  // POST /forms-log
  async create(req, res) {
    try {
      const data = { ...req.body };

      // Mandatory fields
      if (!data.form_type) return res.status(400).json({ success: false, message: 'form_type is required' });
      if (!data.pc_id) return res.status(400).json({ success: false, message: 'pc_id is required' });
      if (!data.conference_id) return res.status(400).json({ success: false, message: 'conference_id is required' });
      if (!data.email) return res.status(400).json({ success: false, message: 'email is required' });
      if (!data.action) return res.status(400).json({ success: false, message: 'action is required' });

      // Parse numeric fields
      data.pc_id = parseInt(data.pc_id);
      data.conference_id = parseInt(data.conference_id);

      // Auto-set defaults
      data.created_dt = data.created_dt || new Date().toISOString().slice(0, 19).replace('T', ' ');
      data.is_deleted = 0;
      data.ip_address = req.headers['x-forwarded-for'] || req.ip || null;
      data.user_agent = req.headers['user-agent'] || null;

      const result = await FormsLogModel.create(data);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /forms-log
  async getAll(req, res) {
    try {
      const { limit, offset, q, ...filters } = req.query;

      if (q) {
        const result = await FormsLogModel.search(q, filters, { limit, offset });
        return res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
      }

      const result = await FormsLogModel.getAll(filters, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /forms-log/submission/:submissionId
  async getBySubmissionId(req, res) {
    try {
      const { limit, offset } = req.query;
      const result = await FormsLogModel.getBySubmissionId(req.params.submissionId, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /forms-log/search
  async search(req, res) {
    try {
      const { q, limit, offset, ...filters } = req.query;
      if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });

      const result = await FormsLogModel.search(q, filters, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /forms-log/doc/:id
  async getById(req, res) {
    try {
      const result = await FormsLogModel.getById(req.params.id);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Log entry not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // PUT /forms-log/doc/:id
  async update(req, res) {
    try {
      const result = await FormsLogModel.update(req.params.id, req.body);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Log entry not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // DELETE /forms-log/doc/:id
  async delete(req, res) {
    try {
      await FormsLogModel.delete(req.params.id);
      res.json({ success: true, message: 'Log entry deleted' });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Log entry not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = FormsLogController;
