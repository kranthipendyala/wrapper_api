const client = require('../config/elasticsearch');

const INDEX = 'cdbms_registration_prices';

const RegistrationPriceModel = {
  async ensureIndex() {
    const exists = await client.indices.exists({ index: INDEX });
    if (!exists) {
      await client.indices.create({
        index: INDEX,
        body: {
          mappings: {
            properties: {
              pc_id:              { type: 'integer' },
              conference_id:      { type: 'integer' },
              registration_type:  { type: 'keyword' },
              sub_type:           { type: 'keyword' },
              category:           { type: 'keyword' },
              early_bird_price:   { type: 'float' },
              regular_price:      { type: 'float' },
              late_price:         { type: 'float' },
              accommodation_price: { type: 'float' },
              accompanying_price: { type: 'float' },
              currency:           { type: 'keyword' },
              early_bird_end:     { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true },
              regular_end:        { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true },
              description:        { type: 'text' },
              includes:           { type: 'text' },
              sort_order:         { type: 'integer' },
              status:             { type: 'integer' },
              is_deleted:         { type: 'integer' },
              created_dt:         { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true },
              updated_dt:         { type: 'date', format: 'yyyy-MM-dd HH:mm:ss||yyyy-MM-dd||epoch_millis', ignore_malformed: true }
            }
          }
        }
      });
    }
    return true;
  },

  async create(data) {
    await this.ensureIndex();
    const result = await client.index({
      index: INDEX,
      body: data,
      refresh: 'wait_for'
    });
    return { id: result._id, ...data };
  },

  async getAll(filters = {}, options = {}) {
    await this.ensureIndex();
    const must = [];

    if (filters.pc_id) must.push({ term: { pc_id: parseInt(filters.pc_id) } });
    if (filters.conference_id) must.push({ term: { conference_id: parseInt(filters.conference_id) } });
    if (filters.registration_type) must.push({ term: { registration_type: filters.registration_type } });
    if (filters.category) must.push({ term: { category: filters.category } });
    if (filters.currency) must.push({ term: { currency: filters.currency } });

    must.push({ term: { is_deleted: 0 } });

    const query = must.length > 0 ? { bool: { must } } : { match_all: {} };

    const result = await client.search({
      index: INDEX,
      body: {
        query,
        sort: [{ sort_order: { order: 'asc' } }, { created_dt: { order: 'desc' } }],
        size: parseInt(options.limit) || 500,
        from: parseInt(options.offset) || 0
      }
    });

    return {
      total: result.hits.total.value,
      data: result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }))
    };
  },

  async getById(id) {
    const result = await client.get({ index: INDEX, id });
    return { id: result._id, ...result._source };
  },

  async search(query, filters = {}, options = {}) {
    await this.ensureIndex();
    const must = [
      { multi_match: { query, fields: ['registration_type', 'sub_type', 'category', 'description', 'includes', 'currency'] } }
    ];

    if (filters.pc_id) must.push({ term: { pc_id: parseInt(filters.pc_id) } });
    if (filters.conference_id) must.push({ term: { conference_id: parseInt(filters.conference_id) } });
    must.push({ term: { is_deleted: 0 } });

    const result = await client.search({
      index: INDEX,
      body: {
        query: { bool: { must } },
        sort: [{ sort_order: { order: 'asc' } }],
        size: parseInt(options.limit) || 100,
        from: parseInt(options.offset) || 0
      }
    });

    return {
      total: result.hits.total.value,
      data: result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }))
    };
  },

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

  async delete(id) {
    return this.update(id, { is_deleted: 1 });
  }
};

module.exports = RegistrationPriceModel;
