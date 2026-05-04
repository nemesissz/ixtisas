const mysql = require('mysql2/promise');
require('dotenv').config();

async function runMigration() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        console.log('🔄 Migration başladılır...');

        // Admin cədvəlinə role sütunu əlavə et
        await connection.execute(`ALTER TABLE admins ADD COLUMN role ENUM('super_admin', 'viewer') DEFAULT 'viewer' AFTER password`);
        console.log('✅ Admin cədvəlinə role sütunu əlavə edildi');

        // Mövcud admin-i super_admin et
        await connection.execute(`UPDATE admins SET role = 'super_admin' WHERE username = 'admin'`);
        console.log('✅ Admin istifadəçisi super_admin roluna yeniləndi');

        // Permissions cədvəli yarat
        await connection.execute(`
            CREATE TABLE permissions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) UNIQUE NOT NULL,
                description TEXT,
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Permissions cədvəli yaradıldı');

        // Role permissions cədvəli yarat
        await connection.execute(`
            CREATE TABLE role_permissions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                role ENUM('super_admin', 'viewer') NOT NULL,
                permission_name VARCHAR(100) NOT NULL,
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (permission_name) REFERENCES permissions(name) ON DELETE CASCADE,
                UNIQUE KEY unique_role_permission (role, permission_name)
            )
        `);
        console.log('✅ Role permissions cədvəli yaradıldı');

        // Əsas permissions əlavə et
        const permissions = [
            ['users.view', 'İstifadəçiləri görə bilər'],
            ['users.view_details', 'İstifadəçi detallarını görə bilər'],
            ['users.create', 'Yeni istifadəçi yarada bilər'],
            ['users.update', 'İstifadəçi məlumatlarını yeniləyə bilər'],
            ['users.delete', 'İstifadəçi silə bilər'],
            ['users.export', 'İstifadəçi məlumatlarını export edə bilər'],
            ['users.import', 'İstifadəçi məlumatlarını import edə bilər'],
            ['admins.view', 'Adminləri görə bilər'],
            ['admins.create', 'Yeni admin yarada bilər'],
            ['admins.update', 'Admin məlumatlarını yeniləyə bilər'],
            ['admins.delete', 'Admin silə bilər'],
            ['specialties.view', 'İxtisasları görə bilər'],
            ['specialties.create', 'Yeni ixtisas yarada bilər'],
            ['specialties.update', 'İxtisas məlumatlarını yeniləyə bilər'],
            ['specialties.delete', 'İxtisas silə bilər'],
            ['allocation.run', 'Yerləşdirmə işə sala bilər'],
            ['allocation.view', 'Yerləşdirmə nəticələrini görə bilər'],
            ['statistics.view', 'Statistikaları görə bilər']
        ];

        for (const [name, description] of permissions) {
            await connection.execute(
                'INSERT INTO permissions (name, description) VALUES (?, ?)',
                [name, description]
            );
        }
        console.log('✅ Permissions əlavə edildi');

        // Super admin-ə bütün icazələri ver
        const [permissionRows] = await connection.execute('SELECT name FROM permissions');
        for (const permission of permissionRows) {
            await connection.execute(
                'INSERT INTO role_permissions (role, permission_name) VALUES (?, ?)',
                ['super_admin', permission.name]
            );
        }
        console.log('✅ Super admin icazələri verildi');

        // Viewer-ə məhdud icazələr ver
        const viewerPermissions = [
            'users.view',
            'users.view_details',
            'specialties.view',
            'statistics.view',
            'allocation.view'
        ];

        for (const permission of viewerPermissions) {
            await connection.execute(
                'INSERT INTO role_permissions (role, permission_name) VALUES (?, ?)',
                ['viewer', permission]
            );
        }
        console.log('✅ Viewer icazələri verildi');

        console.log('🎉 Migration uğurla tamamlandı!');

    } catch (error) {
        console.error('❌ Migration xətası:', error.message);
        
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('⚠️  Role sütunu artıq mövcuddur, migration atlanır');
        } else if (error.code === 'ER_TABLE_EXISTS_ERROR') {
            console.log('⚠️  Cədvəl artıq mövcuddur, migration atlanır');
        } else {
            throw error;
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

runMigration();