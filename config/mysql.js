module.exports = {
  host: process.env.DB_HOST || 'local',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'central_dbms',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};
