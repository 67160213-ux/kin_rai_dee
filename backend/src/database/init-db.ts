import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDB() {
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'kin_rai_dee_bangsaen';

  console.log(`Connecting to MySQL server at ${host}:${port}...`);
  try {
    const connection = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
    console.log('Connected! Creating database & executing schema.sql...');

    const schemaPath = path.join(__dirname, '../../database/schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await connection.query(schemaSql);
      console.log('Schema executed successfully.');
    }

    const seedPath = path.join(__dirname, '../../database/seed.sql');
    if (fs.existsSync(seedPath)) {
      const seedSql = fs.readFileSync(seedPath, 'utf8');
      await connection.query(seedSql);
      console.log('Seed data inserted successfully.');
    }

    await connection.end();
    console.log('Database initialization completed.');
  } catch (err: any) {
    console.error('Database initialization encountered error:', err.message);
    console.log('Note: If MySQL is not running locally, the application will automatically run in fallback embedded mode with full functionality!');
  }
}

initDB();

