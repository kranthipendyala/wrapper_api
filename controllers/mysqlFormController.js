const mysqlClient = require('../services/mysqlClient');

const VALID_FORM_TYPES = ['contact', 'register', 'abstract', 'brochure', 'subscribers', 'signup', 'getintouch'];

// Field aliases: maps incoming field names to form_submissions column names
const FIELD_ALIASES = {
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

// form_submissions table columns
const FORM_COLUMNS = [
  'form_type', 'pc_id', 'conference_id', 'title', 'name', 'email', 'alt_email',
  'phone', 'whatsapp', 'country', 'city', 'message', 'organization', 'institution',
  'interested_in', 'abstract_title', 'abstract_file',
  'registration_type', 'sub_type', 'room_type', 'check_in', 'check_out', 'nights',
  'num_participants', 'accompanying_persons',
  'registration_price', 'accommodation_price', 'accompanying_price',
  'discount_reg', 'discount_accom', 'total_amount',
  'currency', 'currency_rate',
  'payment_type', 'payment_gateway', 'payment_method', 'payment_status',
  'transaction_id', 'web_token', 'payment_date', 'payment_reference',
  'invoice_number', 'payment_notes', 'subscription_type',
  'status', 'admin_status', 'ip_address', 'user_agent', 'source_url',
  'created_dt', 'notes', 'sync', 'sync_id'
];

function handleMysqlError(res, error, resourceName) {
  if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
    return res.status(502).json({ success: false, message: 'MySQL server is unavailable', error_code: error.code });
  }
  if (error.code === 'ER_ACCESS_DENIED_ERROR') {
    return res.status(502).json({ success: false, message: 'MySQL access denied' });
  }
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'Duplicate entry', detail: error.message });
  }
  if (error.code === 'ER_BAD_FIELD_ERROR') {
    return res.status(400).json({ success: false, message: 'Invalid field in request', detail: error.message });
  }
  res.status(500).json({ success: false, message: `Failed to process ${resourceName}`, detail: error.message });
}

function resolveAliases(body) {
  const resolved = {};
  for (const [key, value] of Object.entries(body)) {
    const mappedKey = FIELD_ALIASES[key] || key;
    if (FORM_COLUMNS.includes(mappedKey)) {
      resolved[mappedKey] = value;
    }
  }
  return resolved;
}

const MysqlFormController = {
  // Submit form to form_submissions table
  async submit(req, res) {
    try {
      const { formType } = req.params;

      if (!VALID_FORM_TYPES.includes(formType)) {
        return res.status(400).json({
          success: false,
          message: `Invalid form type '${formType}'`,
          valid_types: VALID_FORM_TYPES
        });
      }

      const insertData = resolveAliases(req.body);

      // Set form_type from URL param
      insertData.form_type = formType;

      // Required field: pc_id
      if (!insertData.pc_id) {
        return res.status(400).json({ success: false, message: 'pc_id is required' });
      }

      // Auto-set fields
      insertData.created_dt = insertData.created_dt || new Date().toISOString().slice(0, 19).replace('T', ' ');
      insertData.status = insertData.status !== undefined ? insertData.status : 1;
      insertData.admin_status = insertData.admin_status || 'pending';
      insertData.sync = 0;
      insertData.is_deleted = 0;

      // Capture request metadata
      insertData.ip_address = req.headers['x-forwarded-for'] || req.ip || req.connection?.remoteAddress;
      insertData.user_agent = req.headers['user-agent'] || null;
      insertData.source_url = req.headers['referer'] || req.headers['origin'] || null;

      const result = await mysqlClient.insert('form_submissions', insertData);

      // Generate sync_id after insert
      const syncId = `${formType}_${insertData.pc_id}_${result.insertId}`;
      await mysqlClient.query('UPDATE `form_submissions` SET `sync_id` = ? WHERE `id` = ?', [syncId, result.insertId]);

      res.status(201).json({
        success: true,
        data: { id: result.insertId, sync_id: syncId, ...insertData }
      });
    } catch (error) {
      handleMysqlError(res, error, `${req.params.formType} submission`);
    }
  },

  // Get form submissions with filters
  async get(req, res) {
    try {
      const { formType } = req.params;

      if (!VALID_FORM_TYPES.includes(formType)) {
        return res.status(400).json({
          success: false,
          message: `Invalid form type '${formType}'`,
          valid_types: VALID_FORM_TYPES
        });
      }

      const { limit, offset, orderBy, since, ...filters } = req.query;

      // Always filter by form_type and exclude deleted
      filters.form_type = formType;
      filters.is_deleted = '0';

      const data = await mysqlClient.select('form_submissions', filters, {
        limit: limit || 500,
        offset,
        orderBy: orderBy || 'created_dt'
      });

      res.json({ success: true, count: data.length, data });
    } catch (error) {
      handleMysqlError(res, error, `${req.params.formType} retrieval`);
    }
  },

  // Get all form submissions across all types
  async getAll(req, res) {
    try {
      const { limit, offset, orderBy, ...filters } = req.query;
      filters.is_deleted = '0';

      const data = await mysqlClient.select('form_submissions', filters, {
        limit: limit || 500,
        offset,
        orderBy: orderBy || 'created_dt'
      });

      res.json({ success: true, count: data.length, data });
    } catch (error) {
      handleMysqlError(res, error, 'form submissions');
    }
  },

  // Get form_submissions table columns
  async getColumns(req, res) {
    try {
      res.json({
        success: true,
        table: 'form_submissions',
        valid_form_types: VALID_FORM_TYPES,
        columns: FORM_COLUMNS,
        field_aliases: FIELD_ALIASES
      });
    } catch (error) {
      handleMysqlError(res, error, 'columns');
    }
  },

  // List all available tables
  async listTables(req, res) {
    try {
      const mysqlConfig = require('../config/mysql');
      const rows = await mysqlClient.query(
        'SELECT TABLE_NAME, TABLE_ROWS FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME',
        [mysqlConfig.database]
      );
      res.json({ success: true, count: rows.length, tables: rows.map(r => ({ name: r.TABLE_NAME, rows: r.TABLE_ROWS })) });
    } catch (error) {
      handleMysqlError(res, error, 'table listing');
    }
  }
};

module.exports = MysqlFormController;
