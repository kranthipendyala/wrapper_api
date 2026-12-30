const express = require('express');
const authRoutes = require('./routes/authRoutes');
const conferenceRoutes = require('./routes/conferenceRoutes');
const pastEventRoutes = require('./routes/pastEventRoutes');
const clonePastEventRoutes = require('./routes/clonePastEventRoutes');
const scientificSessionRoutes = require('./routes/scientificSessionRoutes');
const committeeMemberRoutes = require('./routes/committeeMemberRoutes');
const committeeProgramRoutes = require('./routes/committeeProgramRoutes');
const informationPageRoutes = require('./routes/informationPageRoutes');
const editionRoutes = require('./routes/editionRoutes');
const menuPageRoutes = require('./routes/menuPageRoutes');
const cdbmsDataRoutes = require('./routes/cdbmsDataRoutes');
const cdbmsFormRoutes = require('./routes/cdbmsFormRoutes');
const cdbmsMetadataRoutes = require('./routes/cdbmsMetadataRoutes');
const mysqlFormRoutes = require('./routes/mysqlFormRoutes');
const formSubmissionRoutes = require('./routes/formSubmissionRoutes');
const speakerInfoRoutes = require('./routes/speakerInfoRoutes');
const ipAccessRoutes = require('./routes/ipAccessRoutes');
const registrationPriceRoutes = require('./routes/registrationPriceRoutes');
const tryingFormSubmissionRoutes = require('./routes/tryingFormSubmissionRoutes');
const formsLogRoutes = require('./routes/formsLogRoutes');
const publicScientificSessionRoutes = require('./routes/publicScientificSessionRoutes');
const publicSpeakerInfoRoutes = require('./routes/publicSpeakerInfoRoutes');
const publicReadCache = require('./middleware/cacheControl');

const app = express();
const PORT = 5000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Public, read-only content routes get short CDN caching (GET only). This is
// data-shape-neutral — see middleware/cacheControl.js. Mounted per-route so it
// never reaches auth, OTP, form-write, admin or CDBMS endpoints below.
app.use('/api/auth', authRoutes);
app.use('/api/conferences', publicReadCache, conferenceRoutes);
app.use('/api/past-events', publicReadCache, pastEventRoutes);
app.use('/api/clone-past-events', publicReadCache, clonePastEventRoutes);
app.use('/api/scientific-sessions', publicReadCache, scientificSessionRoutes);
app.use('/api/committee-members', publicReadCache, committeeMemberRoutes);
app.use('/api/committee-program', publicReadCache, committeeProgramRoutes);
app.use('/api/information-pages', publicReadCache, informationPageRoutes);
app.use('/api/editions', publicReadCache, editionRoutes);
app.use('/api/menu-pages', publicReadCache, menuPageRoutes);

// CDBMS API wrapper routes
app.use('/api/cdbms', cdbmsDataRoutes);
app.use('/api/cdbms/forms', cdbmsFormRoutes);
app.use('/api/cdbms/metadata', cdbmsMetadataRoutes);

// Elasticsearch form submissions
app.use('/api/form-submissions', formSubmissionRoutes);

// Elasticsearch speakers info
app.use('/api/speakers', publicReadCache, speakerInfoRoutes);

// Token-free, edge-cacheable public read surface for the content the conference
// frontends fetch server-side. No authMiddleware here on purpose: an Authorization
// header makes the CDN treat responses as private, so these token-free paths are
// what lets Vercel's edge absorb bot traffic before it reaches Elasticsearch.
// Same controllers/data as the authed routes above; getAll/search stay auth-only.
app.use('/api/public/scientific-sessions', publicReadCache, publicScientificSessionRoutes);
app.use('/api/public/speakers', publicReadCache, publicSpeakerInfoRoutes);

// IP access control with OTP
app.use('/api/ip-access', ipAccessRoutes);

// Elasticsearch registration prices
app.use('/api/registration-prices', publicReadCache, registrationPriceRoutes);

// Elasticsearch trying form submissions
app.use('/api/trying-form-submissions', tryingFormSubmissionRoutes);

// Elasticsearch forms log
app.use('/api/forms-log', formsLogRoutes);

// MySQL direct routes
app.use('/api/mysql', mysqlFormRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Elasticsearch Express API is running' });
});

if (require.main === module) {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on http://127.0.0.1:${PORT}`);
  });
}

module.exports = app;
