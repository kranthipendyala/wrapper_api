const cdbmsHttpClient = require('../services/cdbmsHttpClient');

function handleCdbmsError(res, error, resourceName) {
  if (error.response) {
    const status = error.response.status;
    const message = error.response.data?.message || error.response.data?.error || `Failed to fetch ${resourceName}`;
    return res.status(status).json({ success: false, message });
  }
  if (error.code === 'ECONNREFUSED' || error.code === 'ECONNABORTED') {
    return res.status(502).json({ success: false, message: 'CDBMS API is unavailable' });
  }
  res.status(500).json({ success: false, message: error.message });
}

const CdbmsMetadataController = {
  async getAllMetadata(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/metadata');
  res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'metadata');
    }
  },

  async getMetadataByKey(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/metadata/${req.params.key}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'metadata');
    }
  }
};

module.exports = CdbmsMetadataController;
