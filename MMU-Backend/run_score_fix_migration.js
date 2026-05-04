const mysql = require('mysql2/promise');

(async () => {
    try {
        const pool = mysql.createPool({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'mm-form',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });
        
        console.log('=== Score sütununun tipini düzəldirik ===');
        console.log('Əvvəlki tip: DECIMAL(10,0)');
        console.log('Yeni tip: DECIMAL(5,2)');
        
        await pool.query('ALTER TABLE users MODIFY COLUMN score DECIMAL(5,2) NULL');
        console.log('✅ Score sütununun tipi uğurla dəyişdirildi!');
        
        // Strukturu yenidən yoxlayaq
        const [structure] = await pool.query('DESCRIBE users');
        const scoreColumn = structure.find(r => r.Field === 'score');
        console.log(`Yeni score sütunu tipi: ${scoreColumn.Type}`);
        
        // Test edək - 186.9 dəyərini yenidən yazaq
        console.log('\n=== Test: 186.9 dəyərini yenidən yazırıq ===');
        await pool.query('UPDATE users SET score = ? WHERE finCode = ?', [186.9, '7WCBKHP']);
        
        const [testRows] = await pool.query('SELECT finCode, firstName, lastName, score FROM users WHERE finCode = ?', ['7WCBKHP']);
        if (testRows[0]) {
            console.log(`Test nəticəsi: ${testRows[0].firstName} ${testRows[0].lastName}: ${testRows[0].score}`);
        }
        
        await pool.end();
        console.log('\n🎉 Migration tamamlandı! İndi 186.9 düzgün saxlanacaq.');
    } catch (error) {
        console.error('Migration xətası:', error.message);
    }
})();