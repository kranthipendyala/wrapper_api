const cdbmsHttpClient = require('../services/cdbmsHttpClient');
const FormData = require('form-data');

function handleCdbmsError(res, error, resourceName) {
  if (error.response) {
    const status = error.response.status;
    const message = error.response.data?.message || error.response.data?.error || `Failed to process ${resourceName}`;
    return res.status(status).json({ success: false, message, upstream_status: status });
  }
  if (error.code === 'ECONNREFUSED' || error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
    return res.status(502).json({ success: false, message: 'CDBMS API is unavailable', error_code: error.code, target: error.config?.baseURL });
  }
  res.status(500).json({ success: false, message: error.message, error_code: error.code });
}

const CdbmsFormController = {
  // Contact (getintuch)
  async submitContact(req, res) {
    try {
      const data = await cdbmsHttpClient.post('/getintuch', req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'contact submission');
    }
  },

  async getContacts(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/getintuch', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'contact submissions');
    }
  },

  // Registrations
  async submitRegistration(req, res) {
    try {
      const data = await cdbmsHttpClient.post('/registrations', req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'registration');
    }
  },

  async getRegistrations(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/registrations', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'registrations');
    }
  },

  // Abstracts (JSON or file upload)
  async submitAbstract(req, res) {
    try {
      let data;
      if (req.file) {
        const formData = new FormData();
        for (const [key, value] of Object.entries(req.body)) {
          formData.append(key, value);
        }
        formData.append('abstract_file', req.file.buffer, {
          filename: req.file.originalname,
          contentType: req.file.mimetype
        });
        data = await cdbmsHttpClient.postFormData('/abstracts', formData);
      } else {
        data = await cdbmsHttpClient.post('/abstracts', req.body);
      }
      res.status(201).json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'abstract submission');
    }
  },

  async getAbstracts(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/abstracts', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'abstracts');
    }
  },

  // Brochure
  async submitBrochure(req, res) {
    try {
      const data = await cdbmsHttpClient.post('/brochure', req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'brochure request');
    }
  },

  async getBrochures(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/brochure', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'brochure submissions');
    }
  },

  // Subscribers
  async submitSubscriber(req, res) {
    try {
      const data = await cdbmsHttpClient.post('/subscribers', req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'subscriber');
    }
  },

  async getSubscribers(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/subscribers', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'subscribers');
    }
  },

  // Signup for Updates
  async submitSignup(req, res) {
    try {
      const data = await cdbmsHttpClient.post('/signup-for-updates', req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'signup');
    }
  },

  async getSignups(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/signup-for-updates', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'signups');
    }
  },

  // Generic Form Submissions
  async submitFormGeneric(req, res) {
    try {
      const data = await cdbmsHttpClient.post('/form-submissions', req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'form submission');
    }
  },

  async getFormSubmissions(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/form-submissions', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'form submissions');
    }
  }
};

module.exports = CdbmsFormController;
