const cdbmsHttpClient = require('../services/cdbmsHttpClient');

function handleCdbmsError(res, error, resourceName) {
  if (error.response) {
    const status = error.response.status;
    const message = error.response.data?.message || error.response.data?.error || `Failed to fetch ${resourceName} from CDBMS`;
    return res.status(status).json({ success: false, message, upstream_status: status });
  }
  if (error.code === 'ECONNREFUSED' || error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
    return res.status(502).json({ success: false, message: 'CDBMS API is unavailable', error_code: error.code, target: error.config?.baseURL });
  }
  res.status(500).json({ success: false, message: error.message, error_code: error.code });
}

const CdbmsDataController = {
  // Primary Conferences
  async getPrimaryConferences(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/primary-conferences');
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'primary conferences');
    }
  },

  async getPrimaryConferenceById(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/primary-conferences/${req.params.id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'primary conference');
    }
  },

  // Conferences
  async getConferences(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/conferences', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'conferences');
    }
  },

  async getConferenceById(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/conferences/${req.params.id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'conference');
    }
  },

  // Editions
  async getEditions(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/editions');
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'editions');
    }
  },

  async getEditionsByPcId(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/editions/${req.params.pc_id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'editions');
    }
  },

  // Scientific Sessions
  async getScientificSessions(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/scientific-sessions', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'scientific sessions');
    }
  },

  async getScientificSessionById(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/scientific-sessions/${req.params.id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'scientific session');
    }
  },

  // Committee Members
  async getCommitteeMembers(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/committee-members');
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'committee members');
    }
  },

  async getCommitteeMembersByPcId(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/committee-members/${req.params.pc_id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'committee members');
    }
  },

  // Committee Program
  async getCommitteeProgram(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/committee-program');
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'committee program');
    }
  },

  async getCommitteeProgramByPcId(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/committee-program/${req.params.pc_id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'committee program');
    }
  },

  // Past Events
  async getPastEvents(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/past-events', req.query);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'past events');
    }
  },

  async getPastEventById(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/past-events/${req.params.id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'past event');
    }
  },

  // Information Pages
  async getInformationPages(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/information-pages');
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'information pages');
    }
  },

  async getInformationPagesByPcId(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/information-pages/${req.params.pc_id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'information pages');
    }
  },

  // Menu Pages
  async getMenuPages(req, res) {
    try {
      const data = await cdbmsHttpClient.get('/cdbms/menu-pages');
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'menu pages');
    }
  },

  async getMenuPagesByPcId(req, res) {
    try {
      const data = await cdbmsHttpClient.get(`/api/cdbms/menu-pages/${req.params.pc_id}`);
      res.json({ success: true, data });
    } catch (error) {
      handleCdbmsError(res, error, 'menu pages');
    }
  }
};

module.exports = CdbmsDataController;
