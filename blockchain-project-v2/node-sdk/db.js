const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'fabric_registry',
    password: 'chickensupplychain2025',
    port: 5432,
});

module.exports = pool;