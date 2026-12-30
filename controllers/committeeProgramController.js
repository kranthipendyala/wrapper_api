const CommitteeProgramModel = require('../models/committeeProgramModel');

const CommitteeProgramController = {
  async getAll(req, res) {
    try {
      const data = await CommitteeProgramModel.getAll();
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getById(req, res) {
    try {
      const data = await CommitteeProgramModel.getById(req.params.id);
      res.json({ success: true, data });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Committee program not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async search(req, res) {
    try {
      const { q } = req.query;
      if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      const data = await CommitteeProgramModel.search(q);
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = CommitteeProgramController;
