const client = require('../config/elasticsearch');

const INDEX = 'cdbms_editions';

const EditionModel = {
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
    const result = await client.get({ index: INDEX, id });
    return { id: result._id, ...result._source };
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
  },

  async getUpcoming() {
    const today = new Date().toISOString().split('T')[0];
    const result = await client.search({
      index: INDEX,
      body: {
        query: {
          nested: {
            path: 'editions',
            query: {
              bool: {
                filter: [
                  { range: { 'editions.start_date_iso': { gte: today } } }
                ]
              }
            },
            inner_hits: {
              size: 100,
              sort: [{ 'editions.start_date_iso': { order: 'asc' } }]
            }
          }
        },
        size: 1000,
        _source: { excludes: ['editions'] }
      }
    });

    const upcoming = [];
    for (const hit of result.hits.hits) {
      const parent = { id: hit._id, ...hit._source };
      const inner = hit.inner_hits?.editions?.hits?.hits || [];
      for (const ih of inner) {
        upcoming.push({ ...parent, edition: ih._source });
      }
    }
    upcoming.sort((a, b) => (a.edition.start_date_iso || '').localeCompare(b.edition.start_date_iso || ''));
    return upcoming;
  },

  async update(id, data) {
    const result = await client.update({
      index: INDEX,
      id,
      body: {
        doc: data
      }
    });
    return result;
  }
};

module.exports = EditionModel;
