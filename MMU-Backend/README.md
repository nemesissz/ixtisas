# MM-Form Backend

Google Forms benzeri bir sistem - Backend API

## Təsvir

Bu layihə kursantlar üçün form sistemi yaradır. İstifadəçilər FinKod, ad, soyad, ata adı və ixtisas seçimlərini daxil edə bilərlər. Hərbi və mülki ixtisaslar arasında asılılıq mövcuddur.

## Texnologiyalar

- **Node.js** - Backend runtime
- **Express.js** - Web framework
- **MySQL** - Verilənlər bazası
- **Prisma** - ORM (Object-Relational Mapping)
- **JWT** - Authentication
- **bcryptjs** - Şifrə hash-ləmə

## Quraşdırma

### 1. Layihəni klonlayın və dependencies quraşdırın

```bash
npm install
```

### 2. Environment dəyişənlərini təyin edin

`.env` faylını yaradın və aşağıdakı məlumatları əlavə edin:

```env
DATABASE_URL="mysql://root:password@localhost:3306/MM-Form"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
PORT=5000
NODE_ENV=development
```

### 3. MySQL verilənlər bazasını yaradın

MySQL-də `MM-Form` adlı verilənlər bazasını yaradın:

```sql
CREATE DATABASE `MM-Form`;
```

### 4. Prisma migrations və seed məlumatları

```bash
# Prisma client generate edin
npm run db:generate

# Migration-ları işə salın
npm run db:migrate

# Seed məlumatlarını əlavə edin
npm run db:seed
```

### 5. Serveri işə salın

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## API Endpoint-ləri

### Swagger Dokumentasiyası

API-ni test etmək və öyrənmək üçün Swagger UI istifadə edin:
- **Swagger UI**: http://localhost:5000/api-docs

### Form API-ləri

- `POST /api/forms/validate` - Form məlumatlarını yoxlamaq
- `POST /api/forms/submit` - Form məlumatlarını göndərmək
- `GET /api/forms/military-specialties` - Hərbi ixtisasları əldə etmək
- `GET /api/forms/civil-specialties/:militarySpecialtyId` - Seçilən hərbi ixtisas üçün uyğun mülki ixtisasları əldə etmək

### Admin API-ləri

**Authentication:**
- `POST /api/admin/login` - Admin girişi

**Form Management:**
- `GET /api/admin/forms` - Bütün form məlumatlarını əldə etmək (pagination ilə)
- `GET /api/admin/users/:id` - Tək istifadəçi məlumatlarını əldə etmək
- `DELETE /api/admin/users/:id` - İstifadəçini silmək

**Military Specialties CRUD:**
- `GET /api/admin/military-specialties` - Bütün hərbi ixtisasları əldə etmək
- `POST /api/admin/military-specialties` - Yeni hərbi ixtisas əlavə etmək
- `PUT /api/admin/military-specialties/:id` - Hərbi ixtisası yeniləmək
- `DELETE /api/admin/military-specialties/:id` - Hərbi ixtisası silmək

**Civil Specialties CRUD:**
- `GET /api/admin/civil-specialties` - Bütün mülki ixtisasları əldə etmək
- `POST /api/admin/civil-specialties` - Yeni mülki ixtisas əlavə etmək
- `PUT /api/admin/civil-specialties/:id` - Mülki ixtisası yeniləmək
- `DELETE /api/admin/civil-specialties/:id` - Mülki ixtisası silmək

**Dependencies Management:**
- `GET /api/admin/dependencies` - Asılılıqları idarə etmək
- `POST /api/admin/dependencies` - Yeni asılılıq əlavə etmək
- `DELETE /api/admin/dependencies/:id` - Asılılığı silmək

**Statistics:**
- `GET /api/admin/statistics` - Sistem statistikalarını əldə etmək

### System API-ləri

- `GET /api/health` - Server status yoxlaması

## Verilənlər Bazası Strukturu

### Users
- FinKod (unique)
- Ad, Soyad, Ata adı
- Hərbi ixtisas ID
- Mülki ixtisas ID

### MilitarySpecialty
- İxtisas adı
- Aktivlik statusu

### CivilSpecialty
- İxtisas adı
- Aktivlik statusu

### MilitaryCivilDependency
- Hərbi ixtisas ID
- Mülki ixtisas ID
- Bu iki ixtisas arasında uyğunluq

### Admin
- İstifadəçi adı və şifrə

## Xüsusiyyətlər

1. **FinKod Validasiyası**: Hər bir FinKod yalnız bir dəfə istifadə edilə bilər
2. **İxtisas Asılılığı**: Hərbi ixtisas seçildikdən sonra yalnız uyğun mülki ixtisaslar göstərilir
3. **Admin Panel**: İxtisasları və asılılıqları idarə etmək üçün admin paneli
4. **JWT Authentication**: Admin girişi üçün token-based authentication
5. **Validation**: Bütün input məlumatları yoxlanılır

## Default Admin Məlumatları

- **İstifadəçi adı**: admin
- **Şifrə**: admin123

**⚠️ Qeyd**: Production mühitində admin şifrəsini dəyişdirin!

## Scripts

- `npm start` - Serveri production mode-da işə salır
- `npm run dev` - Serveri development mode-da işə salır (nodemon ilə)
- `npm run db:migrate` - Prisma migration-larını işə salır
- `npm run db:generate` - Prisma client generate edir
- `npm run db:push` - Schema dəyişikliklərini verilənlər bazasına push edir
- `npm run db:seed` - Seed məlumatlarını əlavə edir

## Frontend

Bu backend React frontend ilə işləmək üçün hazırlanıb. Frontend layihəsi ayrıca repository-də yerləşir.
