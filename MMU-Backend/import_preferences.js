const mysql = require('mysql2/promise');
const fs = require('fs');

(async () => {
    const pool = mysql.createPool({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'mm-form',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });

    try {
        console.log('=== User Preferences Import Başladı ===');
        
        // SQL faylını oxu
        const sqlContent = fs.readFileSync('c:\\Users\\Terlan Aliyev\\Desktop\\user_preferences.sql', 'utf8');
        
        // SQL content-ni böl və icra et
        const statements = sqlContent
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0 && !stmt.startsWith('--') && !stmt.startsWith('/*'));
            
        console.log(`${statements.length} SQL sorğusu tapıldı.`);
        
        let successCount = 0;
        let errorCount = 0;
        
        for (const statement of statements) {
            try {
                if (statement.toLowerCase().includes('insert into')) {
                    await pool.query(statement);
                    successCount++;
                    if (successCount % 100 === 0) {
                        console.log(`${successCount} seçim import edildi...`);
                    }
                }
            } catch (error) {
                if (!error.message.includes('Duplicate entry')) {
                    console.error('SQL Xətası:', error.message);
                    errorCount++;
                }
            }
        }
        
        console.log(`\n✅ Import tamamlandı:`);
        console.log(`   Uğurlu: ${successCount} seçim`);
        console.log(`   Xəta: ${errorCount}`);
        
        // İndi istifadəçilərin hasSubmittedPreferences flag-ını yenilə
        console.log('\n=== hasSubmittedPreferences flag-ını yeniləyirik ===');
        const [updateResult] = await pool.query(`
            UPDATE users u 
            SET hasSubmittedPreferences = 1 
            WHERE EXISTS (
                SELECT 1 FROM user_preferences up WHERE up.userId = u.id
            )
        `);
        
        console.log(`${updateResult.affectedRows} istifadəçinin flag-ı yeniləndi.`);
        
        // Nəticəni yoxla
        const [checkResult] = await pool.query(`
            SELECT 
                COUNT(*) as totalUsers,
                SUM(hasSubmittedPreferences) as submittedUsers,
                (SELECT COUNT(*) FROM user_preferences) as totalPreferences
            FROM users
        `);
        
        const stats = checkResult[0];
        console.log(`\n=== Son vəziyyət ===`);
        console.log(`Ümumi istifadəçi: ${stats.totalUsers}`);
        console.log(`Seçim etmiş: ${stats.submittedUsers}`);
        console.log(`Ümumi seçim sayı: ${stats.totalPreferences}`);

    } catch (error) {
        console.error('Xəta:', error);
    } finally {
        await pool.end();
    }
})();