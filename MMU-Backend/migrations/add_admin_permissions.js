const mysql = require('mysql2/promise');

async function addAdminPermissions() {
    let connection;
    
    try {
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '', // Boş parol
            database: 'mm-form' // .env faylından
        });

        console.log('🔗 Database-ə bağlandı');

        // Admin rolu üçün permission-lar təyin et
        // Admin rolu viewer-dən daha çox icazəyə sahib olacaq, amma super_admin qədər deyil
        const adminPermissions = [
            'users.view',
            'users.view_details',
            'users.create',
            'users.update',
            'users.delete',
            'users.export',
            'users.import',
            'specialties.view',
            'specialties.create',
            'specialties.update',
            'specialties.delete',
            'allocation.run',
            'allocation.view',
            'statistics.view'
            // Qeyd: admins.* icazələri yoxdur - yalnız super_admin-də olacaq
        ];

        console.log('🔄 Admin permission-ları əlavə edilir...');

        for (const permission of adminPermissions) {
            // Əvvəlcə yoxla ki, artıq yoxdur
            const [existing] = await connection.execute(
                'SELECT * FROM role_permissions WHERE role = ? AND permission_name = ?',
                ['admin', permission]
            );

            if (existing.length === 0) {
                await connection.execute(
                    'INSERT INTO role_permissions (role, permission_name) VALUES (?, ?)',
                    ['admin', permission]
                );
                console.log(`  ✅ ${permission} əlavə edildi`);
            } else {
                console.log(`  ⚠️  ${permission} artıq mövcuddur`);
            }
        }

        console.log('🎉 Admin permission-ları uğurla əlavə edildi!');

    } catch (error) {
        console.error('❌ Migration xətası:', error.message);
        throw error;
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

addAdminPermissions();