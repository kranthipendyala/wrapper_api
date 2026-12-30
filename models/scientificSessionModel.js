const client = require('../config/elasticsearch');
const { getCached } = require('../services/esDocCache');

const INDEX = 'cdbms_scientific_sessions';

const ScientificSessionModel = {
  async getAll() {
    const result = await client.search({
      index: INDEX,
      body: { query: { match_all: {} }, size: 1000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  },

  // The list, by-slug and search-by-page detail paths all funnel through here,
  // each pulling the whole ~MB conference doc. Cache per id so a burst of slug
  // lookups for one conference costs a single cross-region ES read.
  async getById(id) {
    return getCached(`${INDEX}:${id}`, async () => {
      const result = await client.get({ index: INDEX, id });
      return { id: result._id, ...result._source };
    });
  },

  async search(query) {
    const result = await client.search({
      index: INDEX,
      body: { query: { multi_match: { query, fields: ['*'] } }, size: 1000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  }
};

module.exports = ScientificSessionModel;
