const esClient = require('../config/elasticsearch');
const { createOtpSession, sendOtpEmail, verifyOtp } = require('../services/otpService');

const INDEX = 'cdbms_allowed_ip';
const ALLOWED_DOMAIN = 'magnusgroup.co.in';

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.ip || req.connection?.remoteAddress || '';
}

async function ensureIndex() {
  const exists = await esClient.indices.exists({ index: INDEX });
  if (!exists) {
    await esClient.indices.create({
      index: INDEX,
      mappings: {
        properties: {
          ip:            { type: 'ip' },
          name:          { type: 'keyword' },
          email:         { type: 'keyword' },
          phone:         { type: 'keyword' },
          active:        { type: 'boolean' },
          authorized_at: { type: 'date' },
          updated_at:    { type: 'date' }
        }
      }
    });
  }
}

const IpAccessController = {

  /**
   * STEP 1 — Submit form details
   * POST /api/ip-access/submit
   * Body: { name, email, phone? }
   * Validates email domain, sends OTP via SendGrid
   */
  async submitForm(req, res) {
    try {
      const { name, email, phone } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({ success: false, message: 'name is required' });
      }
      if (!email || !email.trim()) {
        return res.status(400).json({ success: false, message: 'email is required' });
      }

      const emailLower = email.trim().toLowerCase();

      // Format validation
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) {
        return res.status(400).json({ success: false, message: 'Invalid email format' });
      }

      // Domain restriction
      const domain = emailLower.split('@')[1];
      if (domain !== ALLOWED_DOMAIN) {
        return res.status(403).json({
          success: false,
          message: 'Invalid email address'
        });
      }

      // Generate OTP and send email
      const otp = await createOtpSession(name.trim(), emailLower, phone ? phone.trim() : null);
      await sendOtpEmail(name.trim(), emailLower, otp);

      res.status(200).json({
        success: true,
        message: `OTP sent to ${emailLower}. Valid for 10 minutes.`,
        email: emailLower
      });
    } catch (error) {
      if (error.response?.body) {
        return res.status(500).json({
          success: false,
          message: 'Failed to send OTP email. Check SendGrid configuration.',
          detail: error.response.body.errors?.[0]?.message
        });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * STEP 2 — Validate OTP
   * POST /api/ip-access/validate-otp
   * Body: { email, otp }
   * On success: stores the requesting IP in cdbms_allowed_ip index
   */
  async validateOtp(req, res) {
    try {
      const { email, otp } = req.body;

      if (!email || !email.trim()) {
        return res.status(400).json({ success: false, message: 'email is required' });
      }
      if (!otp || !otp.trim()) {
        return res.status(400).json({ success: false, message: 'otp is required' });
      }

      const emailLower = email.trim().toLowerCase();
      const session = await verifyOtp(emailLower, otp.trim());

      if (!session) {
        return res.status(401).json({ success: false, message: 'Invalid or expired OTP' });
      }

      // Store IP in cdbms_allowed_ip
      const ip = getClientIp(req);
      await ensureIndex();

      const now = new Date().toISOString();

      // Check if IP already exists — update, else insert
      const existing = await esClient.search({
        index: INDEX,
        query: { term: { ip } }
      });

      if (existing.hits.total.value > 0) {
        const docId = existing.hits.hits[0]._id;
        await esClient.update({
          index: INDEX,
          id: docId,
          doc: {
            name:       session.name,
            email:      session.email,
            phone:      session.phone,
            active:     true,
            updated_at: now
          },
          refresh: true
        });
      } else {
        await esClient.index({
          index: INDEX,
          document: {
            ip,
            name:          session.name,
            email:         session.email,
            phone:         session.phone,
            active:        true,
            authorized_at: now,
            updated_at:    now
          },
          refresh: true
        });
      }

      res.status(200).json({
        success: true,
        message: 'OTP verified. IP authorized successfully.',
        ip,
        user: { name: session.name, email: session.email }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * GET /api/ip-access/status
   * Check if the requesting IP is in cdbms_allowed_ip
   */
  async status(req, res) {
    try {
      const ip = getClientIp(req);
      await ensureIndex();

      const result = await esClient.search({
        index: INDEX,
        query: {
          bool: {
            must: [
              { term: { ip } },
              { term: { active: true } }
            ]
          }
        }
      });

      if (result.hits.total.value === 0) {
        return res.status(200).json({ success: true, authorized: false, ip });
      }

      const doc = result.hits.hits[0]._source;
      res.status(200).json({
        success: true,
        authorized: true,
        ip,
        user: { name: doc.name, email: doc.email },
        authorized_at: doc.authorized_at
      });
    } catch (error) {
      if (error.meta?.statusCode === 404) {
        return res.status(200).json({ success: true, authorized: false, ip: getClientIp(req) });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * GET /api/ip-access/list  [JWT-protected]
   * List all records in cdbms_allowed_ip
   * Query: ?active=true|false
   */
  async list(req, res) {
    try {
      await ensureIndex();

      const must = [];
      if (req.query.active !== undefined) {
        must.push({ term: { active: req.query.active === 'true' } });
      }

      const result = await esClient.search({
        index: INDEX,
        size: 500,
        query: must.length ? { bool: { must } } : { match_all: {} },
        sort: [{ authorized_at: { order: 'desc' } }]
      });

      const data = result.hits.hits.map(h => ({ id: h._id, ...h._source }));
      res.status(200).json({ success: true, total: result.hits.total.value, data });
    } catch (error) {
      if (error.meta?.statusCode === 404) {
        return res.status(200).json({ success: true, total: 0, data: [] });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * PUT /api/ip-access/:id  [JWT-protected]
   * Update name, phone, or active flag of a record
   */
  async update(req, res) {
    try {
      const allowed = ['name', 'phone', 'active'];
      const updates = {};
      for (const key of allowed) {
        if (req.body[key] !== undefined) updates[key] = req.body[key];
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: `No updatable fields. Allowed: ${allowed.join(', ')}`
        });
      }

      updates.updated_at = new Date().toISOString();

      await esClient.update({ index: INDEX, id: req.params.id, doc: updates, refresh: true });
      const doc = await esClient.get({ index: INDEX, id: req.params.id });

      res.status(200).json({ success: true, id: doc._id, data: doc._source });
    } catch (error) {
      if (error.meta?.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Record not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * DELETE /api/ip-access/:id  [JWT-protected]
   * Revoke (soft-delete) an authorized IP
   */
  async revoke(req, res) {
    try {
      await esClient.update({
        index: INDEX,
        id: req.params.id,
        doc: { active: false, updated_at: new Date().toISOString() },
        refresh: true
      });
      res.status(200).json({ success: true, message: 'IP access revoked' });
    } catch (error) {
      if (error.meta?.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Record not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = IpAccessController;
