const client = require('../config/elasticsearch');

const INDEX = 'cdbms_committee_program';

const CommitteeProgramModel = {
  async getAll() {
    const result = await client.search({
      index: INDEX,
      body: { query: { match_all: {} }, size: 1000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  },

  async getById(id) {
    const result = await client.get({ index: INDEX, id });
    return { id: result._id, ...result._source };
  },

  async search(query) {
    const result = await client.search({
      index: INDEX,
      body: { query: { multi_match: { query, fields: ['*'] } }, size: 1000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  }
};

module.exports = CommitteeProgramModel;
