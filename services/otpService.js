const sgMail = require('@sendgrid/mail');
const esClient = require('../config/elasticsearch');
const sendgridConfig = require('../config/sendgrid');

const INDEX_OTP = 'cdbms_otp_sessions';
const OTP_TTL_MINUTES = 10;

sgMail.setApiKey(sendgridConfig.apiKey);

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function ensureOtpIndex() {
  const exists = await esClient.indices.exists({ index: INDEX_OTP });
  if (!exists) {
    await esClient.indices.create({
      index: INDEX_OTP,
      mappings: {
        properties: {
          email:      { type: 'keyword' },
          name:       { type: 'text' },
          phone:      { type: 'keyword' },
          otp:        { type: 'keyword' },
          verified:   { type: 'boolean' },
          created_at: { type: 'date' },
          expires_at: { type: 'date' }
        }
      }
    });
  }
}

async function createOtpSession(name, email, phone) {
  await ensureOtpIndex();

  // Invalidate any previous sessions for this email
  await esClient.deleteByQuery({
    index: INDEX_OTP,
    query: { term: { email } },
    refresh: true
  });

  const otp = generateOtp();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MINUTES * 60 * 1000);

  await esClient.index({
    index: INDEX_OTP,
    document: {
      email,
      name,
      phone: phone || null,
      otp,
      verified: false,
      created_at: now.toISOString(),
      expires_at: expiresAt.toISOString()
    },
    refresh: true
  });

  return otp;
}

async function sendOtpEmail(name, email, otp) {
  const msg = {
    to: email,
    from: { email: sendgridConfig.fromEmail, name: sendgridConfig.fromName },
    subject: 'Your OTP for IP Access Authorization',
    text: `Hello ${name},\n\nYour OTP is: ${otp}\n\nThis OTP is valid for ${OTP_TTL_MINUTES} minutes.\n\nDo not share this OTP with anyone.\n\n- Magnus Group`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
        <h2 style="color:#1d4ed8;margin-bottom:8px">IP Access Authorization</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>Your One-Time Password (OTP) for IP access authorization is:</p>
        <div style="font-size:36px;font-weight:bold;letter-spacing:8px;text-align:center;padding:16px;background:#f3f4f6;border-radius:6px;margin:16px 0">
          ${otp}
        </div>
        <p style="color:#6b7280;font-size:13px">This OTP is valid for <strong>${OTP_TTL_MINUTES} minutes</strong>. Do not share it with anyone.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0">
        <p style="color:#9ca3af;font-size:12px">Magnus Group &mdash; Secure Access</p>
      </div>
    `
  };

  await sgMail.send(msg);
}

async function verifyOtp(email, otp) {
  await ensureOtpIndex();

  const result = await esClient.search({
    index: INDEX_OTP,
    query: {
      bool: {
        must: [
          { term: { email } },
          { term: { otp } },
          { term: { verified: false } }
        ],
        filter: [
          { range: { expires_at: { gte: 'now' } } }
        ]
      }
    }
  });

  if (result.hits.total.value === 0) {
    return null;
  }

  const hit = result.hits.hits[0];

  // Mark as verified
  await esClient.update({
    index: INDEX_OTP,
    id: hit._id,
    doc: { verified: true },
    refresh: true
  });

  return {
    name:  hit._source.name,
    email: hit._source.email,
    phone: hit._source.phone
  };
}

module.exports = { createOtpSession, sendOtpEmail, verifyOtp };
