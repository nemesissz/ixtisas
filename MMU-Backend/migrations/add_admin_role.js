const mysql = require('mysql2/promise');
require('dotenv').config();

async function addAdminRole() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'mm-form'
        });

        console.log('🔄 Admin role əlavə edilir...');

        // Admins cədvəlindəki role enum-unu genişləndir
        await connection.execute(`
            ALTER TABLE admins 
            MODIFY COLUMN role ENUM('super_admin', 'viewer', 'admin') DEFAULT 'viewer'
        `);
        console.log('✅ Admins cədvəlində role enum-u yeniləndi');

        // Role_permissions cədvəlindəki role enum-unu da genişləndir
        await connection.execute(`
            ALTER TABLE role_permissions 
            MODIFY COLUMN role ENUM('super_admin', 'viewer', 'admin') NOT NULL
        `);
        console.log('✅ Role_permissions cədvəlində role enum-u yeniləndi');

        // Admin rolu üçün default icazələr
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

        console.log('🔄 Admin rolu üçün icazələr əlavə edilir...');

        for (const permission of adminPermissions) {
            try {
                await connection.execute(
                    'INSERT IGNORE INTO role_permissions (role, permission_name) VALUES (?, ?)',
                    ['admin', permission]
                );
            } catch (err) {
                console.log(`⚠️  İcazə ${permission} əlavə edilə bilmədi:`, err.message);
            }
        }

        console.log('✅ Admin rolu üçün icazələr əlavə edildi');
        console.log('🎉 Migration uğurla tamamlandı!');

    } catch (error) {
        console.error('❌ Migration xətası:', error);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

addAdminRole();