const InformationPageModel = require('../models/informationPageModel');

const InformationPageController = {
  async getAllInformationPages(req, res) {
    try {
      const pages = await InformationPageModel.getAll();
      res.json({ success: true, count: pages.length, data: pages });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getInformationPageById(req, res) {
    try {
      const page = await InformationPageModel.getById(req.params.id);
      res.json({ success: true, data: page });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Information page not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async searchInformationPages(req, res) {
    try {
      const { q } = req.query;
      if (!q) {
        return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      }
      const pages = await InformationPageModel.search(q);
      res.json({ success: true, count: pages.length, data: pages });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async updateInformationPage(req, res) {
    try {
      const result = await InformationPageModel.update(req.params.id, req.body);
      res.json({ success: true, message: 'Information page updated successfully', data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Information page not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = InformationPageController;
