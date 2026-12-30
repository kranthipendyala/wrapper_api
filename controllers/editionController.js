const EditionModel = require('../models/editionModel');

const EditionController = {
  async getAllEditions(req, res) {
    try {
      const editions = await EditionModel.getAll();
      res.json({ success: true, count: editions.length, data: editions });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getUpcomingEditions(req, res) {
    try {
      const editions = await EditionModel.getUpcoming();
      res.json({ success: true, count: editions.length, data: editions });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getEditionById(req, res) {
    try {
      const edition = await EditionModel.getById(req.params.id);
      res.json({ success: true, data: edition });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Edition not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async searchEditions(req, res) {
    try {
      const { q } = req.query;
      if (!q) {
        return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      }
      const editions = await EditionModel.search(q);
      res.json({ success: true, count: editions.length, data: editions });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async updateEdition(req, res) {
    try {
      const result = await EditionModel.update(req.params.id, req.body);
      res.json({ success: true, message: 'Edition updated successfully', data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Edition not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = EditionController;
