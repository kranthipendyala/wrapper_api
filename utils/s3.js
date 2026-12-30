const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const path = require('path');
const config = require('../config/aws_s3');

const s3Client = new S3Client({
  region: config.region,
  credentials: {
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey
  }
});

async function uploadFile(file, folder, filename, branchFolder = '') {
  const ext = path.extname(file.originalname).slice(1).toLowerCase();
  const key = `${branchFolder ? branchFolder + '/' : ''}${folder}/${filename}.${ext}`;

  await s3Client.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: file.buffer,
    ACL: 'public-read',
    ContentType: file.mimetype
  }));

  return {
    url: `https://${config.bucket}.s3.amazonaws.com/${key}`,
    key,
    extension: ext
  };
}

module.exports = { s3Client, uploadFile };
