const MenuPageModel = require('../models/menuPageModel');

const MenuPageController = {
  async getAllMenuPages(req, res) {
    try {
      const pages = await MenuPageModel.getAll();
      res.json({ success: true, count: pages.length, data: pages });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getMenuPageById(req, res) {
    try {
      const page = await MenuPageModel.getById(req.params.id);
      res.json({ success: true, data: page });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Menu page not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async searchMenuPages(req, res) {
    try {
      const { q } = req.query;
      if (!q) {
        return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      }
      const pages = await MenuPageModel.search(q);
      res.json({ success: true, count: pages.length, data: pages });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async updateMenuPage(req, res) {
    try {
      const result = await MenuPageModel.update(req.params.id, req.body);
      res.json({ success: true, message: 'Menu page updated successfully', data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Menu page not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = MenuPageController;
