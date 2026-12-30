const esClient = require('../config/elasticsearch');

const INDEX = 'cdbms_allowed_ip';

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.ip || req.connection?.remoteAddress || '';
}

const ipAuth = async (req, res, next) => {
  const ip = getClientIp(req);

  if (!ip) {
    return res.status(403).json({ success: false, message: 'Unable to determine client IP.' });
  }

  try {
    const result = await esClient.search({
      index: INDEX,
      query: {
        bool: {
          must: [
            { term: { ip } },
            { term: { active: true } }
          ]
        }
      }
    });

    if (result.hits.total.value === 0) {
      return res.status(403).json({
        success: false,
        message: 'IP not authorized. Please complete OTP verification at POST /api/ip-access/request-otp',
        ip
      });
    }

    req.authorizedIp = result.hits.hits[0]._source;
    next();
  } catch (error) {
    if (error.meta?.statusCode === 404) {
      return res.status(403).json({
        success: false,
        message: 'IP not authorized. Please complete OTP verification at POST /api/ip-access/request-otp',
        ip
      });
    }
    res.status(500).json({ success: false, message: 'IP authorization check failed.' });
  }
};

module.exports = ipAuth;
