const ConferenceModel = require('../models/conferenceModel');

const ConferenceController = {
  async getAllConferences(req, res) {
    try {
      const conferences = await ConferenceModel.getAll();
      res.json({ success: true, count: conferences.length, data: conferences });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getConferenceById(req, res) {
    try {
      const conference = await ConferenceModel.getById(req.params.id);
      res.json({ success: true, data: conference });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Conference not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async searchConferences(req, res) {
    try {
      const { q } = req.query;
      if (!q) {
        return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      }
      const conferences = await ConferenceModel.search(q);
      res.json({ success: true, count: conferences.length, data: conferences });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = ConferenceController;
