const client = require('../config/elasticsearch');
const { getCached } = require('../services/esDocCache');

const INDEX = 'cdbms_speakers_info';

const SpeakerInfoModel = {
  async getAll() {
    const result = await client.search({
      index: INDEX,
      body: { query: { match_all: {} }, size: 1000 }
    });
    return result.hits.hits.map(hit => ({ id: hit._id, ...hit._source }));
  },

  // The list, by-slug and program-by-slug detail paths all funnel through here,
  // each pulling the whole ~2.3MB speakers doc. Cache per id so a burst of slug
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

module.exports = SpeakerInfoModel;
