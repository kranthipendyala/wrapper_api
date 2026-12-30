const client = require('../config/elasticsearch');

const INDEX = 'cdbms_clone_pastevents';

const ClonePastEventModel = {
  async getAll() {
    const result = await client.search({
      index: INDEX,
      body: { query: { match_all: {} }, size: 10000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  },

  async getByPcId(pcId) {
    const result = await client.search({
      index: INDEX,
      body: { query: { term: { pc_id: parseInt(pcId) } }, size: 1000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  },

  async search(query) {
    const result = await client.search({
      index: INDEX,
      body: { query: { multi_match: { query, fields: ['*'] } }, size: 1000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  }
};

module.exports = ClonePastEventModel;
