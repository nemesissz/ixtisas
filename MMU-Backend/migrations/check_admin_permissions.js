const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkAdminPermissions() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'mm-form'
        });

        console.log('🔍 Admin rolu üçün icazələr yoxlanılır...');

        // Admin rolu üçün mövcud icazələri yoxla
        const [adminPerms] = await connection.execute(`
            SELECT permission_name 
            FROM role_permissions 
            WHERE role = 'admin'
            ORDER BY permission_name
        `);

        if (adminPerms.length === 0) {
            console.log('⚠️  Admin rolu üçün heç bir icazə tapılmadı!');
            
            // Admin rolu üçün əsas icazələri əlavə et
            const adminPermissions = [
                'users.view',
                'users.view_details', 
                'users.create',
                'users.update',
                'users.export',
                'users.import',
                'specialties.view',
                'specialties.create',
                'specialties.update',
                'allocation.view',
                'allocation.run',
                'statistics.view'
            ];

            console.log('📝 Admin rolu üçün icazələr əlavə edilir...');

            for (const permission of adminPermissions) {
                try {
                    await connection.execute(
                        'INSERT IGNORE INTO role_permissions (role, permission_name) VALUES (?, ?)',
                        ['admin', permission]
                    );
                    console.log(`  ✅ ${permission} əlavə edildi`);
                } catch (err) {
                    console.log(`  ❌ ${permission} əlavə edilə bilmədi:`, err.message);
                }
            }
            
            console.log('✅ Admin icazələri əlavə edildi');
        } else {
            console.log(`✅ Admin rolu üçün ${adminPerms.length} icazə tapıldı:`);
            adminPerms.forEach(perm => {
                console.log(`  - ${perm.permission_name}`);
            });
        }

        // Bütün rollar üçün icazə sayını göstər
        const [allRolePerms] = await connection.execute(`
            SELECT role, COUNT(*) as count 
            FROM role_permissions 
            GROUP BY role
            ORDER BY role
        `);

        console.log('\n📊 Rol əsaslı icazə sayları:');
        allRolePerms.forEach(row => {
            console.log(`  ${row.role}: ${row.count} icazə`);
        });

    } catch (error) {
        console.error('❌ Xəta:', error);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

checkAdminPermissions();