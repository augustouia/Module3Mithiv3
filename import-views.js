const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function importViews() {
  const connection = await mysql.createConnection({
    host: 'gateway01.ap-southeast-1.prod.aws.tidbcloud.com',
    port: 4000,
    user: '323ib8gqNPJCmo6.root',
    password: '3uhraqrsazLC4izh',
    database: 'mithi_v2',
    ssl: { rejectUnauthorized: true },
    multipleStatements: true,
    charset: 'utf8mb4'
  });

  console.log('Connected to TiDB Cloud');

  const sqlPath = path.join(__dirname, 'create-wms-views.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`Found ${statements.length} statements to execute`);

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i] + ';';
    try {
      await connection.execute(stmt);
      console.log(`Executed ${i + 1}/${statements.length}`);
    } catch (err) {
      if (err.code === 'ER_TABLE_EXISTS_ERROR' && stmt.includes('CREATE TABLE')) {
        console.log(`Table already exists (OK): ${stmt.substring(0, 60)}...`);
      } else if (err.code === 'ER_VIEW_EXISTS' && stmt.includes('CREATE VIEW')) {
        console.log(`View already exists (OK): ${stmt.substring(0, 60)}...`);
      } else {
        console.error(`Error at statement ${i + 1}:`, err.message);
        console.error(`Statement: ${stmt.substring(0, 200)}...`);
      }
    }
  }

  // Verify views
  console.log('\n--- Verifying views ---');
  const views = ['staff', 'products', 'movements', 'reservations', 'alerts', 'warehouses_view', 'bins'];
  for (const view of views) {
    try {
      const [rows] = await connection.execute(`SELECT COUNT(*) as count FROM \`${view}\``);
      console.log(`${view}: ${rows[0].count} rows`);
    } catch (e) {
      console.log(`${view}: ERROR - ${e.message}`);
    }
  }

  console.log('\nDone!');
  await connection.end();
}

importViews().catch(console.error);