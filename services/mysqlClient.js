const mysql = require('mysql2/promise');
const mysqlConfig = require('../config/mysql');

const pool = mysql.createPool(mysqlConfig);

const mysqlClient = {
  /**
   * Execute a raw SQL query
   */
  async query(sql, params = []) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  },

  /**
   * Insert a row into a table
   * @param {string} table - Table name
   * @param {object} data - Key-value pairs to insert
   */
  async insert(table, data) {
    const keys = Object.keys(data);
    const placeholders = keys.map(() => '?').join(', ');
    const columns = keys.map(k => `\`${k}\``).join(', ');
    const sql = `INSERT INTO \`${table}\` (${columns}) VALUES (${placeholders})`;
    const [result] = await pool.execute(sql, Object.values(data));
    return { insertId: result.insertId, affectedRows: result.affectedRows };
  },

  /**
   * Select rows from a table with optional filters
   * @param {string} table - Table name
   * @param {object} filters - WHERE conditions (key-value, ANDed)
   * @param {object} options - { limit, offset, orderBy }
   */
  async select(table, filters = {}, options = {}) {
    let sql = `SELECT * FROM \`${table}\``;
    const params = [];

    const filterKeys = Object.keys(filters);
    if (filterKeys.length > 0) {
      const conditions = filterKeys.map(k => {
        params.push(filters[k]);
        return `\`${k}\` = ?`;
      });
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    if (options.orderBy) {
      sql += ` ORDER BY \`${options.orderBy}\` DESC`;
    } else {
      sql += ' ORDER BY 1 DESC';
    }

    const limit = parseInt(options.limit, 10) || 500;
    const offset = parseInt(options.offset, 10) || 0;
    sql += ` LIMIT ${limit} OFFSET ${offset}`;

    const [rows] = await pool.query(sql, params);
    return rows;
  },

  /**
   * Get list of columns for a table
   */
  async getTableColumns(table) {
    const [rows] = await pool.execute(`SHOW COLUMNS FROM \`${table}\``);
    return rows.map(r => r.Field);
  },

  /**
   * Get full column metadata for a table
   */
  async getTableColumnDetails(table) {
    const [rows] = await pool.execute(`SHOW COLUMNS FROM \`${table}\``);
    return rows;
  },

  /**
   * Get next ID for a table (MAX(id) + 1)
   */
  async getNextId(table) {
    const [rows] = await pool.query(`SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM \`${table}\``);
    return rows[0].nextId;
  },

  /**
   * Check if a table exists
   */
  async tableExists(table) {
    const [rows] = await pool.execute(
      'SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?',
      [mysqlConfig.database, table]
    );
    return rows.length > 0;
  },

  /**
   * Test connection
   */
  async testConnection() {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    return true;
  },

  pool
};

module.exports = mysqlClient;
