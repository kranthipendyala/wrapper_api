const SpeakerInfoModel = require('../models/speakerInfoModel');

// Mirror of the frontend lib/cms.ts `toSlug` so by-slug lookups match the
// URLs the Next.js app generates: lowercase, non-alphanumeric -> "-", trimmed.
function slugify(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Strip HTML tags, collapse whitespace, and truncate to `n` chars. Used to
// shrink the list payload below Next.js's 2MB data-cache ceiling while still
// giving list pages a short abstract preview.
function excerpt(html, n) {
  const text = String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > n ? text.slice(0, n) : text;
}

// Slim projection for list/grid pages. The two giant HTML blobs per record —
// `biography` and `program_editions[].abstract` — are what push the full
// payload over 2MB. Drop the bio and truncate each abstract; keep everything
// else (names, photos, editions, titles, meta) so list pages render unchanged.
function projectSpeakersList(data) {
  if (!data || !Array.isArray(data.speakers)) return data;
  return {
    ...data,
    speakers: data.speakers.map((s) => ({
      ...s,
      biography: '',
      program_editions: (s.program_editions || []).map((pe) => ({
        ...pe,
        abstract: excerpt(pe.abstract, 300),
      })),
    })),
  };
}

const SpeakerInfoController = {
  async getAll(req, res) {
    try {
      const data = await SpeakerInfoModel.getAll();
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getById(req, res) {
    try {
      let data = await SpeakerInfoModel.getById(req.params.id);
      if (req.query.view === 'list') data = projectSpeakersList(data);
      res.json({ success: true, data });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Speaker not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /:id/by-slug/:slug — one speaker (full bio + program editions) matched
  // by slugified name. Lets detail pages fetch ~5KB instead of the 2.3MB list.
  async getBySlug(req, res) {
    try {
      const { id, slug } = req.params;
      const data = await SpeakerInfoModel.getById(id);
      const speaker = (data.speakers || []).find((s) => slugify(s.name) === slug);
      if (!speaker) {
        return res.status(404).json({ success: false, message: 'Speaker not found' });
      }
      res.json({ success: true, data: speaker });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Speaker not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // GET /:id/program/:year/:slug — one { speaker, program } pair (full abstract
  // + bio) matched by year + slugified talk title.
  async getProgramBySlug(req, res) {
    try {
      const { id, year, slug } = req.params;
      const data = await SpeakerInfoModel.getById(id);
      for (const speaker of data.speakers || []) {
        for (const pe of speaker.program_editions || []) {
          if (pe.conf_year === year && pe.status === 1 && pe.title && slugify(pe.title) === slug) {
            return res.json({ success: true, data: { speaker, program: pe } });
          }
        }
      }
      res.status(404).json({ success: false, message: 'Program not found' });
    } catch (error) {
      if (error.meta && error.meta.statusCode === 404) {
        return res.status(404).json({ success: false, message: 'Program not found' });
      }
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async search(req, res) {
    try {
      const { q } = req.query;
      if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
      const data = await SpeakerInfoModel.search(q);
      res.json({ success: true, count: data.length, data });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = SpeakerInfoController;
