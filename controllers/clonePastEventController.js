const ClonePastEventModel = require('../models/clonePastEventModel');

const ClonePastEventController = {
  async getAll(req, res) {
    try {
      const data = await ClonePastEventModel.getAll();
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getByPcId(req, res) {
    try {
      const data = await ClonePastEventModel.getByPcId(req.params.id);
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async search(req, res) {
    try {
      const { q } = req.query;
      if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      const data = await ClonePastEventModel.search(q);
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = ClonePastEventController;
