-- Admin cədvəlinə role sütunu əlavə et
ALTER TABLE admins ADD COLUMN role ENUM('super_admin', 'viewer') DEFAULT 'viewer' AFTER password;

-- Mövcud admin-i super_admin et
UPDATE admins SET role = 'super_admin' WHERE username = 'admin';

-- Permissions cədvəli yarat
CREATE TABLE permissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Role permissions cədvəli yarat
CREATE TABLE role_permissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role ENUM('super_admin', 'viewer') NOT NULL,
    permission_name VARCHAR(100) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (permission_name) REFERENCES permissions(name) ON DELETE CASCADE,
    UNIQUE KEY unique_role_permission (role, permission_name)
);

-- Əsas permissions əlavə et
INSERT INTO permissions (name, description) VALUES 
('users.view', 'İstifadəçiləri görə bilər'),
('users.view_details', 'İstifadəçi detallarını görə bilər'),
('users.create', 'Yeni istifadəçi yarada bilər'),
('users.update', 'İstifadəçi məlumatlarını yeniləyə bilər'),
('users.delete', 'İstifadəçi silə bilər'),
('users.export', 'İstifadəçi məlumatlarını export edə bilər'),
('users.import', 'İstifadəçi məlumatlarını import edə bilər'),
('admins.view', 'Adminləri görə bilər'),
('admins.create', 'Yeni admin yarada bilər'),
('admins.update', 'Admin məlumatlarını yeniləyə bilər'),
('admins.delete', 'Admin silə bilər'),
('specialties.view', 'İxtisasları görə bilər'),
('specialties.create', 'Yeni ixtisas yarada bilər'),
('specialties.update', 'İxtisas məlumatlarını yeniləyə bilər'),
('specialties.delete', 'İxtisas silə bilər'),
('allocation.run', 'Yerləşdirmə işə sala bilər'),
('allocation.view', 'Yerləşdirmə nəticələrini görə bilər'),
('statistics.view', 'Statistikaları görə bilər');

-- Super admin-ə bütün icazələri ver
INSERT INTO role_permissions (role, permission_name) 
SELECT 'super_admin', name FROM permissions;

-- Viewer-ə məhdud icazələr ver
INSERT INTO role_permissions (role, permission_name) VALUES 
('viewer', 'users.view'),
('viewer', 'users.view_details'),
('viewer', 'specialties.view'),
('viewer', 'statistics.view'),
('viewer', 'allocation.view');