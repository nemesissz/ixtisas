const pool = require('../db');

// Human-friendly permission labels
const permissionLabels = {
    // Users
    'users.view': 'İstifadəçiləri görüntüləmək',
    'users.create': 'Yeni istifadəçi yaratmaq',
    'users.edit': 'İstifadəçi məlumatlarını redaktə etmək',
    'users.delete': 'İstifadəçi silmək',
    'users.export': 'İstifadəçi məlumatlarını ixrac etmək',
    
    // Forms
    'forms.view': 'Formları görüntüləmək',
    'forms.create': 'Yeni form yaratmaq',
    'forms.edit': 'Form məlumatlarını redaktə etmək',
    'forms.delete': 'Form silmək',
    'forms.export': 'Form məlumatlarını ixrac etmək',
    
    // Specialties
    'specialties.view': 'İxtisasları görüntüləmək',
    'specialties.create': 'Yeni ixtisas əlavə etmək',
    'specialties.edit': 'İxtisas məlumatlarını redaktə etmək',
    'specialties.delete': 'İxtisas silmək',
    
    // Troop Types
    'troop_types.view': 'Qoşun növlərini görüntüləmək',
    'troop_types.create': 'Yeni qoşun növü əlavə etmək',
    'troop_types.edit': 'Qoşun növü məlumatlarını redaktə etmək',
    'troop_types.delete': 'Qoşun növü silmək',
    
    // Dependencies
    'dependencies.view': 'Asılılıqları görüntüləmək',
    'dependencies.create': 'Yeni asılılıq əlavə etmək',
    'dependencies.edit': 'Asılılıq məlumatlarını redaktə etmək',
    'dependencies.delete': 'Asılılıq silmək',
    
    // Unified Specialties
    'unified_specialties.view': 'Birləşdirilmiş ixtisasları görüntüləmək',
    'unified_specialties.create': 'Yeni birləşdirilmiş ixtisas yaratmaq',
    'unified_specialties.edit': 'Birləşdirilmiş ixtisas redaktə etmək',
    'unified_specialties.delete': 'Birləşdirilmiş ixtisas silmək',
    
    // Allocation
    'allocation.view': 'Bölgü nəticələrini görüntüləmək',
    'allocation.run': 'Bölgü prosesini işə salmaq',
    'allocation.export': 'Bölgü nəticələrini ixrac etmək',
    
    // Admins
    'admins.view': 'Admin hesablarını görüntüləmək',
    'admins.create': 'Yeni admin hesabı yaratmaq',
    'admins.edit': 'Admin məlumatlarını redaktə etmək',
    'admins.delete': 'Admin hesabını silmək',
    'admins.manage_permissions': 'Admin icazələrini idarə etmək'
};

// Role və permission məlumatlarını cache etmək üçün
const rolePermissionsCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 dəqiqə

async function loadRolePermissions(role) {
    if (rolePermissionsCache.has(role)) {
        const cached = rolePermissionsCache.get(role);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.permissions;
        }
    }

    const [rows] = await pool.execute(
        'SELECT permission_name FROM role_permissions WHERE role = ?',
        [role]
    );
    
    const permissions = new Set(rows.map(row => row.permission_name));
    
    rolePermissionsCache.set(role, {
        permissions,
        timestamp: Date.now()
    });
    
    return permissions;
}

// Permission yoxlama middleware-i
function requirePermission(permission) {
    return async (req, res, next) => {
        try {
            // İlk öncə token yoxlanılmalıdır (authenticateToken middleware-i)
            if (!req.user || !req.user.role) {
                return res.status(401).json({
                    success: false,
                    message: 'İcazə yoxdur: Admin məlumatları tapılmadı'
                });
            }

            const userRole = req.user.role;
            const rolePermissions = await loadRolePermissions(userRole);

            if (!rolePermissions.has(permission)) {
                const friendlyPermission = permissionLabels[permission] || permission;
                return res.status(403).json({
                    success: false,
                    message: `İcazə yoxdur: ${friendlyPermission} üçün səlahiyyət tələb olunur`,
                    requiredPermission: permission,
                    userRole: userRole
                });
            }

            next();
        } catch (error) {
            console.error('Permission check error:', error);
            return res.status(500).json({
                success: false,
                message: 'İcazə yoxlanılarkən xəta baş verdi'
            });
        }
    };
}

// Çoxlu permission yoxlama (AND logic)
function requireAllPermissions(...permissions) {
    return async (req, res, next) => {
        try {
            if (!req.user || !req.user.role) {
                return res.status(401).json({
                    success: false,
                    message: 'İcazə yoxdur: Admin məlumatları tapılmadı'
                });
            }

            const userRole = req.user.role;
            const rolePermissions = await loadRolePermissions(userRole);

            const missingPermissions = permissions.filter(permission => 
                !rolePermissions.has(permission)
            );

            if (missingPermissions.length > 0) {
                const friendlyPermissions = missingPermissions.map(p => permissionLabels[p] || p);
                return res.status(403).json({
                    success: false,
                    message: `İcazə yoxdur: ${friendlyPermissions.join(', ')} üçün səlahiyyət tələb olunur`,
                    missingPermissions,
                    userRole: userRole
                });
            }

            next();
        } catch (error) {
            console.error('Permissions check error:', error);
            return res.status(500).json({
                success: false,
                message: 'İcazələr yoxlanılarkən xəta baş verdi'
            });
        }
    };
}

// Hər hansı bir permission yoxlama (OR logic)
function requireAnyPermission(...permissions) {
    return async (req, res, next) => {
        try {
            if (!req.user || !req.user.role) {
                return res.status(401).json({
                    success: false,
                    message: 'İcazə yoxdur: Admin məlumatları tapılmadı'
                });
            }

            const userRole = req.user.role;
            const rolePermissions = await loadRolePermissions(userRole);

            const hasAnyPermission = permissions.some(permission => 
                rolePermissions.has(permission)
            );

            if (!hasAnyPermission) {
                const friendlyPermissions = permissions.map(p => permissionLabels[p] || p);
                return res.status(403).json({
                    success: false,
                    message: `İcazə yoxdur: ${friendlyPermissions.join(' və ya ')} səlahiyyətlərindən biri tələb olunur`,
                    requiredPermissions: permissions,
                    userRole: userRole
                });
            }

            next();
        } catch (error) {
            console.error('Permissions check error:', error);
            return res.status(500).json({
                success: false,
                message: 'İcazələr yoxlanılarkən xəta baş verdi'
            });
        }
    };
}

// Permission-ları list etmək üçün helper function
async function getUserPermissions(role) {
    try {
        return await loadRolePermissions(role);
    } catch (error) {
        console.error('Get user permissions error:', error);
        return new Set();
    }
}

// Cache-i təmizləmək üçün
function clearPermissionsCache() {
    rolePermissionsCache.clear();
}

module.exports = {
    requirePermission,
    requireAllPermissions,
    requireAnyPermission,
    getUserPermissions,
    clearPermissionsCache
};