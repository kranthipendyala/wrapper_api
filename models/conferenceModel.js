const client = require('../config/elasticsearch');

const INDEX = 'cdbms_primary_conferences';

const ConferenceModel = {
  async getAll() {
    const result = await client.search({
      index: INDEX,
      body: {
        query: { match_all: {} },
        size: 1000
      }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  },

  async getById(id) {
    const result = await client.get({
      index: INDEX,
      id
    });
    return { id: result._id, ...result._source };
  },

  async findByPcId(pc_id) {
    const result = await client.search({
      index: INDEX,
      body: {
        query: {
          bool: {
            should: [
              { term: { id: parseInt(pc_id) } },
              { term: { pc_id: parseInt(pc_id) } }
            ],
            minimum_should_match: 1
          }
        },
        size: 1
      }
    });
    const hit = result.hits.hits[0];
    return hit ? { id: hit._id, ...hit._source } : null;
  },

  async search(query) {
    const result = await client.search({
      index: INDEX,
      body: {
        query: {
          multi_match: {
            query,
            fields: ['*']
          }
        },
        size: 1000
      }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  }
};

module.exports = ConferenceModel;
