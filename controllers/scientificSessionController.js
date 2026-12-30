const ScientificSessionModel = require('../models/scientificSessionModel');

// Slim projection for the sessions list. The big fields per session are what
// bloat the full payload past Next.js's 2MB data-cache ceiling. Drop them for
// list/grid pages; keep titles, slugs (page_url), tags, meta, and ordering
// fields intact.
//
// Measured on pc_226 (474 sessions), which is the payload that produced the
// "items over 2MB can not be cached" log storm:
//
//   full response                        4.68 MB
//   - description, related_sessions      3.70 MB   ← still over the ceiling
//   - talks                              1.26 MB   ← fits, and stays cacheable
//
// `talks` alone is 2.44 MB — over half the document — and is the per-session
// presentation roster. It is NOT part of the CmsSession contract the frontend
// consumes (it is absent from types/cms.ts entirely) and no list or grid view
// reads it; the session detail page builds its abstracts by joining against
// the SPEAKERS aggregate, not from this field. So it is pure transfer cost on
// every list render. Dropped here only — the unprojected response still
// carries it for any client that asks for the full document.
// Plain-text lead for a card, from the session's HTML description. List views
// render `htmlToText(description, 130)`, so 300 characters of text is a
// comfortable margin over what any card actually shows while costing ~140KB
// across all 474 sessions — versus ~980KB for the full HTML.
const LIST_DESCRIPTION_CHARS = 300;

function excerptHtml(html) {
  if (typeof html !== 'string' || html === '') return '';
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length <= LIST_DESCRIPTION_CHARS
    ? text
    : `${text.slice(0, LIST_DESCRIPTION_CHARS).trimEnd()}…`;
}

function projectSessionsList(data) {
  if (!data || !Array.isArray(data.sessions)) return data;
  return {
    ...data,
    sessions: data.sessions.map((s) => ({
      ...s,
      // Truncated, NOT blanked. Blanking it was wrong: the homepage track grid
      // and the /program/scientific-sessions cards both render an excerpt of
      // this field, so an empty string silently strips their copy. Only the
      // session DETAIL page needs the full HTML, and that page should read it
      // from the by-slug endpoint rather than the aggregate.
      description: excerptHtml(s.description),
      related_sessions: '',
      talks: [],
    })),
  };
}

const ScientificSessionController = {
  async getAll(req, res) {
    try {
      const data = await ScientificSessionModel.getAll();
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getById(req, res) {
    try {
      let data = await ScientificSessionModel.getById(req.params.id);
      if (req.query.view === 'list') data = projectSessionsList(data);
      res.json({ success: true, data });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Scientific session not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /:id/by-slug/:slug — one session (full description) matched by page_url.
  // Lets the session detail page fetch ~5KB instead of the 2.26MB list.
  async getBySlug(req, res) {
    try {
      const { id, slug } = req.params;
      const data = await ScientificSessionModel.getById(id);
      const session = (data.sessions || []).find((s) => s.page_url === slug);
      if (!session) {
        return res.status(404).json({ success: false, message: 'Scientific session not found' });
      }
      res.json({ success: true, data: session });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Scientific session not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async search(req, res) {
    try {
      const { q } = req.query;
      if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      const data = await ScientificSessionModel.search(q);
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = ScientificSessionController;
