const axios = require('axios');
const https = require('https');
const cdbmsConfig = require('../config/cdbms');

const client = axios.create({
  baseURL: cdbmsConfig.baseUrl,
  timeout: cdbmsConfig.timeout,
  maxRedirects: 5,
  httpsAgent: new https.Agent({ rejectUnauthorized: false }),
  headers: {
    'Staticauth': cdbmsConfig.apiKey,
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9'
  }
});

const cdbmsHttpClient = {
  async get(path, params = {}) {
    const response = await client.get(path, { params });
    return response.data;
  },

  async post(path, data = {}) {
    const response = await client.post(path, data, {
      headers: { 'Content-Type': 'application/json' }
    });
    return response.data;
  },

  async postFormData(path, formData) {
    const response = await client.post(path, formData, {
      headers: {
        ...formData.getHeaders(),
        'Staticauth': cdbmsConfig.apiKey
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity
    });
    return response.data;
  }
};

module.exports = cdbmsHttpClient;
