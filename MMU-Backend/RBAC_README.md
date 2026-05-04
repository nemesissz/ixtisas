# Role-Based Access Control (RBAC) Sistemi

MMU-Backend layihəsinə role-based access control sistemi əlavə edildi. Bu sistem adminlərə müxtəlif səlahiyyətlər verir.

## Admin Rolları

### 1. Super Admin
- **Tam səlahiyyətlər**: Bütün funksionallıqlara çıxış
- **Admin idarəetməsi**: Digər adminləri yarada, yeniləyə və silə bilər
- **Rol idarəetməsi**: Role permission-larını dəyişə bilər
- **Tam CRUD**: Bütün məlumatları yarada, oxuya, yeniləyə və silə bilər

### 2. Viewer
- **Məhdud çıxış**: Yalnız oxuma icazəsi
- **İstifadəçi məlumatları**: İstifadəçi siyahısını və detallarını görə bilər
- **Gözətim**: Yalnız gözətim icazəsi, heç bir dəyişiklik edə bilməz
- **Statistikalar**: Statistikaları görə bilər

## Permission-lar

### İstifadəçi permissions:
- `users.view` - İstifadəçi siyahısını görə bilər
- `users.view_details` - İstifadəçi detallarını görə bilər (gözün üzərinə klik)
- `users.create` - Yeni istifadəçi yarada bilər
- `users.update` - İstifadəçi məlumatlarını yeniləyə bilər
- `users.delete` - İstifadəçi silə bilər
- `users.export` - İstifadəçi məlumatlarını export edə bilər
- `users.import` - İstifadəçi məlumatlarını import edə bilər

### Admin permissions:
- `admins.view` - Adminləri görə bilər
- `admins.create` - Yeni admin yarada bilər
- `admins.update` - Admin məlumatlarını yeniləyə bilər
- `admins.delete` - Admin silə bilər

### İxtisas permissions:
- `specialties.view` - İxtisasları görə bilər
- `specialties.create` - Yeni ixtisas yarada bilər
- `specialties.update` - İxtisas məlumatlarını yeniləyə bilər
- `specialties.delete` - İxtisas silə bilər

### Yerləşdirmə permissions:
- `allocation.run` - Yerləşdirmə işə sala bilər
- `allocation.view` - Yerləşdirmə nəticələrini görə bilər

### Statistika permissions:
- `statistics.view` - Statistikaları görə bilər

## Test hesabları

### Super Admin:
- **Username**: `admin`
- **Password**: `admin123`
- **Role**: `super_admin`

### Viewer Admin:
- **Username**: `viewer`
- **Password**: `viewer123`
- **Role**: `viewer`

## Yeni API Endpoint-ləri

### Admin Management:
- `GET /api/admin/admins` - Admin siyahısı (yalnız super_admin)
- `PUT /api/admin/admins/:id` - Admin yeniləmə (yalnız super_admin)
- `DELETE /api/admin/admins/:id` - Admin silmə (yalnız super_admin)

### Permissions Management:
- `GET /api/admin/permissions` - Bütün permissions və role permissions
- `PUT /api/admin/role-permissions/:role` - Role permissions yeniləmə

### Token validation:
- `GET /api/admin/validate-token` - Token validation (indi role və permissions qaytarır)

## Frontend üçün istifadə

### Login response format:
```json
{
  "success": true,
  "data": {
    "token": "jwt_token_here",
    "admin": {
      "id": 1,
      "username": "admin",
      "role": "super_admin",
      "permissions": [
        "users.view",
        "users.create",
        "users.update",
        "users.delete",
        // ... bütün permissions
      ]
    }
  }
}
```

### Permission yoxlaması:
Frontend-də admin-in permission-larına baxaraq UI element-lərini göstərə və ya gizlədə bilərsiniz:

```javascript
// Example:
const userPermissions = admin.permissions;

// Button-ları göstərmək
const canDeleteUsers = userPermissions.includes('users.delete');
const canCreateAdmins = userPermissions.includes('admins.create');

if (canDeleteUsers) {
  // Delete button-nu göstər
}

if (admin.role === 'viewer') {
  // Yalnız viewer funksionallığını göstər
}
```

### API Error handling:
Permission olmadıqda API 403 status code qaytarır:

```json
{
  "success": false,
  "message": "İcazə yoxdur: users.delete icazəsi tələb olunur",
  "requiredPermission": "users.delete",
  "userRole": "viewer"
}
```

## Middleware istifadəsi

Backend-də endpoint-lərə permission əlavə etmək üçün:

```javascript
const { requirePermission } = require('../middleware/permissions');

// Tək permission
router.get('/users', authenticateToken, requirePermission('users.view'), async (req, res) => {
  // code here
});

// Çoxlu permission (AND logic)
router.put('/users/:id', authenticateToken, requireAllPermissions('users.view', 'users.update'), async (req, res) => {
  // code here
});

// Hər hansı permission (OR logic)
router.get('/dashboard', authenticateToken, requireAnyPermission('users.view', 'statistics.view'), async (req, res) => {
  // code here
});
```

## Migration
Role və permission sisteminin qurulması üçün migration script işə salınıb:
- `migrations/add_roles_to_admins.sql`
- `migrations/run_migration.js`

## Xüsusiyyətlər:
- ✅ Permission-based access control
- ✅ Role-based permissions
- ✅ JWT token-də role məlumatı
- ✅ Frontend üçün permission list
- ✅ Middleware protection
- ✅ Admin self-protection (admin özünü silə/yeniləyə bilməz)
- ✅ Permission caching (5 dəqiqə)
- ✅ Database-based permission storage