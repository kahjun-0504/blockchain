// PostgresWalletStore.js
const { Pool } = require('pg');

class PostgresWalletStore {
    constructor(config) {
        this.pool = new Pool(config);
    }

    async get(label) {
        const res = await this.pool.query('SELECT content FROM identities WHERE id = $1', [label]);
        if (res.rows.length === 0) return undefined;
        return Buffer.from(res.rows[0].content);
    }

    async put(label, data) {
        const content = data.toString();
        const identityObj = JSON.parse(content);
        const mspId = identityObj.mspId;

        await this.pool.query(
            'INSERT INTO identities (id, msp_id, content) VALUES ($1, $2, $3) ' +
            'ON CONFLICT (id) DO UPDATE SET content = $3, msp_id = $2',
            [label, mspId, content]
        );
    }

    async list() {
        const res = await this.pool.query('SELECT id FROM identities');
        return res.rows.map(row => row.id);
    }

    async remove(label) {
        await this.pool.query('DELETE FROM identities WHERE id = $1', [label]);
    }
}

module.exports = PostgresWalletStore;