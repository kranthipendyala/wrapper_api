const client = require('../config/elasticsearch');

const INDEX = 'cdbms_form_submissions';

const VALID_TYPES = ['register', 'contact', 'abstract', 'brochure', 'subscribers', 'signup', 'getintouch', 'newsletter_signup'];

const FormSubmissionModel = {
  // Create index with mappings if it doesn't exist
  async ensureIndex() {
    const exists = await client.indices.exists({ index: INDEX });
    if (!exists) {
      await client.indices.create({
        index: INDEX,
        body: {
          mappings: {
            properties: {
              form_type:         { type: 'keyword' },
              pc_id:             { type: 'integer' },
              conference_id:     { type: 'integer' },
              title:             { type: 'keyword' },
              name:              { type: 'text', fields: { keyword: { type: 'keyword' } } },
              email:             { type: 'keyword' },
              alt_email:         { type: 'keyword' },
              phone:             { type: 'keyword' },
              whatsapp:          { type: 'keyword' },
              country:           { type: 'text', fields: { keyword: { type: 'keyword' } } },
              city:              { type: 'text', fields: { keyword: { type: 'keyword' } } },
              message:           { type: 'text' },
              organization:      { type: 'text', fields: { keyword: { type: 'keyword' } } },
              institution:       { type: 'text', fields: { keyword: { type: 'keyword' } } },
              interested_in:     { type: 'keyword' },
              abstract_title:    { type: 'text' },
              abstract_file:     { type: 'keyword' },
              registration_type: { type: 'keyword' },
              sub_type:          { type: 'keyword' },
              room_type:         { type: 'keyword' },
              check_in:          { type: 'keyword' },
              check_out:         { type: 'keyword' },
              nights:            { type: 'integer' },
              num_participants:  { type: 'integer' },
              accompanying_persons: { type: 'integer' },
              registration_price:   { type: 'float' },
              accommodation_price:  { type: 'float' },
              accompanying_price:   { type: 'float' },
              discount_reg:         { type: 'float' },
              discount_accom:       { type: 'float' },
              total_amount:         { type: 'float' },
              currency:          { type: 'keyword' },
              currency_rate:     { type: 'float' },
              payment_type:      { type: 'keyword' },
              payment_gateway:   { type: 'keyword' },
              payment_method:    { type: 'keyword' },
              payment_status:    { type: 'keyword' },
              transaction_id:    { type: 'keyword' },
              web_token:         { type: 'keyword' },
              payment_date:      { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true },
              payment_reference: { type: 'keyword' },
              invoice_number:    { type: 'keyword' },
              payment_notes:     { type: 'text' },
              subscription_type: { type: 'keyword' },
              status:            { type: 'integer' },
              admin_status:      { type: 'keyword' },
              ip_address:        { type: 'ip', ignore_malformed: true },
              user_agent:        { type: 'text' },
              source_url:        { type: 'keyword' },
              notes:             { type: 'text' },
              sync:              { type: 'integer' },
              sync_id:           { type: 'keyword' },
              attempt:           { type: 'integer' },
              is_deleted:        { type: 'integer' },
              created_dt:        { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true },
              updated_dt:        { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true }
            }
          }
        }
      });
    }
    return true;
  },

  // Find existing submission by pc_id + conference_id + email + form_type
  async findExisting(pc_id, conference_id, email, form_type) {
    await this.ensureIndex();
    const result = await client.search({
      index: INDEX,
      body: {
        query: {
          bool: {
            must: [
              { term: { pc_id } },
              { term: { conference_id } },
              { term: { email } },
              { term: { form_type } },
              { term: { is_deleted: 0 } }
            ]
          }
        },
        size: 1
      }
    });
    if (result.hits.hits.length > 0) {
      const hit = result.hits.hits[0];
      return { id: hit._id, ...hit._source };
    }
    return null;
  },

  // Insert a form submission
  async create(data) {
    await this.ensureIndex();
    const result = await client.index({
      index: INDEX,
      body: data,
      refresh: 'wait_for'
    });
    return { id: result._id, ...data };
  },

  // Get all submissions with optional filters
  async getAll(filters = {}, options = {}) {
    await this.ensureIndex();
    const must = [];

    if (filters.form_type) must.push({ term: { form_type: filters.form_type } });
    if (filters.pc_id) must.push({ term: { pc_id: parseInt(filters.pc_id) } });
    if (filters.conference_id) must.push({ term: { conference_id: parseInt(filters.conference_id) } });
    if (filters.email) must.push({ term: { email: filters.email } });
    if (filters.admin_status) must.push({ term: { admin_status: filters.admin_status } });
    if (filters.payment_status) must.push({ term: { payment_status: filters.payment_status } });
    if (filters.country) must.push({ match: { country: filters.country } });

    // Always exclude deleted
    must.push({ term: { is_deleted: 0 } });

    const query = must.length > 0 ? { bool: { must } } : { match_all: {} };

    const result = await client.search({
      index: INDEX,
      body: {
        query,
        sort: [{ created_dt: { order: 'desc' } }],
        size: parseInt(options.limit) || 500,
        from: parseInt(options.offset) || 0
      }
    });

    return {
      total: result.hits.total.value,
      data: result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }))
    };
  },

  // Get by ID
  async getById(id) {
    const result = await client.get({ index: INDEX, id });
    return { id: result._id, ...result._source };
  },

  // Search across all text fields
  async search(query, filters = {}, options = {}) {
    await this.ensureIndex();
    const must = [
      { multi_match: { query, fields: ['name', 'email', 'message', 'organization', 'institution', 'abstract_title', 'country', 'city', 'phone'] } }
    ];

    if (filters.form_type) must.push({ term: { form_type: filters.form_type } });
    if (filters.pc_id) must.push({ term: { pc_id: parseInt(filters.pc_id) } });
    must.push({ term: { is_deleted: 0 } });

    const result = await client.search({
      index: INDEX,
      body: {
        query: { bool: { must } },
        sort: [{ created_dt: { order: 'desc' } }],
        size: parseInt(options.limit) || 100,
        from: parseInt(options.offset) || 0
      }
    });

    return {
      total: result.hits.total.value,
      data: result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }))
    };
  },

  // Update a submission
  async update(id, data) {
    data.updated_dt = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const result = await client.update({
      index: INDEX,
      id,
      body: { doc: data },
      refresh: 'wait_for'
    });
    return { id, updated: result.result === 'updated', ...data };
  },

  // Soft delete
  async delete(id) {
    return this.update(id, { is_deleted: 1 });
  }
};

module.exports = FormSubmissionModel;
