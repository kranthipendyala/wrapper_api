const client = require('../config/elasticsearch');

const INDEX = 'cdbms_forms_log';

const FormsLogModel = {
  // Create index with mappings if it doesn't exist
  async ensureIndex() {
    const exists = await client.indices.exists({ index: INDEX });
    if (!exists) {
      await client.indices.create({
        index: INDEX,
        body: {
          mappings: {
            properties: {
              submission_id:    { type: 'keyword' },
              form_type:        { type: 'keyword' },
              pc_id:            { type: 'integer' },
              conference_id:    { type: 'integer' },
              email:            { type: 'keyword' },
              action:           { type: 'keyword' },
              error_message:    { type: 'text' },
              error_code:       { type: 'keyword' },
              request_payload:  { type: 'object', enabled: false },
              ip_address:       { type: 'ip', ignore_malformed: true },
              user_agent:       { type: 'text' },
              notes:            { type: 'text' },
              is_deleted:       { type: 'integer' },
              created_dt:       { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true }
            }
          }
        }
      });
    }
    return true;
  },

  // Insert a log entry
  async create(data) {
    await this.ensureIndex();
    const result = await client.index({
      index: INDEX,
      body: data,
      refresh: 'wait_for'
    });
    return { id: result._id, ...data };
  },

  // Get all logs with optional filters
  async getAll(filters = {}, options = {}) {
    await this.ensureIndex();
    const must = [];

    if (filters.submission_id) must.push({ term: { submission_id: filters.submission_id } });
    if (filters.form_type) must.push({ term: { form_type: filters.form_type } });
    if (filters.pc_id) must.push({ term: { pc_id: parseInt(filters.pc_id) } });
    if (filters.conference_id) must.push({ term: { conference_id: parseInt(filters.conference_id) } });
    if (filters.email) must.push({ term: { email: filters.email } });
    if (filters.action) must.push({ term: { action: filters.action } });
    if (filters.error_code) must.push({ term: { error_code: filters.error_code } });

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

  // Get logs by submission ID
  async getBySubmissionId(submissionId, options = {}) {
    await this.ensureIndex();
    const result = await client.search({
      index: INDEX,
      body: {
        query: {
          bool: {
            must: [
              { term: { submission_id: submissionId } },
              { term: { is_deleted: 0 } }
            ]
          }
        },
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

  // Search across text fields
  async search(query, filters = {}, options = {}) {
    await this.ensureIndex();
    const must = [
      { multi_match: { query, fields: ['email', 'action', 'error_message', 'error_code', 'notes'] } }
    ];

    if (filters.submission_id) must.push({ term: { submission_id: filters.submission_id } });
    if (filters.form_type) must.push({ term: { form_type: filters.form_type } });
    if (filters.pc_id) must.push({ term: { pc_id: parseInt(filters.pc_id) } });
    if (filters.action) must.push({ term: { action: filters.action } });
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

  // Update a log entry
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

module.exports = FormsLogModel;
