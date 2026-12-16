const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function importSQL() {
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

  const sqlPath = path.join(__dirname, 'mithi_v2.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  // Split by semicolon but handle multi-line statements
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('/*'));

  console.log(`Found ${statements.length} statements to execute`);

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i] + ';';
    try {
      await connection.execute(stmt);
      if (i % 50 === 0) {
        console.log(`Executed ${i + 1}/${statements.length} statements...`);
      }
    } catch (err) {
      // Ignore "table doesn't exist" for DROP statements
      if (err.code === 'ER_BAD_TABLE_ERROR' && stmt.includes('DROP TABLE')) {
        console.log(`Table doesn't exist (expected for DROP): ${stmt.substring(0, 60)}...`);
      } else if (err.code === 'ER_TABLE_EXISTS_ERROR' && stmt.includes('CREATE TABLE')) {
        console.log(`Table already exists: ${stmt.substring(0, 60)}...`);
      } else {
        console.error(`Error at statement ${i + 1}:`, err.message);
        console.error(`Statement: ${stmt.substring(0, 200)}...`);
      }
    }
  }

  console.log('Import complete!');
  await connection.end();
}

importSQL().catch(console.error);