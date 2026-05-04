const mysql = require('mysql2/promise');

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
        console.log('=== TEST: Yerləşdirmə simulyasiyası ===');
        
        // 1) Bir nümunə istifadəçi seçək
        const [sampleUsers] = await pool.query(`
            SELECT u.id, u.finCode, u.firstName, u.lastName, u.hasSubmittedPreferences,
                   u.assignedTroopTypeId, u.assignedCivilSpecialtyId, u.assignedMilitarySpecialtyId
            FROM users u 
            WHERE u.hasSubmittedPreferences = 1 
            AND u.score IS NOT NULL
            LIMIT 5
        `);
        
        console.log('Test istifadəçiləri:');
        sampleUsers.forEach(user => {
            console.log(`- ${user.finCode} (${user.firstName} ${user.lastName})`);
            console.log(`  Troop: ${user.assignedTroopTypeId}, Civil: ${user.assignedCivilSpecialtyId}, Military: ${user.assignedMilitarySpecialtyId}`);
        });

        if (sampleUsers.length === 0) {
            console.log('Heç bir uyğun istifadəçi tapılmadı!');
            return;
        }

        // 2) Bu istifadəçilərdən birinin seçimlərini görək
        const testUserId = sampleUsers[0].id;
        const [userPrefs] = await pool.query(`
            SELECT up.*, 
                   tt.name as troopTypeName,
                   cs.name as civilSpecialtyName, 
                   ms.name as militarySpecialtyName
            FROM user_preferences up
            JOIN troop_types tt ON tt.id = up.troopTypeId
            JOIN civil_specialties cs ON cs.id = up.civilSpecialtyId
            JOIN military_specialties ms ON ms.id = up.militarySpecialtyId
            WHERE up.userId = ?
            ORDER BY up.preferenceRank ASC
        `, [testUserId]);

        console.log(`\n${sampleUsers[0].finCode} istifadəçisinin seçimləri:`);
        userPrefs.forEach(pref => {
            console.log(`${pref.preferenceRank}. ${pref.troopTypeName} → ${pref.civilSpecialtyName} → ${pref.militarySpecialtyName}`);
        });

        // 3) Military mərhələsi üçün test SQL sorğusu
        if (userPrefs.length > 0) {
            const firstPref = userPrefs[0];
            console.log(`\nTest SQL sorğusu (military mərhələsi):`);
            
            const testRunId = 'test-run-123';
            const testSql = `INSERT INTO allocation_results (runId, userId, score, status, placedRank, placedTroopTypeId, placedCivilSpecialtyId, placedMilitarySpecialtyId, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), placedRank = VALUES(placedRank), placedMilitarySpecialtyId = VALUES(placedMilitarySpecialtyId), reason = VALUES(reason)`;
            
            const testParams = [testRunId, testUserId, sampleUsers[0].score || 85.5, 'PLACED', firstPref.preferenceRank, firstPref.troopTypeId, firstPref.civilSpecialtyId, firstPref.militarySpecialtyId, null];
            
            console.log('SQL:', testSql);
            console.log('Parametrlər:', testParams);
            
            try {
                await pool.query(testSql, testParams);
                console.log('✅ SQL sorğusu uğurla icra olundu!');
                
                // Test qeydini sil
                await pool.query('DELETE FROM allocation_results WHERE runId = ?', [testRunId]);
                console.log('✅ Test qeydi silindi.');
                
            } catch (sqlError) {
                console.error('❌ SQL Xətası:', sqlError.message);
                console.error('SQL Code:', sqlError.code);
                console.error('SQL Errno:', sqlError.errno);
            }
        }

    } catch (error) {
        console.error('Xəta:', error);
    } finally {
        await pool.end();
    }
})();