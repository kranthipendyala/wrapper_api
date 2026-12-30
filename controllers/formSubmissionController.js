const FormSubmissionModel = require('../models/formSubmissionModel');
const ConferenceModel = require('../models/conferenceModel');
const { uploadFile } = require('../utils/s3');

const VALID_TYPES = ['register', 'contact', 'abstract', 'brochure', 'subscribers', 'signup', 'getintouch', 'newsletter_signup'];

// Types that are conference-agnostic and don't require a conference_id
const CONFERENCE_OPTIONAL_TYPES = ['newsletter_signup'];

const FIELD_ALIASES = {
  type: 'form_type',
  firstname: 'first_name',
  fname: 'first_name',
  lastname: 'last_name',
  lname: 'last_name',
  reg_type: 'registration_type',
  occupancy: 'room_type',
  checkin_date: 'check_in',
  checkout_date: 'check_out',
  participants: 'num_participants',
  accompanying: 'accompanying_persons',
  reg_price: 'registration_price',
  occupancy_price: 'accommodation_price',
  total_price: 'total_amount',
  price_type: 'currency',
  received_dt: 'payment_date',
  created_at: 'created_dt',
  date: 'created_dt',
  company: 'organization'
};

function resolveAliases(body) {
  const resolved = {};
  for (const [key, value] of Object.entries(body)) {
    const mappedKey = FIELD_ALIASES[key] || key;
    resolved[mappedKey] = value;
  }
  return resolved;
}

const FormSubmissionController = {
  // POST /form-submissions/:type
  async create(req, res) {
    try {
      const type = req.params.type || 'abstract';

      if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({ success: false, message: `Invalid type '${type}'`, valid_types: VALID_TYPES });
      }

      const data = resolveAliases(req.body);

      // Mandatory fields
      if (!data.pc_id) return res.status(400).json({ success: false, message: 'pc_id is required' });
      if (!data.conference_id && !CONFERENCE_OPTIONAL_TYPES.includes(type)) {
        return res.status(400).json({ success: false, message: 'conference_id is required' });
      }
      if (!data.email) return res.status(400).json({ success: false, message: 'email is required' });

      // Set form_type from URL
      data.form_type = type;

      // Map first/last name into the single `name` field so all form types follow the same pattern
      if (!data.name && (data.first_name || data.last_name)) {
        data.name = [data.first_name, data.last_name].filter(Boolean).join(' ').trim();
      }
      delete data.first_name;
      delete data.last_name;

      // Conference-agnostic forms (e.g. newsletter signup) default conference_id to 0
      if (!data.conference_id) data.conference_id = 0;

      // Auto-set defaults
      data.created_dt = data.created_dt || new Date().toISOString().slice(0, 19).replace('T', ' ');
      data.status = data.status !== undefined ? parseInt(data.status) : 1;
      data.admin_status = data.admin_status || 'pending';
      data.sync = 0;
      data.is_deleted = 0;
      data.ip_address = req.headers['x-forwarded-for'] || req.ip || null;
      data.user_agent = req.headers['user-agent'] || null;
      data.source_url = req.headers['referer'] || req.headers['origin'] || null;

      // Parse numeric fields
      if (data.pc_id) data.pc_id = parseInt(data.pc_id);
      if (data.conference_id) data.conference_id = parseInt(data.conference_id);

      // Handle abstract file upload to S3 -> pdf_file
      if (type === 'abstract' && req.file) {
        let conferenceFolder = 'submissions';
        try {
          const conf = await ConferenceModel.findByPcId(data.pc_id);
          if (conf && conf.shortname) {
            conferenceFolder = String(conf.shortname).toLowerCase().replace(/\s+/g, '-');
          }
        } catch (e) { /* fallback to default folder */ }

        const uniqueName = `abstract_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        const uploaded = await uploadFile(req.file, 'abstracts', uniqueName, conferenceFolder);
        data.pdf_file = uploaded.url;
      }

      // Check for existing submission with same pc_id + conference_id + email + form_type
      const existing = await FormSubmissionModel.findExisting(data.pc_id, data.conference_id, data.email, data.form_type);

      if (existing) {
        // Update existing record and increment attempt
        const attempt = (existing.attempt || 1) + 1;
        const updateData = { ...data };
        delete updateData.created_dt; // keep original created_dt
        updateData.attempt = attempt;
        updateData.updated_dt = new Date().toISOString().slice(0, 19).replace('T', ' ');

        const result = await FormSubmissionModel.update(existing.id, updateData);
        return res.status(200).json({ success: true, updated: true, attempt, data: result });
      }

      // New submission
      data.attempt = 1;
      const result = await FormSubmissionModel.create(data);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /form-submissions
  async getAll(req, res) {
    try {
      const { limit, offset, q, ...filters } = req.query;

      if (q) {
        const result = await FormSubmissionModel.search(q, filters, { limit, offset });
        return res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
      }

      const result = await FormSubmissionModel.getAll(filters, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /form-submissions/:type
  async getByType(req, res) {
    try {
      const { type } = req.params;

      if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({ success: false, message: `Invalid type '${type}'`, valid_types: VALID_TYPES });
      }

      const { limit, offset, q, ...filters } = req.query;
      filters.form_type = type;

      if (q) {
        const result = await FormSubmissionModel.search(q, filters, { limit, offset });
        return res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
      }

      const result = await FormSubmissionModel.getAll(filters, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /form-submissions/doc/:id
  async getById(req, res) {
    try {
      const result = await FormSubmissionModel.getById(req.params.id);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Submission not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // PUT /form-submissions/doc/:id
  async update(req, res) {
    try {
      const result = await FormSubmissionModel.update(req.params.id, req.body);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Submission not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // DELETE /form-submissions/doc/:id
  async delete(req, res) {
    try {
      await FormSubmissionModel.delete(req.params.id);
      res.json({ success: true, message: 'Submission deleted' });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Submission not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /form-submissions/search
  async search(req, res) {
    try {
      const { q, limit, offset, ...filters } = req.query;
      if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });

      const result = await FormSubmissionModel.search(q, filters, { limit, offset });
      res.json({ success: true, total: result.total, count: result.data.length, data: result.data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = FormSubmissionController;
