const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// Database config (update with your credentials)
const dbConfig = {
    host: 'localhost',
    user: 'root', 
    password: '', // Empty password as per .env
    database: 'mm-form' // Using DB_NAME from .env
};

async function runMigration() {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Database connection established');

        // Read migration file
        const migrationPath = path.join(__dirname, 'add_language_scores.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        // Split by semicolon and execute each statement
        const statements = migrationSQL.split(';').filter(stmt => stmt.trim().length > 0);
        
        for (const statement of statements) {
            if (statement.trim().startsWith('--')) continue; // Skip comments
            console.log('Executing:', statement.trim());
            await connection.execute(statement.trim());
        }

        console.log('Migration completed successfully!');
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

runMigration();