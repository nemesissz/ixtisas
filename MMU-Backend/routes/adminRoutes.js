const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const xlsx = require('xlsx');
const pool = require('../db'); 
const { requirePermission, requireAllPermissions, getUserPermissions } = require('../middleware/permissions');
const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const { v4: uuidv4 } = require('uuid'); // DÜZƏLİŞ: Bu sətir əlavə edildi

// --- Köməkçi: Float bal dəyərlərini sabitləmək üçün (məs: 78.77932798739 -> 78.78) ---
function normalizeScore(raw, decimals = 2) { // Dəqiqlik 2 rəqəmə çevrildi (məs: 78.78)
    if (raw === null || raw === undefined || raw === '') return null;
    let num = typeof raw === 'number' ? raw : parseFloat(raw);
    if (isNaN(num)) return null;
    // IEEE floating point səyirmələrini aradan qaldırmaq üçün toFixed + parseFloat
    return parseFloat(num.toFixed(decimals));
}


const manageRatingOnCreate = async (connection, tableName) => {
    const [countRows] = await connection.execute(`SELECT COUNT(*) as count FROM ${tableName}`);
    return (countRows[0].count || 0) + 1;
};
const manageRatingOnUpdate = async (connection, tableName, id, newRating) => {
    const [currentTargetRows] = await connection.execute(`SELECT rating FROM ${tableName} WHERE id = ?`, [id]);
    if (!currentTargetRows.length) throw new Error("Element tapılmadı");

    const oldRating = currentTargetRows[0].rating;

    if (newRating !== oldRating) {
        const [maxRatingRows] = await connection.execute(`SELECT MAX(rating) as maxRating FROM ${tableName}`);
        const maxRating = maxRatingRows[0].maxRating || 0;
        newRating = Math.max(1, Math.min(newRating, maxRating));

        if (newRating > oldRating) { // Siyahıda aşağıya sürüşdürəndə
            await connection.execute(`UPDATE ${tableName} SET rating = rating - 1 WHERE rating > ? AND rating <= ?`, [oldRating, newRating]);
        } else { // Siyahıda yuxarıya sürüşdürəndə
            await connection.execute(`UPDATE ${tableName} SET rating = rating + 1 WHERE rating >= ? AND rating < ?`, [newRating, oldRating]);
        }
    }
};
const manageRatingOnDelete = async (connection, tableName, id) => {
    const [currentTargetRows] = await connection.execute(`SELECT rating FROM ${tableName} WHERE id = ?`, [id]);
    if (currentTargetRows.length > 0) {
        const deletedRating = currentTargetRows[0].rating;
        await connection.execute(`UPDATE ${tableName} SET rating = rating - 1 WHERE rating > ?`, [deletedRating]);
    }
};

router.post('/login', [
    body('username').notEmpty().withMessage('İstifadəçi adı boş ola bilməz'),
    body('password').notEmpty().withMessage('Şifrə boş ola bilməz')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation xətaları',
                errors: errors.array()
            });
        }

        const { username, password } = req.body;

        const [adminRows] = await pool.execute('SELECT * FROM admins WHERE username = ? AND isActive = true LIMIT 1', [username]);
        const admin = adminRows[0];

        if (!admin || !await bcrypt.compare(password, admin.password)) {
            return res.status(401).json({
                success: false,
                message: 'İstifadəçi adı və ya şifrə yanlışdır'
            });
        }

        const token = jwt.sign(
            { id: admin.id, username: admin.username, role: admin.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        // İstifadəçinin icazələrini al
        const userPermissions = await getUserPermissions(admin.role);

        res.json({
            success: true,
            message: 'Uğurla daxil oldunuz',
            data: {
                token,
                admin: {
                    id: admin.id,
                    username: admin.username,
                    role: admin.role,
                    permissions: Array.from(userPermissions)
                }
            }
        });

    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({
            success: false,
            message: 'Giriş zamanı xəta baş verdi'
        });
    }
});

// Middleware: JWT token yoxlaması
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access token tələb olunur'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Admin məlumatlarını bazadan al (role daxil olmaqla)
        const [adminRows] = await pool.execute(
            'SELECT id, username, role, isActive FROM admins WHERE id = ? AND isActive = true',
            [decoded.id]
        );

        if (!adminRows.length) {
            return res.status(401).json({
                success: false,
                message: 'Admin tapılmadı və ya aktiv deyil'
            });
        }

        req.user = adminRows[0];
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(403).json({
                success: false,
                message: 'Token etibarsızdır'
            });
        } else if (error.name === 'TokenExpiredError') {
            return res.status(403).json({
                success: false,
                message: 'Token vaxtı keçib'
            });
        } else {
            console.error('Auth middleware error:', error);
            return res.status(500).json({
                success: false,
                message: 'Authentication yoxlanılarkən xəta baş verdi'
            });
        }
    }
};



router.get('/forms', authenticateToken, requirePermission('users.view'), async (req, res) => {
    try {
        // Əvvəlcə isPrinted sütununun mövcudluğunu yoxla və əlavə et
        try {
            await pool.execute('ALTER TABLE users ADD COLUMN IF NOT EXISTS isPrinted BOOLEAN DEFAULT FALSE');
        } catch (alterError) {
            console.log('isPrinted sütunu artıq mövcuddur və ya əlavə edilə bilmədi:', alterError.message);
        }
        
        const { page = 1, limit = 10, search = '' } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        const parsedLimit = parseInt(limit);

        if (isNaN(offset) || offset < 0 || isNaN(parsedLimit) || parsedLimit <= 0) {
            return res.status(400).json({ success: false, message: 'Səhifə və limit parametrləri düzgün deyil' });
        }

        const searchTerm = search.trim() ? `%${search.trim()}%` : null;
        let usersQuery, countQuery;
        const params = [];

        const baseSelect = `
      SELECT 
        u.id, u.pagonNo, u.finCode, u.firstName, u.lastName, u.fatherName,
        u.college, u.score, u.mathScore, u.englishScore, u.azerbaijaniScore, u.createdAt, u.updatedAt, u.hasSubmittedPreferences,
        u.assignedMilitarySpecialtyId, u.assignedCivilSpecialtyId, u.assignedTroopTypeId, u.isPrinted,
        ms.name AS militarySpecialtyName,
        cs.name AS civilSpecialtyName,
        tt.name AS troopTypeName
    `;

        const baseFrom = `
      FROM users u
      LEFT JOIN military_specialties ms ON ms.id = u.assignedMilitarySpecialtyId
      LEFT JOIN civil_specialties cs ON cs.id = u.assignedCivilSpecialtyId
      LEFT JOIN troop_types tt ON tt.id = u.assignedTroopTypeId
    `;

        const searchCondition = `
      WHERE (u.finCode LIKE ? OR u.firstName LIKE ? OR u.lastName LIKE ? OR u.fatherName LIKE ? OR u.pagonNo LIKE ?)
    `;
        const orderBy = `ORDER BY 
            u.hasSubmittedPreferences ASC, 
            CASE WHEN u.hasSubmittedPreferences = 1 THEN u.isPrinted ELSE 1 END ASC,
            u.createdAt DESC`;

        if (searchTerm) {
            usersQuery = `${baseSelect} ${baseFrom} ${searchCondition} ${orderBy} LIMIT ? OFFSET ?`;
            countQuery = `SELECT COUNT(*) as total ${baseFrom} ${searchCondition}`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
        } else {
            usersQuery = `${baseSelect} ${baseFrom} ${orderBy} LIMIT ? OFFSET ?`;
            countQuery = `SELECT COUNT(*) as total ${baseFrom}`;
        }

        const [usersRows] = await pool.query(usersQuery, [...params, parsedLimit, offset]);
        const [totalRows] = await pool.query(countQuery, params);

        const users = usersRows.map(user => ({
            ...user,
            militarySpecialty: user.militarySpecialtyName ? { name: user.militarySpecialtyName } : null,
            civilSpecialty: user.civilSpecialtyName ? { name: user.civilSpecialtyName } : null,
            troopType: user.troopTypeName ? { name: user.troopTypeName } : null
        }));

        const [unsubmittedRows] = await pool.query('SELECT COUNT(*) as unsubmittedCount FROM users WHERE hasSubmittedPreferences = 0');
        const unsubmittedCount = unsubmittedRows[0]?.unsubmittedCount || 0;
        const total = totalRows[0]?.total || 0;
        const totalPages = Math.ceil(total / parsedLimit);

        res.json({
            success: true,
            data: {
                users,
                pagination: {
                    page: parseInt(page),
                    limit: parsedLimit,
                    total,
                    pages: totalPages,
                    hasNext: parseInt(page) < totalPages,
                    hasPrev: parseInt(page) > 1,
                },
                unsubmittedCount,
            },
        });

    } catch (error) {
        console.error('Get forms error:', error);
        res.status(500).json({
            success: false,
            message: 'Form məlumatları yüklənərkən xəta baş verdi',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// TroopType CRUD
// Qoşun növlərini listelemek (yalnız baxış icazəsi tələb olunur)
router.get('/troop-types', authenticateToken, requirePermission('specialties.view'), async (req, res) => {
    try {
        // Yeni reytinq cədvəli ilə birləşdirib sıralayırıq
        const [rows] = await pool.query(`
      SELECT 
        tt.*, 
        ttr.rating 
      FROM troop_types tt
      LEFT JOIN troop_type_ratings ttr ON tt.id = ttr.troopTypeId
      ORDER BY COALESCE(ttr.rating, 9999) ASC, tt.name ASC
    `);
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error("Get Troop Types Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    }
});

// Qoşun növü yaratmaq (yaratma icazəsi tələb olunur)
router.post('/troop-types', authenticateToken, requirePermission('specialties.create'), [
    body('name').trim().notEmpty().withMessage('Ad boş ola bilməz'),
    body('isActive').optional().isBoolean(),
    body('quota').optional().isInt({ min: 0 })
], async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { name, isActive, quota } = req.body;
        const newRating = await manageRatingOnCreate(connection, 'troop_types');

        const [result] = await connection.query('INSERT INTO troop_types SET ?', {
            name,
            isActive: isActive === undefined ? true : !!isActive,
            quota: quota || 0,
            rating: newRating,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        const [rows] = await connection.query('SELECT * FROM troop_types WHERE id = ?', [result.insertId]);
        await connection.commit();
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) {
        await connection.rollback();
        console.error("Create Troop Type Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    } finally {
        connection.release();
    }
});


// Qoşun növünü yeniləmək (yeniləmə icazəsi tələb olunur)
router.put('/troop-types/:id', authenticateToken, requirePermission('specialties.update'), [
    body('name').trim().notEmpty().withMessage('Ad boş ola bilməz'),
    body('isActive').isBoolean(),
    body('quota').optional().isInt({ min: 0 }),
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
    }

    try {
        const { id } = req.params;
        const { name, isActive, quota } = req.body;

        const [result] = await pool.query(
            'UPDATE troop_types SET name = ?, isActive = ?, quota = ?, updatedAt = ? WHERE id = ?',
            [name, isActive, quota ?? 0, new Date(), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Element tapılmadı' });
        }

        res.json({ success: true, message: 'Uğurla yeniləndi' });
    } catch (error) {
        console.error('Update troop type error:', error);
        res.status(500).json({ success: false, message: 'Yeniləmə zamanı xəta baş verdi' });
    }
});
// Bütün istifadəçiləri silmək (kritik əməliyyat - users.delete icazəsi tələb olunur)
router.post('/users/delete-all-with-verification', authenticateToken, requirePermission('users.delete'), [
    body('password').notEmpty().withMessage('Parol tələb olunur')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
    }

    const conn = await pool.getConnection();
    try {
        const { password } = req.body;
        const adminId = req.user.id; // authenticateToken-dən gələn admin ID-si

        // 1. Adminin cari parolu ilə göndərilən parolu yoxla
        const [adminRows] = await conn.execute('SELECT password FROM admins WHERE id = ? AND isActive = true LIMIT 1', [adminId]);
        const admin = adminRows[0];

        if (!admin || !await bcrypt.compare(password, admin.password)) {
            conn.release();
            return res.status(401).json({ success: false, message: 'Yanlış parol. Əməliyyatı yerinə yetirmək üçün admin parolu tələb olunur.' });
        }

        // 2. Parol doğrudursa, silmə əməliyyatlarına başla
        await conn.beginTransaction();

        // KRİTİK DÜZƏLİŞ: Xarici Açar (Foreign Key) Yoxlamasını Müvəqqəti Ləğv Et
        // Bu, TRUNCATE əməliyyatlarının Foreign Key asılılıqlarına məhəl qoymamasını təmin edir.
        await conn.query('SET FOREIGN_KEY_CHECKS = 0'); // <<< YENİ SƏTİR

        // İstifadəçilərin seçimlərini sil (Child tables)
        await conn.query('TRUNCATE TABLE user_preferences');
        // Yerləşdirmə nəticələrini və loglarını sil
        await conn.query('TRUNCATE TABLE allocation_results');
        await conn.query('TRUNCATE TABLE allocation_decision_logs');

        // Əsas istifadəçi cədvəlini sil (Parent table - İndi işləməlidir)
        await conn.query('TRUNCATE TABLE users');

        // KRİTİK DÜZƏLİŞ: Xarici Açar Yoxlamasını Yenidən Aktiv Et
        await conn.query('SET FOREIGN_KEY_CHECKS = 1'); // <<< YENİ SƏTİR

        await conn.commit();
        res.json({ success: true, message: 'Bütün istifadəçi məlumatları uğurla silindi.' });
    } catch (error) {
        await conn.rollback();
        console.error('Delete all users with verification error:', error);
        res.status(500).json({ success: false, message: 'Bütün məlumatlar silinərkən xəta baş verdi.' });
    } finally {
        if (conn) conn.release();
    }
});
// Qoşun növünü silmək (silme icazəsi tələb olunur)
router.delete('/troop-types/:id', authenticateToken, requirePermission('specialties.delete'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { id } = req.params;

        await manageRatingOnDelete(connection, 'troop_types', id);
        await connection.query('DELETE FROM troop_types WHERE id = ?', [id]);

        await connection.commit();
        res.json({ success: true, message: 'Silindi' });
    } catch (err) {
        await connection.rollback();
        console.error("Delete Troop Type Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    } finally {
        connection.release();
    }
});

// Admin Excel import (strict headers)
// Backend routerında bu hissəni tamamilə əvəz edin
router.post('/import-users', authenticateToken, requirePermission('users.import'), upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Fayl göndərilməyib' });
        }

        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) return res.status(400).json({ success: false, message: 'Boş Excel faylı' });
        
        const sheet = workbook.Sheets[sheetName];
        
        // Ən təhlükəsiz yol - başlıqları manual yoxlamaq
        const rows = xlsx.utils.sheet_to_json(sheet, { 
            defval: null,
            header: 0 // Birinci sətri başlıq kimi istifadə et
        });

        if (rows.length === 0) return res.status(400).json({ success: false, message: 'Məlumat tapılmadı' });

        console.log('Excel başlıqları:', Object.keys(rows[0] || {}));
        console.log('İlk sətir:', rows[0]);

        // Başlıq mapping - Azərbaycanca və ingilis adları
        const headerMapping = {
            'FİN Kod': 'finCode',
            'Abituriyentin iş nömrəsi': 'pagonNo', 
            'Ad': 'firstName',
            'Soyad': 'lastName',
            'Atasının adı': 'fatherName',
            'Kollec': 'college',
            'Topladığı Bal': 'score',
            'Riyaziyyat Balı': 'mathScore',
            'İngilis Dili Balı': 'englishScore',
            'Azərbaycan Dili Balı': 'azerbaijaniScore',
            'Qoşun növü': 'troopTypeName',
            // Köhnə ingilis adları da dəstəklənir
            'finCode': 'finCode',
            'pagonNo': 'pagonNo',
            'firstName': 'firstName', 
            'lastName': 'lastName',
            'fatherName': 'fatherName',
            'college': 'college',
            'score': 'score',
            'mathScore': 'mathScore',
            'englishScore': 'englishScore',
            'azerbaijaniScore': 'azerbaijaniScore',
            'troopTypeName': 'troopTypeName'
        };

        // Başlıqları normalize et
        const normalizeKey = (key) => {
            const trimmedKey = key.trim();
            return headerMapping[trimmedKey] || trimmedKey;
        };

        // Rows-u normalize et
        const normalizedRows = rows.map(row => {
            const normalizedRow = {};
            Object.keys(row).forEach(key => {
                const normalizedKey = normalizeKey(key);
                normalizedRow[normalizedKey] = row[key];
            });
            return normalizedRow;
        });

        // Başlıqları yoxla
        const expectedHeaders = ['finCode', 'pagonNo', 'firstName', 'lastName', 'fatherName', 'college', 'score', 'mathScore', 'englishScore', 'azerbaijaniScore', 'troopTypeName'];
        const firstHeaders = Object.keys(normalizedRows[0] || {});
        
        const normalizedExpected = expectedHeaders.map(h => h.toLowerCase());
        const normalizedFirst = firstHeaders.map(h => h.toLowerCase());
        
        const sameSet = (a, b) => b.every(h => a.includes(h));
        
        if (!sameSet(normalizedFirst, normalizedExpected)) {
            const missing = normalizedExpected.filter(h => !normalizedFirst.includes(h));
            return res.status(400).json({ 
                success: false, 
                message: `Yanlış başlıqlar. Gözlənilən: ${expectedHeaders.join(', ')}. Tapılan: ${firstHeaders.join(', ')}. Əskik: ${missing.join(', ')}` 
            });
        }

        const summary = { created: 0, updated: 0, errors: [] };
        
        for (let i = 0; i < normalizedRows.length; i++) {
            const r = normalizedRows[i];
            try {
                // Boş sətirləri atla
                if (!r.finCode && !r.pagonNo && !r.firstName && !r.lastName && !r.fatherName) {
                    console.log(`Boş sətir atlandı: ${i + 1}`);
                    continue;
                }

                const fin = (r.finCode || '').toString().trim().toUpperCase();
                const pagon = (r.pagonNo || '').toString().trim();
                const firstName = (r.firstName || '').toString().trim();
                const lastName = (r.lastName || '').toString().trim();
                const fatherName = (r.fatherName || '').toString().trim();
                const college = r.college ? r.college.toString().trim() : null;
                const score = normalizeScore(r.score);
                const troopTypeName = r.troopTypeName ? r.troopTypeName.toString().trim() : null;
                const mathScore = normalizeScore(r.mathScore);
                const englishScore = normalizeScore(r.englishScore);
                const azerbaijaniScore = normalizeScore(r.azerbaijaniScore);

                console.log(`Sətir ${i + 1} işlənir:`, { fin, pagon, firstName, lastName, fatherName });
                console.log(`Sətir ${i + 1} ballar:`, { 
                    rawScore: r.score, 
                    normalizedScore: score, 
                    rawMathScore: r.mathScore, 
                    normalizedMathScore: mathScore,
                    rawEnglishScore: r.englishScore, 
                    normalizedEnglishScore: englishScore,
                    rawAzerbaijaniScore: r.azerbaijaniScore, 
                    normalizedAzerbaijaniScore: azerbaijaniScore
                });
                console.log(`>>> SQL-ə yazılacaq değerlər: score=${score}, mathScore=${mathScore}, englishScore=${englishScore}, azerbaijaniScore=${azerbaijaniScore}`);

                // Məcburi sahələri yoxla
                if (!fin) throw new Error('finCode məcburidir');
                if (!pagon) throw new Error('pagonNo məcburidir');
                if (!firstName) throw new Error('firstName məcburidir');
                if (!lastName) throw new Error('lastName məcburidir');
                if (!fatherName) throw new Error('fatherName məcburidir');

                // troopTypeId resolve
                let troopTypeId = null;
                if (troopTypeName && troopTypeName !== 'troopTypeName') {
                    const [ttRows] = await pool.query('SELECT id FROM troop_types WHERE name = ? LIMIT 1', [troopTypeName]);
                    if (ttRows[0]) {
                        troopTypeId = ttRows[0].id;
                    } else {
                        // create if not exists
                        const now = new Date();
                        const [ins] = await pool.query('INSERT INTO troop_types (name, createdAt, updatedAt) VALUES (?, ?, ?)', [troopTypeName, now, now]);
                        troopTypeId = ins.insertId;
                    }
                }

                // İstifadəçi var/yox yoxla
                const [userRows] = await pool.query('SELECT id FROM users WHERE finCode = ? LIMIT 1', [fin]);
                const now = new Date();
                
                if (userRows[0]) {
                    // update
                    await pool.query(
                        `UPDATE users SET pagonNo = ?, firstName = ?, lastName = ?, fatherName = ?, college = ?, score = ?, mathScore = ?, englishScore = ?, azerbaijaniScore = ?, troopTypeId = ?, updatedAt = ? WHERE id = ?`,
                        [pagon, firstName, lastName, fatherName, college, score, mathScore, englishScore, azerbaijaniScore, troopTypeId, now, userRows[0].id]
                    );
                    summary.updated++;
                    console.log(`✅ İstifadəçi yeniləndi: ${fin}`);
                } else {
                    // create
                    await pool.query(
                        `INSERT INTO users (finCode, pagonNo, firstName, lastName, fatherName, college, score, mathScore, englishScore, azerbaijaniScore, troopTypeId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [fin, pagon, firstName, lastName, fatherName, college, score, mathScore, englishScore, azerbaijaniScore, troopTypeId, now, now]
                    );
                    summary.created++;
                    console.log(`✅ Yeni istifadəçi yaradıldı: ${fin}`);
                }
            } catch (err) {
                console.error(`❌ Import error (Row ${i + 1}):`, err.message);
                summary.errors.push({ row: i + 1, message: err.message }); 
            }
        }

        res.json({ 
            success: true, 
            message: 'İmport tamamlandı', 
            data: summary 
        });
    } catch (error) {
        console.error('Import users error:', error);
        res.status(500).json({ success: false, message: 'İmport zamanı xəta baş verdi' });
    }
});

// Mövcud bazadakı bal dəyərlərini normallaşdırmaq (birdəfəlik texniki servis endpoint)
router.post('/normalize-scores', authenticateToken, requirePermission('users.update'), async (req, res) => {
    try {
        // MySQL ROUND(score,2) IEEE tail-ları kəsəcək (məs: 78.77932798739 -> 78.78)
                const [result] = await pool.query(`
                        UPDATE users 
                        SET 
                            score = CASE WHEN score IS NOT NULL THEN ROUND(score,2) ELSE NULL END,
                            mathScore = CASE WHEN mathScore IS NOT NULL THEN ROUND(mathScore,2) ELSE NULL END,
                            englishScore = CASE WHEN englishScore IS NOT NULL THEN ROUND(englishScore,2) ELSE NULL END,
                            azerbaijaniScore = CASE WHEN azerbaijaniScore IS NOT NULL THEN ROUND(azerbaijaniScore,2) ELSE NULL END
                `); // ROUND(...,2) -> 78.78 formatı
        res.json({
            success: true,
            message: 'Bütün score, mathScore, englishScore və azerbaijaniScore dəyərləri 2 onluq yer dəqiqliyə normallaşdırıldı',
            affectedRows: result.affectedRows
        });
    } catch (error) {
        console.error('Normalize scores error:', error);
        res.status(500).json({ success: false, message: 'Score dəyərləri normallaşdırılarkən xəta baş verdi' });
    }
});


// Hərbi ixtisasları listele (view icazəsi tələb olunur)
router.get('/military-specialties', authenticateToken, requirePermission('specialties.view'), async (req, res) => {
    try {
        // Köhnə reytinqə görə sıralamanı ləğv edib, sadəcə ada görə sıralayırıq
        const [rows] = await pool.query('SELECT * FROM military_specialties ORDER BY name ASC');
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error("Get Military Specialties Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    }
});

// Hərbi ixtisas yarat (create icazəsi tələb olunur)
router.post('/military-specialties', authenticateToken, requirePermission('specialties.create'), [
    // Validation sırasına kvota və reytinqi əlavə edirik
    body('name').trim().notEmpty().withMessage('İxtisas adı boş ola bilməz'),
    body('quota').optional().isInt({ min: 0 }).withMessage('Kvota müsbət tam ədəd olmalıdır'),
    body('rating').optional().isInt({ min: 1, max: 10 }).withMessage('Reytinq 1-10 arası olmalıdır')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation xətaları',
                errors: errors.array()
            });
        }

        // DÜZƏLİŞ: name ilə yanaşı quota və rating-i də body-dən alırıq
        const { name, quota, rating } = req.body;
        const trimmedName = name.trim();

        const [existingSpecialtyRows] = await pool.execute(
            'SELECT * FROM military_specialties WHERE name = ? LIMIT 1',
            [trimmedName]
        );

        if (existingSpecialtyRows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Bu hərbi ixtisas artıq mövcuddur'
            });
        }

        const now = new Date();

        // DÜZƏLİŞ: INSERT sorğusuna quota və rating sütunlarını əlavə edirik
        const [result] = await pool.execute(
            'INSERT INTO military_specialties (name, quota, rating, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
            // DÜZƏLİŞ: Parametrlərə dəyərləri əlavə edirik (əgər yoxdursa, 0 olsun)
            [trimmedName, quota || 0, rating || 0, now, now]
        );

        const [newSpecialtyRows] = await pool.execute(
            'SELECT * FROM military_specialties WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Hərbi ixtisas uğurla əlavə edildi',
            data: newSpecialtyRows[0]
        });

    } catch (error) {
        console.error('Create military specialty error:', error);
        res.status(500).json({
            success: false,
            message: 'Hərbi ixtisas əlavə edilərkən xəta baş verdi'
        });
    }
});


router.get('/civil-specialties', authenticateToken, requirePermission('specialties.view'), async (req, res) => {
    try {
        // Köhnə reytinqə görə sıralamanı ləğv edib, sadəcə ada görə sıralayırıq
        const [rows] = await pool.query('SELECT * FROM civil_specialties ORDER BY name ASC');
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error("Get Civil Specialties Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    }
});
// Asılılıqların yenidən sıralanması (update icazəsi tələb olunur)
router.post('/dependencies/reorder', authenticateToken, requirePermission('specialties.update'), async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const { troopOrder, civilOrder, militaryOrder } = req.body;

        // 1. Troop type reytinqlərini yenilə
        if (troopOrder && Array.isArray(troopOrder)) {
            await conn.query('DELETE FROM troop_type_ratings');
            for (let i = 0; i < troopOrder.length; i++) {
                await conn.query('INSERT INTO troop_type_ratings (troopTypeId, rating) VALUES (?, ?)',
                    [troopOrder[i], i + 1]);
            }
        }

        // 2. Civil specialty reytinqlərini yenilə
        if (civilOrder && Array.isArray(civilOrder)) {
            await conn.query('DELETE FROM civil_specialty_ratings');
            for (const troop of civilOrder) {
                for (let i = 0; i < troop.order.length; i++) {
                    await conn.query('INSERT INTO civil_specialty_ratings (troopTypeId, civilSpecialtyId, rating) VALUES (?, ?, ?)',
                        [troop.troopTypeId, troop.order[i], i + 1]);
                }
            }
        }

        // 3. Military specialty reytinqlərini yenilə (specialty_dependencies cədvəlində)
        if (militaryOrder && Array.isArray(militaryOrder)) {
            for (const civil of militaryOrder) {
                for (let i = 0; i < civil.order.length; i++) {
                    await conn.query('UPDATE specialty_dependencies SET rating = ? WHERE militarySpecialtyId = ? AND civilSpecialtyId = ?',
                        [i + 1, civil.order[i], civil.civilSpecialtyId]);
                }
            }
        }

        await conn.commit();
        res.json({ success: true, message: 'Sıralama uğurla yeniləndi' });

    } catch (error) {
        await conn.rollback();
        console.error('Reorder dependencies error:', error);
        res.status(500).json({ success: false, message: 'Sıralama yenilənərkən xəta baş verdi' });
    } finally {
        conn.release();
    }
});

router.post('/register', authenticateToken, requirePermission('admins.create'), [
    body('username').notEmpty().withMessage('İstifadəçi adı boş ola bilməz'),
    body('password').notEmpty().withMessage('Şifrə boş ola bilməz'),
    body('role').optional().isIn(['super_admin', 'viewer', 'admin']).withMessage('Role yalnız super_admin, viewer və ya admin ola bilər')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation xətaları',
                errors: errors.array()
            });
        }

        const { username, password, role = 'viewer' } = req.body;

        const [existingAdminRows] = await pool.execute('SELECT * FROM admins WHERE username = ? LIMIT 1', [username]);
        const existingAdmin = existingAdminRows[0];

        if (existingAdmin) {
            return res.status(400).json({
                success: false,
                message: 'Bu istifadəçi adı artıq mövcuddur'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await pool.execute('INSERT INTO admins (username, password, role, isActive) VALUES (?, ?, ?, ?)', [username, hashedPassword, role, true]);
        const [newAdminRows] = await pool.execute('SELECT * FROM admins WHERE id = ?', [result.insertId]);
        const newAdmin = newAdminRows[0];

        res.status(201).json({
            success: true,
            message: 'Admin uğurla yaradıldı',
            data: {
                id: newAdmin.id,
                username: newAdmin.username,
                role: newAdmin.role
            }
        });

    } catch (error) {
        console.error('Admin registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Qeydiyyat zamanı xəta baş verdi'
        });
    }
});

// Admin siyahısını əldə etmək
router.get('/admins', authenticateToken, requirePermission('admins.view'), async (req, res) => {
    try {
        const [adminRows] = await pool.execute(
            'SELECT id, username, role, isActive, createdAt, updatedAt FROM admins ORDER BY createdAt DESC'
        );

        res.json({
            success: true,
            data: adminRows
        });
    } catch (error) {
        console.error('Get admins error:', error);
        res.status(500).json({
            success: false,
            message: 'Admin siyahısı yüklənərkən xəta baş verdi'
        });
    }
});

// Admin məlumatlarını yeniləmək
router.put('/admins/:id', authenticateToken, requirePermission('admins.update'), [
    body('username').optional().notEmpty().withMessage('İstifadəçi adı boş ola bilməz'),
    body('role').optional().isIn(['super_admin', 'viewer', 'admin']).withMessage('Role yalnız super_admin, viewer və ya admin ola bilər'),
    body('isActive').optional().isBoolean().withMessage('isActive boolean olmalıdır')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation xətaları',
                errors: errors.array()
            });
        }

        const { id } = req.params;
        const { username, role, isActive } = req.body;

        // Özünü yeniləməsinə icazə vermə
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'Öz hesabınızı bu yolla yeniləyə bilməzsiniz'
            });
        }

        const updateFields = [];
        const updateValues = [];

        if (username !== undefined) {
            // Username təkrarlanmasını yoxla
            const [existingRows] = await pool.execute(
                'SELECT id FROM admins WHERE username = ? AND id != ?',
                [username, id]
            );
            if (existingRows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Bu istifadəçi adı artıq mövcuddur'
                });
            }
            updateFields.push('username = ?');
            updateValues.push(username);
        }

        if (role !== undefined) {
            updateFields.push('role = ?');
            updateValues.push(role);
        }

        if (isActive !== undefined) {
            updateFields.push('isActive = ?');
            updateValues.push(isActive);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Yenilənəcək məlumat göndərilməyib'
            });
        }

        updateFields.push('updatedAt = NOW()');
        updateValues.push(id);

        await pool.execute(
            `UPDATE admins SET ${updateFields.join(', ')} WHERE id = ?`,
            updateValues
        );

        const [updatedRows] = await pool.execute(
            'SELECT id, username, role, isActive, createdAt, updatedAt FROM admins WHERE id = ?',
            [id]
        );

        res.json({
            success: true,
            message: 'Admin məlumatları uğurla yeniləndi',
            data: updatedRows[0]
        });

    } catch (error) {
        console.error('Update admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Admin yenilənərkən xəta baş verdi'
        });
    }
});

// Admin silmək
router.delete('/admins/:id', authenticateToken, requirePermission('admins.delete'), async (req, res) => {
    try {
        const { id } = req.params;

        // Özünü silməsinə icazə vermə
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'Öz hesabınızı silə bilməzsiniz'
            });
        }

        // Admin mövcudluğunu yoxla
        const [adminRows] = await pool.execute('SELECT * FROM admins WHERE id = ?', [id]);
        if (adminRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Admin tapılmadı'
            });
        }

        await pool.execute('DELETE FROM admins WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'Admin uğurla silindi'
        });

    } catch (error) {
        console.error('Delete admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Admin silinərkən xəta baş verdi'
        });
    }
});

router.post('/civil-specialties', authenticateToken, [
    body('name').trim().notEmpty(),
    body('isActive').optional().isBoolean(),
    body('quota').optional().isInt({ min: 0 })
], async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { name, isActive, quota } = req.body;
        const newRating = await manageRatingOnCreate(connection, 'civil_specialties');

        const [result] = await connection.query('INSERT INTO civil_specialties SET ?', {
            name,
            isActive: isActive === undefined ? true : !!isActive,
            quota: quota || 0,
            rating: newRating,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        const [rows] = await connection.query('SELECT * FROM civil_specialties WHERE id = ?', [result.insertId]);
        await connection.commit();
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) {
        await connection.rollback();
        console.error("Create Civil Specialty Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    } finally {
        connection.release();
    }
});



// Asılılıqları listele (view icazəsi tələb olunur)
router.get('/dependencies', authenticateToken, requirePermission('specialties.view'), async (req, res) => {
    try {
        const [dependencies] = await pool.execute(`
      SELECT
          sd.id,
          sd.troopTypeId,
          sd.civilSpecialtyId,
          sd.militarySpecialtyId,
          sd.rating AS militaryRating,
          tt.name AS troopTypeName,
          cs.name AS civilSpecialtyName,
          ms.name AS militarySpecialtyName,
          ttr.rating AS troopRating,
          csr.rating AS civilRating
      FROM specialty_dependencies sd
      LEFT JOIN troop_types tt ON tt.id = sd.troopTypeId
      LEFT JOIN civil_specialties cs ON cs.id = sd.civilSpecialtyId
      LEFT JOIN military_specialties ms ON ms.id = sd.militarySpecialtyId
      LEFT JOIN troop_type_ratings ttr ON ttr.troopTypeId = sd.troopTypeId
      LEFT JOIN civil_specialty_ratings csr ON csr.civilSpecialtyId = sd.civilSpecialtyId AND csr.troopTypeId = sd.troopTypeId
      ORDER BY
          ttr.rating ASC,
          csr.rating ASC,
          sd.rating ASC,
          tt.name ASC,
          cs.name ASC,
          ms.name ASC
    `);

        const mapped = dependencies.map(d => ({
            id: d.id,
            troopTypeId: d.troopTypeId,
            civilSpecialtyId: d.civilSpecialtyId,
            militarySpecialtyId: d.militarySpecialtyId,
            troopType: { id: d.troopTypeId, name: d.troopTypeName },
            civilSpecialty: { id: d.civilSpecialtyId, name: d.civilSpecialtyName },
            militarySpecialty: { id: d.militarySpecialtyId, name: d.militarySpecialtyName },
            troopRating: d.troopRating, // Əlavə olaraq reytinqi də göndəririk
            civilRating: d.civilRating, // Əlavə olaraq reytinqi də göndəririk
            militaryRating: d.militaryRating // Əlavə olaraq reytinqi də göndəririk
        }));

        res.json({ success: true, data: mapped });
    } catch (error) {
        console.error('Get dependencies error:', error);
        res.status(500).json({ success: false, message: 'Asılılıqlar yüklənərkən xəta baş verdi' });
    }
});
// Reytinqləri yeniləmək (ixtisas yeniləmə icazəsi tələb olunur)
router.post('/update-ratings', authenticateToken, requirePermission('specialties.update'), [
    body('ratings').isArray().withMessage('Reytinq məlumatları massiv formatında olmalıdır.')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { ratings } = req.body;
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        // 1. Bütün köhnə reytinqləri təmizləyirik (UPDATE üçün daha təhlükəsizdir)
        await conn.query('DELETE FROM troop_type_ratings');
        await conn.query('DELETE FROM civil_specialty_ratings');
        // specialty_dependencies.rating-i isə UPDATE edəcəyik

        // 2. Yeni reytinqləri daxil edirik
        for (let troop of ratings) {
            // Qoşun növü reytinqi
            if (troop.troopId && typeof troop.rating === 'number') {
                await conn.query('INSERT INTO troop_type_ratings (troopTypeId, rating) VALUES (?, ?)', [troop.troopId, troop.rating]);
            }

            if (Array.isArray(troop.civilSpecialties)) {
                for (let civil of troop.civilSpecialties) {
                    if (civil.civilId && typeof civil.rating === 'number') {
                        await conn.query('INSERT INTO civil_specialty_ratings (troopTypeId, civilSpecialtyId, rating) VALUES (?, ?, ?)', [troop.troopId, civil.civilId, civil.rating]);
                    }

                    if (Array.isArray(civil.militarySpecialties)) {
                        for (let military of civil.militarySpecialties) {
                            // Hərbi ixtisas reytinqi (specialty_dependencies cədvəlində)
                            if (military.depId && typeof military.rating === 'number') {
                                await conn.query('UPDATE specialty_dependencies SET rating = ? WHERE id = ?', [military.rating, military.depId]);
                            }
                        }
                    }
                }
            }
        }

        await conn.commit();
        res.json({ success: true, message: 'Reytinqlər uğurla yeniləndi' });
    } catch (error) {
        await conn.rollback();
        console.error('Update ratings error:', error);
        res.status(500).json({ success: false, message: 'Reytinqlər yenilənərkən server xətası baş verdi' });
    } finally {
        if (conn) conn.release();
    }
});
// Yeni asılılıq yarat (create icazəsi tələb olunur)
router.post('/dependencies', authenticateToken, requirePermission('specialties.create'), [
    body('troopTypeId').isInt({ min: 1 }).withMessage('Qoşun növü seçilməlidir'),
    body('militarySpecialtyId').isInt({ min: 1 }).withMessage('Hərbi Uçot ixtisası seçilməlidir'),
    body('civilSpecialtyId').isInt({ min: 1 }).withMessage('Orta ixtisas təhsili üzrə ixtisaslar seçilməlidir')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation xətaları',
                errors: errors.array()
            });
        }

        const { troopTypeId, militarySpecialtyId, civilSpecialtyId } = req.body;
        const [existingCivilDependencyRows] = await pool.execute(
            'SELECT troopTypeId FROM specialty_dependencies WHERE civilSpecialtyId = ? AND troopTypeId != ? LIMIT 1',
            [civilSpecialtyId, troopTypeId]
        );
        if (existingCivilDependencyRows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Bu Orta ixtisas təhsili üzrə ixtisası artıq başqa qoşun növü ilə əlaqəlidir.'
            });
        }
        const [existingMilitaryDependencyRows] = await pool.execute(
            'SELECT troopTypeId FROM specialty_dependencies WHERE militarySpecialtyId = ? AND troopTypeId != ? LIMIT 1',
            [militarySpecialtyId, troopTypeId]
        );
        if (existingMilitaryDependencyRows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Bu hərbi ixtisas artıq başqa qoşun növü ilə əlaqəlidir.'
            });
        }
        // Validate existence
        const [[tt], [ms], [cs]] = await Promise.all([
            pool.query('SELECT id FROM troop_types WHERE id = ? LIMIT 1', [troopTypeId]).then(r => r[0]),
            pool.query('SELECT id FROM military_specialties WHERE id = ? LIMIT 1', [militarySpecialtyId]).then(r => r[0]),
            pool.query('SELECT id FROM civil_specialties WHERE id = ? LIMIT 1', [civilSpecialtyId]).then(r => r[0])
        ]);
        if (!tt) return res.status(400).json({ success: false, message: 'Qoşun növü mövcud deyil' });
        if (!ms) return res.status(400).json({ success: false, message: 'Hərbi Uçot ixtisası mövcud deyil' });
        if (!cs) return res.status(400).json({ success: false, message: 'Orta ixtisas təhsili üzrə ixtisaslar mövcud deyil' });

        // Check duplicate
        const [existingDependencyRows] = await pool.execute(
            'SELECT id FROM specialty_dependencies WHERE troopTypeId = ? AND militarySpecialtyId = ? AND civilSpecialtyId = ? LIMIT 1',
            [troopTypeId, militarySpecialtyId, civilSpecialtyId]
        );
        const existingDependency = existingDependencyRows[0];

        if (existingDependency) {
            return res.status(400).json({
                success: false,
                message: 'Bu asılılıq artıq mövcuddur'
            });
        }

        await pool.execute(
            'INSERT INTO specialty_dependencies (troopTypeId, militarySpecialtyId, civilSpecialtyId) VALUES (?, ?, ?)',
            [troopTypeId, militarySpecialtyId, civilSpecialtyId]
        );
        const [rows] = await pool.execute(`
      SELECT sd.id, sd.troopTypeId, sd.civilSpecialtyId, sd.militarySpecialtyId,
             tt.name AS troopTypeName, cs.name AS civilSpecialtyName, ms.name AS militarySpecialtyName
      FROM specialty_dependencies sd
      JOIN troop_types tt ON tt.id = sd.troopTypeId
      JOIN civil_specialties cs ON cs.id = sd.civilSpecialtyId
      JOIN military_specialties ms ON ms.id = sd.militarySpecialtyId
      WHERE sd.troopTypeId = ? AND sd.militarySpecialtyId = ? AND sd.civilSpecialtyId = ?
      LIMIT 1`, [troopTypeId, militarySpecialtyId, civilSpecialtyId]);
        const d = rows[0];
        res.status(201).json({
            success: true, message: 'Asılılıq uğurla əlavə edildi', data: {
                id: d.id,
                troopTypeId: d.troopTypeId,
                civilSpecialtyId: d.civilSpecialtyId,
                militarySpecialtyId: d.militarySpecialtyId,
                troopType: { name: d.troopTypeName },
                civilSpecialty: { name: d.civilSpecialtyName },
                militarySpecialty: { name: d.militarySpecialtyName }
            }
        });

    } catch (error) {
        console.error('Create dependency error:', error);
        res.status(500).json({
            success: false,
            message: 'Asılılıq əlavə edilərkən xəta baş verdi'
        });
    }
});


// Asılılıq sil (delete icazəsi tələb olunur)
router.delete('/dependencies/:id', authenticateToken, requirePermission('specialties.delete'), async (req, res) => {
    try {
        const { id } = req.params;

        // YALNIZ specialty_dependencies cədvəlindəki asılılığı silirik
        const [result] = await pool.execute('DELETE FROM specialty_dependencies WHERE id = ?', [parseInt(id)]);

        console.log('Dependencies delete result:', result);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Silinəcək asılılıq tapılmadı.'
            });
        }


        res.json({ success: true, message: 'Asılılıq uğurla silindi' });

    } catch (error) {
        console.error('Delete dependency error:', error);
        res.status(500).json({
            success: false,
            message: 'Asılılıq silinərkən xəta baş verdi'
        });
    }
});


// Hərbi ixtisas yenilə (update icazəsi tələb olunur)
router.put('/military-specialties/:id', authenticateToken, requirePermission('specialties.update'), [
    body('name').trim().notEmpty().withMessage('Ad boş ola bilməz'),
    body('isActive').isBoolean(),
    body('quota').optional().isInt({ min: 0 }),
    body('rating').optional().isInt({ min: 1 })
], async (req, res) => {
    const conn = await pool.getConnection();
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
        }

        await conn.beginTransaction();
        const { id } = req.params;
        const { name, isActive, quota, rating } = req.body;

        const [currentTarget] = await conn.query('SELECT rating FROM military_specialties WHERE id = ?', [id]);
        if (currentTarget.length === 0) {
            await conn.rollback();
            return res.status(404).json({ success: false, message: 'Element tapılmadı' });
        }
        const oldRating = currentTarget[0].rating;
        const newRating = rating;

        if (newRating && oldRating !== newRating) {
            if (newRating < oldRating) {
                await conn.query('UPDATE military_specialties SET rating = rating + 1 WHERE rating >= ? AND rating < ?', [newRating, oldRating]);
            } else {
                await conn.query('UPDATE military_specialties SET rating = rating - 1 WHERE rating > ? AND rating <= ?', [oldRating, newRating]);
            }
        }

        await conn.query(
            'UPDATE military_specialties SET name = ?, isActive = ?, quota = ?, rating = ? WHERE id = ?',
            [name, isActive, quota, newRating, id]
        );

        await conn.commit();
        res.json({ success: true, message: 'Uğurla yeniləndi' });

    } catch (error) {
        await conn.rollback();
        console.error('Update military specialty error:', error);
        res.status(500).json({ success: false, message: 'Yeniləmə zamanı xəta baş verdi' });
    } finally {
        if (conn) conn.release();
    }
});

// Hərbi ixtisas sil (delete icazəsi tələb olunur)
router.delete('/military-specialties/:id', authenticateToken, requirePermission('specialties.delete'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { id } = req.params;

        await manageRatingOnDelete(connection, 'military_specialties', id);
        await connection.query('DELETE FROM military_specialties WHERE id = ?', [id]);

        await connection.commit();
        res.json({ success: true, message: 'Silindi' });
    } catch (err) {
        await connection.rollback();
        console.error("Delete Military Specialty Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    } finally {
        connection.release();
    }
});

router.put('/civil-specialties/:id', authenticateToken, requirePermission('specialties.update'), [
    body('name').trim().notEmpty().withMessage('Ad boş ola bilməz'),
    body('isActive').isBoolean(),
    body('quota').optional().isInt({ min: 0 }),
    body('rating').optional().isInt({ min: 1 })
], async (req, res) => {
    const conn = await pool.getConnection();
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
        }

        await conn.beginTransaction();
        const { id } = req.params;
        const { name, isActive, quota, rating } = req.body;

        const [currentTarget] = await conn.query('SELECT rating FROM civil_specialties WHERE id = ?', [id]);
        if (currentTarget.length === 0) {
            await conn.rollback();
            return res.status(404).json({ success: false, message: 'Element tapılmadı' });
        }
        const oldRating = currentTarget[0].rating;
        const newRating = rating;

        if (newRating && oldRating !== newRating) {
            if (newRating < oldRating) {
                await conn.query('UPDATE civil_specialties SET rating = rating + 1 WHERE rating >= ? AND rating < ?', [newRating, oldRating]);
            } else {
                await conn.query('UPDATE civil_specialties SET rating = rating - 1 WHERE rating > ? AND rating <= ?', [oldRating, newRating]);
            }
        }

        await conn.query(
            'UPDATE civil_specialties SET name = ?, isActive = ?, quota = ?, rating = ? WHERE id = ?',
            [name, isActive, quota, newRating, id]
        );

        await conn.commit();
        res.json({ success: true, message: 'Uğurla yeniləndi' });

    } catch (error) {
        await conn.rollback();
        console.error('Update civil specialty error:', error);
        res.status(500).json({ success: false, message: 'Yeniləmə zamanı xəta baş verdi' });
    } finally {
        if (conn) conn.release();
    }
});


router.delete('/civil-specialties/:id', authenticateToken, requirePermission('specialties.delete'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { id } = req.params;

        await manageRatingOnDelete(connection, 'civil_specialties', id);
        await connection.query('DELETE FROM civil_specialties WHERE id = ?', [id]);

        await connection.commit();
        res.json({ success: true, message: 'Silindi' });
    } catch (err) {
        await connection.rollback();
        console.error("Delete Civil Specialty Error:", err);
        res.status(500).json({ success: false, message: 'Server xətası' });
    } finally {
        connection.release();
    }
});
router.get('/export-users', authenticateToken, requirePermission('users.export'), async (req, res) => {
    try {
        // 1. Bütün istifadəçilərin əsas məlumatlarını alırıq
        const [users] = await pool.execute(`
      SELECT 
        u.id, u.pagonNo, u.finCode, u.firstName, u.lastName, u.fatherName,
         u.score, u.mathScore, u.englishScore, u.azerbaijaniScore, u.createdAt,
        tt.name AS assignedTroopTypeName,
        ams.name AS assignedMilitarySpecialtyName, 
        acs.name AS assignedCivilSpecialtyName,
        bs.name as bachelorSpecialtyName,
        mus.name as militaryUcotSpecialtyName
      FROM users u
      LEFT JOIN troop_types tt ON tt.id = u.assignedTroopTypeId
      LEFT JOIN civil_specialties acs ON u.assignedCivilSpecialtyId = acs.id
      LEFT JOIN military_specialties ams ON u.assignedMilitarySpecialtyId = ams.id
      LEFT JOIN bachelor_specialties bs ON u.bachelorSpecialtyId = bs.id
      LEFT JOIN military_ucot_specialties mus ON u.militaryUcotSpecialtyId = mus.id
      ORDER BY u.lastName ASC, u.firstName ASC
    `);

        const [preferences] = await pool.execute(`
      SELECT 
        up.userId,
        up.preferenceRank,
        tt.name as troopTypeName, /* YENİ: Troop Type Name əlavə olundu */
        cs.name as civilSpecialtyName,
        ms.name as militarySpecialtyName
      FROM user_preferences up
      JOIN civil_specialties cs ON cs.id = up.civilSpecialtyId
      JOIN military_specialties ms ON ms.id = up.militarySpecialtyId
      JOIN troop_types tt ON tt.id = up.troopTypeId /* Join əlavə olundu */
      ORDER BY up.userId ASC, up.preferenceRank ASC
    `);

        // 3. Seçimləri istifadəçilərlə birləşdiririk
        const preferencesByUser = new Map();
        for (const pref of preferences) {
            if (!preferencesByUser.has(pref.userId)) {
                preferencesByUser.set(pref.userId, []);
            }
            preferencesByUser.get(pref.userId).push(pref);
        }


        const combinedData = users.map(user => ({
            ...user,
            preferences: preferencesByUser.get(user.id) || []
        }));

        res.json({ success: true, data: combinedData });

    } catch (error) {
        console.error('Export users error:', error);
        res.status(500).json({ success: false, message: 'Export zamanı xəta baş verdi' });
    }
});
// İstifadəçi məlumatlarını əldə etmək (tək istifadəçi)
router.get('/users/:id', authenticateToken, requirePermission('users.view_details'), async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(parseInt(id))) {
            return res.status(400).json({ success: false, message: 'Yanlış istifadəçi ID' });
        }

        // Əsas istifadəçi məlumatları
        const [userRows] = await pool.execute(`
      SELECT 
        u.*, 
        -- DÜZƏLİŞ: u.troopTypeId -> u.assignedTroopTypeId olaraq dəyişdirildi
        tt.name AS troopTypeName,
        ams.name AS assignedMilitarySpecialtyName, 
        acs.name AS assignedCivilSpecialtyName,
        bs.name as bachelorSpecialtyName,
        mus.name as militaryUcotSpecialtyName
      FROM users u
      LEFT JOIN troop_types tt ON tt.id = u.assignedTroopTypeId 
      LEFT JOIN military_specialties ams ON u.assignedMilitarySpecialtyId = ams.id
      LEFT JOIN civil_specialties acs ON u.assignedCivilSpecialtyId = acs.id
      LEFT JOIN bachelor_specialties bs ON u.bachelorSpecialtyId = bs.id
      LEFT JOIN military_ucot_specialties mus ON u.militaryUcotSpecialtyId = mus.id
      WHERE u.id = ?`, [parseInt(id)]);

        const user = userRows[0];
        if (!user) {
            return res.status(404).json({ success: false, message: 'İstifadəçi tapılmadı' });
        }

        // İstifadəçinin seçimləri (preferences)
        const [preferencesRows] = await pool.execute(`
     SELECT 
        up.preferenceRank,
        tt.name as troopTypeName, /* YENİ: Qoşun Adını seçirik */
        cs.name as civilSpecialtyName,
        ms.name as militarySpecialtyName
    FROM user_preferences up
    JOIN civil_specialties cs ON cs.id = up.civilSpecialtyId
    JOIN military_specialties ms ON ms.id = up.militarySpecialtyId
    JOIN troop_types tt ON tt.id = up.troopTypeId /* YENİ: troop_types cədvəlini join edirik */
    WHERE up.userId = ?
    ORDER BY up.preferenceRank ASC
    `, [parseInt(id)]);

        // Məlumatları birləşdiririk
        const responseData = {
            ...user,
            assignedMilitarySpecialty: { name: user.assignedMilitarySpecialtyName },
            assignedCivilSpecialty: { name: user.assignedCivilSpecialtyName },
            bachelorSpecialty: { name: user.bachelorSpecialtyName },
            militaryUcotSpecialty: { name: user.militaryUcotSpecialtyName },
            troopType: { name: user.troopTypeName },
            preferences: preferencesRows
        };

        // Artıq sütunları silirik
        delete responseData.assignedMilitarySpecialtyName;
        delete responseData.assignedCivilSpecialtyName;
        delete responseData.bachelorSpecialtyName;
        delete responseData.militaryUcotSpecialtyName;
        delete responseData.troopTypeName;

        res.json({ success: true, data: responseData });

    } catch (error) {
        console.error('Get user details error:', error);
        res.status(500).json({ success: false, message: 'İstifadəçi məlumatları yüklənərkən xəta baş verdi' });
    }
});

// Bütün istifadəçi seçimlərini sıfırla (users.update icazəsi tələb olunur)
router.post('/reset-all-preferences', authenticateToken, requirePermission('users.update'), async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Bütün istifadəçilərin seçimlərini, təyinatlarını və çap statusunu sıfırla
        await conn.query('DELETE FROM user_preferences');
        await conn.query('UPDATE users SET hasSubmittedPreferences = 0, assignedTroopTypeId = NULL, assignedCivilSpecialtyId = NULL, assignedMilitarySpecialtyId = NULL, isPrinted = FALSE');

        await conn.commit();
        res.json({ success: true, message: 'Bütün istifadəçilərin seçimləri və çap statusları uğurla sıfırlandı.' });
    } catch (error) {
        await conn.rollback();
        console.error('Reset all preferences error:', error);
        res.status(500).json({ success: false, message: 'Seçimlər sıfırlanarkən server xətası baş verdi.' });
    } finally {
        if (conn) conn.release();
    }
});


// İstifadəçini silmək
router.delete('/users/:id', authenticateToken, requirePermission('users.delete'), async (req, res) => {
    try {
        const { id } = req.params;

        const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [parseInt(id)]);
        const user = userRows[0];

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'İstifadəçi tapılmadı'
            });
        }

        await pool.execute('DELETE FROM users WHERE id = ?', [parseInt(id)]);


        res.json({
            success: true,
            message: 'İstifadəçi uğurla silindi'
        });

    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'İstifadəçi silinərkən xəta baş verdi'
        });
    }
});

router.get('/statistics', authenticateToken, requirePermission('statistics.view'), async (req, res) => {
    try {
        const [
            totalUsersRows,
            totalTroopTypesRows,
            totalMilitarySpecialtiesRows,
            totalCivilSpecialtiesRows,
            totalDependenciesRows,
            usersByMilitarySpecialtyRaw,
            usersByCivilSpecialtyRaw,
            militarySpecialtiesRows,
            civilSpecialtiesRows,
            unsubmittedUsersRows
        ] = await Promise.all([
            pool.execute('SELECT COUNT(*) as total FROM users'),
            pool.execute('SELECT COUNT(*) as total FROM troop_types'),
            pool.execute('SELECT COUNT(*) as total FROM military_specialties'),
            pool.execute('SELECT COUNT(*) as total FROM civil_specialties'),
            pool.execute('SELECT COUNT(*) as total FROM specialty_dependencies'),
            pool.execute('SELECT militarySpecialtyId, COUNT(*) AS count FROM users WHERE militarySpecialtyId IS NOT NULL GROUP BY militarySpecialtyId'),
            pool.execute('SELECT civilSpecialtyId, COUNT(*) AS count FROM users WHERE civilSpecialtyId IS NOT NULL GROUP BY civilSpecialtyId'),
            pool.execute('SELECT id, name FROM military_specialties WHERE isActive = true'),
            pool.execute('SELECT id, name FROM civil_specialties WHERE isActive = true'),
            pool.execute('SELECT COUNT(*) as total FROM users WHERE hasSubmittedPreferences = 0')
        ]);

        const totalUsers = totalUsersRows[0][0].total;
        const totalTroopTypes = totalTroopTypesRows[0][0].total;
        const totalMilitarySpecialties = totalMilitarySpecialtiesRows[0][0].total;
        const totalCivilSpecialties = totalCivilSpecialtiesRows[0][0].total;
        const totalDependencies = totalDependenciesRows[0][0].total;
        const militarySpecialties = militarySpecialtiesRows[0];
        const civilSpecialties = civilSpecialtiesRows[0];
        const usersByMilitarySpecialty = usersByMilitarySpecialtyRaw[0].map(item => {
            const specialty = militarySpecialties.find(s => s.id === item.militarySpecialtyId);
            return {
                _count: { militarySpecialtyId: item.count },
                militarySpecialty: { name: specialty ? specialty.name : 'Naməlum' }
            };
        });


        const usersByCivilSpecialty = usersByCivilSpecialtyRaw[0].map(item => ({
            _count: { civilSpecialtyId: item.count },
            civilSpecialty: { name: (civilSpecialties.find(s => s.id === item.civilSpecialtyId) || {}).name || 'Naməlum' }
        }));
        // DÜZƏLİŞ: `unsubmittedUsersRows` dəyəri `unsubmittedUsers` kimi deyil, `unsubmittedUsers` kimi istifadə edilməlidir.
        const unsubmittedUsersCount = unsubmittedUsersRows[0][0].total;

        res.json({
            success: true,
            data: {
                totalUsers,
                totalTroopTypes,
                totalMilitarySpecialties,
                totalCivilSpecialties,
                totalDependencies,
                usersByMilitarySpecialty,
                usersByCivilSpecialty,
                unsubmittedUsers: unsubmittedUsersCount // BU SƏTRİ DÜZƏLTDİM
            }
        });

    } catch (error) {
        console.error('Get statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Statistikalar yüklənərkən xəta baş verdi'
        });
    }
});

router.get('/quota-utilization', authenticateToken, async (req, res) => {
    try {
        const [militaryQuotaData] = await pool.query(`
  SELECT
      ms.id,
      ms.name,
      ms.quota,
      COUNT(u.assignedMilitarySpecialtyId) as assignedCount,
      MIN(NULLIF(u.score, 0)) as minScore,
      MAX(NULLIF(u.score, 0)) as maxScore
  FROM military_specialties ms
  LEFT JOIN users u ON u.assignedMilitarySpecialtyId = ms.id
  GROUP BY ms.id, ms.name, ms.quota
  ORDER BY ms.name ASC
`);

        const [civilQuotaData] = await pool.query(`
  SELECT
      cs.id,
      cs.name,
      cs.quota,
      COUNT(u.assignedCivilSpecialtyId) as assignedCount,
      MIN(NULLIF(u.score, 0)) as minScore,
      MAX(NULLIF(u.score, 0)) as maxScore
  FROM civil_specialties cs
  LEFT JOIN users u ON u.assignedCivilSpecialtyId = cs.id
  GROUP BY cs.id, cs.name, cs.quota
  ORDER BY cs.name ASC
`);

        const calculateUtilization = (data) => data.map(item => ({
            id: item.id,
            name: item.name,
            quota: item.quota || 0,
            assigned: item.assignedCount,
            percentage: item.quota > 0 ? (item.assignedCount / item.quota) * 100 : 0,
            minScore: item.minScore || 0,
            maxScore: item.maxScore || 0
        }));

        res.json({
            success: true,
            data: {
                military: calculateUtilization(militaryQuotaData),
                civil: calculateUtilization(civilQuotaData)
            }
        });

    } catch (error) {
        console.error('Get quota utilization error:', error);
        res.status(500).json({ success: false, message: 'Kvota məlumatları yüklənərkən xəta baş verdi' });
    }
});





router.post('/run-allocation', authenticateToken, requirePermission('allocation.run'), async (req, res) => {
    const conn = await pool.getConnection();
    const runId = uuidv4();

    const { mode = 'final', stage = 'troop' } = req.body;
    const isSimulation = mode === 'simulation';

    console.log(`Yerləşdirmə başladı. RUN ID: ${runId}, Rejim: ${isSimulation ? 'Simulyasiya' : 'Yekun'}, Mərhələ: ${stage}`);

    if (!['troop', 'civil', 'military'].includes(stage)) {
        return res.status(400).json({ success: false, message: 'Yanlış yerləşdirmə mərhələsi seçimi.' });
    }

    try {
        if (!isSimulation) {
            await conn.beginTransaction();

            // Təmizləmə əməliyyatları hər mərhələyə uyğun olaraq aparılır
            if (stage === 'troop') {
                await conn.query('TRUNCATE TABLE allocation_results');
                await conn.query('TRUNCATE TABLE allocation_decision_logs');
                await conn.query('UPDATE users SET assignedTroopTypeId = NULL, assignedCivilSpecialtyId = NULL, assignedMilitarySpecialtyId = NULL');
            } else if (stage === 'civil') {
                // Civil mərhələsində yalnız Civil/Military ID-lərini sıfırla
                await conn.query('UPDATE users SET assignedCivilSpecialtyId = NULL, assignedMilitarySpecialtyId = NULL WHERE assignedTroopTypeId IS NOT NULL');
            } else if (stage === 'military') {
                // Military mərhələsində yalnız Military ID-ni sıfırla
                await conn.query('UPDATE users SET assignedMilitarySpecialtyId = NULL WHERE assignedTroopTypeId IS NOT NULL AND assignedCivilSpecialtyId IS NOT NULL');
            }
        }

        // 1) BÜTÜN kvota və ad məlumatlarını yüklə
        const [troopRows] = await conn.query('SELECT id, name, quota FROM troop_types WHERE isActive = true');
        const [civilRows] = await conn.query('SELECT id, name, quota FROM civil_specialties WHERE isActive = true');
        const [militaryRows] = await conn.query('SELECT id, name, quota FROM military_specialties WHERE isActive = true');

        const troopQuotas = new Map(troopRows.map(r => [r.id, r.quota || 0]));
        const civilQuotas = new Map(civilRows.map(r => [r.id, r.quota || 0]));
        const militaryQuotas = new Map(militaryRows.map(r => [r.id, r.quota || 0]));

        // Specialty adları üçün map-lər
        const troopNames = new Map(troopRows.map(r => [r.id, r.name]));
        const civilNames = new Map(civilRows.map(r => [r.id, r.name]));
        const militaryNames = new Map(militaryRows.map(r => [r.id, r.name]));

        // 2) Artıq yerləşdirilmişləri kvotadan çıx (Simulasiya və real rejim üçün eyni)
        if (stage === 'troop') {
            const [placedTroopCounts] = await conn.query('SELECT assignedTroopTypeId, COUNT(*) as count FROM users WHERE assignedTroopTypeId IS NOT NULL GROUP BY assignedTroopTypeId');
            placedTroopCounts.forEach(row => {
                const troopId = row.assignedTroopTypeId;
                if (troopId && troopQuotas.has(troopId)) {
                    troopQuotas.set(troopId, (troopQuotas.get(troopId) || 0) - row.count);
                }
            });
        } else if (stage === 'civil') {
            const [placedCivilCounts] = await conn.query('SELECT assignedCivilSpecialtyId, COUNT(*) as count FROM users WHERE assignedCivilSpecialtyId IS NOT NULL GROUP BY assignedCivilSpecialtyId');
            placedCivilCounts.forEach(row => {
                const civilId = row.assignedCivilSpecialtyId;
                if (civilId && civilQuotas.has(civilId)) {
                    civilQuotas.set(civilId, (civilQuotas.get(civilId) || 0) - row.count);
                }
            });
        } else if (stage === 'military') {
            const [placedMilitaryCounts] = await conn.query('SELECT assignedMilitarySpecialtyId, COUNT(*) as count FROM users WHERE assignedMilitarySpecialtyId IS NOT NULL GROUP BY assignedMilitarySpecialtyId');
            placedMilitaryCounts.forEach(row => {
                const militaryId = row.assignedMilitarySpecialtyId;
                if (militaryId && militaryQuotas.has(militaryId)) {
                        militaryQuotas.set(militaryId, (militaryQuotas.get(militaryId) || 0) - row.count);
                }
            });
        }

        // 3) Yalnız yerləşdirilməmiş kursantları seç
        const [usersToPlace] = await conn.query(`
            SELECT u.id, u.score, u.firstName, u.lastName, u.finCode, u.mathScore, u.englishScore, u.azerbaijaniScore,
                   u.assignedTroopTypeId, u.assignedCivilSpecialtyId, u.assignedMilitarySpecialtyId
            FROM users u 
            WHERE u.hasSubmittedPreferences = 1 
            AND u.score IS NOT NULL
            AND (
                (? = 'troop' AND u.assignedTroopTypeId IS NULL) OR
                (? = 'civil' AND u.assignedTroopTypeId IS NOT NULL AND u.assignedCivilSpecialtyId IS NULL) OR
                (? = 'military' AND u.assignedTroopTypeId IS NOT NULL AND u.assignedCivilSpecialtyId IS NOT NULL AND u.assignedMilitarySpecialtyId IS NULL)
            )
            /* Prioritet: score → mathScore → englishScore → azerbaijaniScore → id (stabillik üçün) */
            ORDER BY u.score DESC, u.mathScore DESC, u.englishScore DESC, u.azerbaijaniScore DESC, u.id ASC
        `, [stage, stage, stage]);

        // 4) Bütün istifadəçi seçimlərini götür və xəritələndir
        const [allPreferences] = await conn.query(`
            SELECT up.* FROM user_preferences up
            JOIN users u ON u.id = up.userId
            WHERE u.hasSubmittedPreferences = 1
            ORDER BY up.userId ASC, up.preferenceRank ASC
        `);

        const preferencesByUser = new Map();
        for (const p of allPreferences) {
            if (!preferencesByUser.has(p.userId)) preferencesByUser.set(p.userId, []);
            preferencesByUser.get(p.userId).push(p);
        }

        // 5) KRİTİK EYNİLİK (TIE-BREAKER) YOXLAMASI
        if (usersToPlace.length > 1) {
            for (let i = 0; i < usersToPlace.length - 1; i++) {
                const userA = usersToPlace[i];
                const userB = usersToPlace[i + 1];

                // Bütün balları ardıcıl yoxla: score → mathScore → englishScore → azerbaijaniScore
                const scoreEqual = userA.score === userB.score;
                const mathScoreEqual = userA.mathScore === userB.mathScore;
                const englishScoreEqual = (userA.englishScore || 0) === (userB.englishScore || 0);
                const azerbaijaniScoreEqual = (userA.azerbaijaniScore || 0) === (userB.azerbaijaniScore || 0);

                if (scoreEqual && mathScoreEqual && englishScoreEqual && azerbaijaniScoreEqual) {
                    const prefsA = preferencesByUser.get(userA.id) || [];
                    const prefsB = preferencesByUser.get(userB.id) || [];
                    const firstPrefA = prefsA[0];
                    const firstPrefB = prefsB[0];

                    let sameTarget = false;
                    let quotaLeft = null;
                    let targetSpecialtyName = '';

                    if (firstPrefA && firstPrefB) {
                        if (stage === 'troop' && firstPrefA.troopTypeId === firstPrefB.troopTypeId) {
                            sameTarget = true;
                            quotaLeft = troopQuotas.get(firstPrefA.troopTypeId) ?? 0;
                            targetSpecialtyName = troopNames.get(firstPrefA.troopTypeId) || 'Naməlum Qoşun Növü';
                        } else if (stage === 'civil' &&
                                   firstPrefA.troopTypeId === firstPrefB.troopTypeId &&
                                   firstPrefA.civilSpecialtyId === firstPrefB.civilSpecialtyId) {
                            sameTarget = true;
                            quotaLeft = civilQuotas.get(firstPrefA.civilSpecialtyId) ?? 0;
                            targetSpecialtyName = civilNames.get(firstPrefA.civilSpecialtyId) || 'Naməlum Orta ixtisas təhsili üzrə ixtisası';
                        } else if (stage === 'military' &&
                                   firstPrefA.troopTypeId === firstPrefB.troopTypeId &&
                                   firstPrefA.civilSpecialtyId === firstPrefB.civilSpecialtyId &&
                                   firstPrefA.militarySpecialtyId === firstPrefB.militarySpecialtyId) {
                            sameTarget = true;
                            quotaLeft = militaryQuotas.get(firstPrefA.militarySpecialtyId) ?? 0;
                            targetSpecialtyName = militaryNames.get(firstPrefA.militarySpecialtyId) || 'Naməlum Hərbi İxtisas';
                        }
                    }

                    // Eyni ixtisasa iddia edirlərsə və qalan kvota < 2-dirsə: saxla
                    if (sameTarget && quotaLeft !== null && quotaLeft < 2) {
                        if (!isSimulation) {
                            await conn.rollback();
                        }

                        // Tam seçim zincirini qur
                        let fullTargetPath = '';
                        if (stage === 'troop') {
                            fullTargetPath = `"${troopNames.get(firstPrefA.troopTypeId) || 'Naməlum Qoşun Növü'}"`;
                        } else if (stage === 'civil') {
                            const troopName = troopNames.get(firstPrefA.troopTypeId) || 'Naməlum Qoşun Növü';
                            const civilName = civilNames.get(firstPrefA.civilSpecialtyId) || 'Naməlum Orta ixtisas təhsili üzrə ixtisas  ';
                            fullTargetPath = `"${troopName} → ${civilName}"`;
                        } else if (stage === 'military') {
                            const troopName = troopNames.get(firstPrefA.troopTypeId) || 'Naməlum Qoşun Növü';
                            const civilName = civilNames.get(firstPrefA.civilSpecialtyId) || 'Naməlum Orta ixtisas təhsili üzrə ixtisas';
                            const militaryName = militaryNames.get(firstPrefA.militarySpecialtyId) || 'Naməlum Hərbi İxtisas';
                            fullTargetPath = `"${troopName} → ${civilName} → ${militaryName}"`;
                        }

                        const reason = `KRİTİK EYNİLİK: ${userA.lastName} ${userA.firstName} (${userA.finCode}) və ` +
                                       `${userB.lastName} ${userB.firstName} (${userB.finCode}) kursantlarının bütün balları eynidir ` +
                                       `(Ümumi: ${userA.score}, Riyaziyyat: ${userA.mathScore}, İngilis: ${userA.englishScore || 0}, Azərbaycan: ${userA.azerbaijaniScore || 0}) ` +
                                       `və eyni ixtisas zincirin müraciət edirlər: ${fullTargetPath}, ` +
                                       `amma kvotada yalnız ${quotaLeft} yer qalıb.`;

                        console.error('CRITICAL TIE-BREAKER ERROR:', reason);

                        return res.status(409).json({
                            success: false,
                            message: reason,
                            data: {
                                criticalTie: true,
                                userA: { id: userA.id, finCode: userA.finCode, name: `${userA.firstName} ${userA.lastName}` },
                                userB: { id: userB.id, finCode: userB.finCode, name: `${userB.firstName} ${userB.lastName}` },
                                score: userA.score,
                                mathScore: userA.mathScore,
                                englishScore: userA.englishScore || 0,
                                azerbaijaniScore: userA.azerbaijaniScore || 0,
                                targetSpecialty: targetSpecialtyName,
                                quotaLeft
                            }
                        });
                    }
                    // Əks halda (kvota ≥ 2 və ya seçim fərqli): davam
                }
            }
        }

        // 6) KRİTİK XƏTA YOXLANMASI
        if (usersToPlace.length === 0) {
            if (stage === 'military' && mode === 'final') {
                throw new Error('Yerləşdirməyə namizəd kursant tapılmadı. Bütün kursantların balı daxil edilməyib və ya heç kim seçim etməyib.');
            } else {
                console.log(`Heç bir yerleşdirilməmiş kursant tapılmadı. Mərhələ: ${stage}`);
            }
        }

        // 7) Mövcud təyinatlar
        const [currentAssignments] = await conn.query('SELECT id, assignedTroopTypeId, assignedCivilSpecialtyId, assignedMilitarySpecialtyId FROM users');
        const assignmentsMap = new Map(currentAssignments.map(u => [u.id, u]));

        const allocationResults = [];
        const placementUpdateQueries = [];

        // 8) Yerləşdirmə dövrü
        for (const user of usersToPlace) {
            const userPreferences = preferencesByUser.get(user.id) || [];
            const currentAssignment = assignmentsMap.get(user.id);

            let isFinalPlaced = false;
            let shouldSkipUser = false;

            // Artıq həmin mərhələdə yerləşdirilibsə — skip
            if (stage === 'troop' && currentAssignment.assignedTroopTypeId !== null) {
                shouldSkipUser = true;
            } else if (stage === 'civil' && currentAssignment.assignedCivilSpecialtyId !== null) {
                shouldSkipUser = true;
            } else if (stage === 'military' && currentAssignment.assignedMilitarySpecialtyId !== null) {
                shouldSkipUser = true;
            }

            // Civil/Military üçün əvvəlki mərhələ şərtləri ödənməyibsə — skip
            if (!shouldSkipUser) {
                if (stage === 'civil' && currentAssignment.assignedTroopTypeId === null) {
                    shouldSkipUser = true;
                } else if (stage === 'military' &&
                          (currentAssignment.assignedTroopTypeId === null ||
                           currentAssignment.assignedCivilSpecialtyId === null)) {
                    shouldSkipUser = true;
                }
            }

            if (shouldSkipUser) {
                if (mode === 'simulation') {
                    let status = 'PLACED_PARTIAL';
                    if (currentAssignment.assignedTroopTypeId !== null &&
                        currentAssignment.assignedCivilSpecialtyId !== null &&
                        currentAssignment.assignedMilitarySpecialtyId !== null) {
                        status = 'PLACED';
                    } else if (stage === 'military' && currentAssignment.assignedMilitarySpecialtyId !== null) {
                        status = 'PLACED';
                    }

                    allocationResults.push({
                        userId: user.id,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        finCode: user.finCode,
                        score: user.score,
                        status,
                        placedRank: 0,
                        reason: 'ƏVVƏLCƏDƏN YERLƏŞDİRİLİB',
                        placedTroopTypeId: currentAssignment.assignedTroopTypeId,
                        placedCivilSpecialtyId: currentAssignment.assignedCivilSpecialtyId,
                        placedMilitarySpecialtyId: currentAssignment.assignedMilitarySpecialtyId
                    });
                }

                if (!isSimulation) {
                    placementUpdateQueries.push({
                        sql: 'INSERT INTO allocation_decision_logs (runId, userId, status, reason) VALUES (?, ?, ?, ?)',
                        params: [runId, user.id, 'SKIPPED_ALREADY_PLACED', `Artıq ${stage} mərhələsində yerleşdirilib`]
                    });
                }
                continue;
            }

            // İstifadəçinin seçimləri üzrə yerləşdirmə
            for (const pref of userPreferences) {
                const { troopTypeId, civilSpecialtyId, militarySpecialtyId, preferenceRank } = pref;

                let updateColumn = null;
                let updateValue = null;
                let quotaCheckFailed = false;

                // --- 1) Qoşun Növü mərhələsi ---
                if (stage === 'troop' && currentAssignment.assignedTroopTypeId === null) {
                    const troopQuota = troopQuotas.get(troopTypeId) ?? -1;
                    if (troopQuota <= 0) {
                        if (!isSimulation) {
                            placementUpdateQueries.push({
                                sql: 'INSERT INTO allocation_decision_logs (runId, userId, preferenceRank, troopTypeId, civilSpecialtyId, militarySpecialtyId, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
                                params: [runId, user.id, preferenceRank, troopTypeId, null, null, 'FAIL_TROOP_QUOTA']
                            });
                        }
                        quotaCheckFailed = true;
                        continue;
                    }

                    updateColumn = 'assignedTroopTypeId';
                    updateValue = troopTypeId;

                    // Kvotanı həm simulasiya həm də real rejimində azalt
                    troopQuotas.set(troopTypeId, troopQuota - 1);
                }
                else if (stage === 'civil' &&
                         currentAssignment.assignedTroopTypeId === troopTypeId &&
                         currentAssignment.assignedCivilSpecialtyId === null) {
                    const civilQuota = civilQuotas.get(civilSpecialtyId) ?? -1;
                    if (civilQuota <= 0) {
                        if (!isSimulation) {
                            placementUpdateQueries.push({
                                sql: 'INSERT INTO allocation_decision_logs (runId, userId, preferenceRank, troopTypeId, civilSpecialtyId, militarySpecialtyId, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
                                params: [runId, user.id, preferenceRank, troopTypeId, civilSpecialtyId, null, 'FAIL_CIVIL_QUOTA']
                            });
                        }
                        quotaCheckFailed = true;
                        continue;
                    }

                    updateColumn = 'assignedCivilSpecialtyId';
                    updateValue = civilSpecialtyId;

                    // Kvotanı həm simulasiya həm də real rejimində azalt
                    civilQuotas.set(civilSpecialtyId, civilQuota - 1);
                }
                // --- 3) Hərbi ixtisas (yekun) mərhələsi ---
                else if (stage === 'military' &&
                         currentAssignment.assignedTroopTypeId === troopTypeId &&
                         currentAssignment.assignedCivilSpecialtyId === civilSpecialtyId &&
                         currentAssignment.assignedMilitarySpecialtyId === null) {

                    const militaryQuota = militaryQuotas.get(militarySpecialtyId) ?? -1;

                    if (militaryQuota <= 0) {
                        if (!isSimulation) {
                            placementUpdateQueries.push({
                                sql: 'INSERT INTO allocation_decision_logs (runId, userId, preferenceRank, troopTypeId, civilSpecialtyId, militarySpecialtyId, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
                                params: [runId, user.id, preferenceRank, troopTypeId, civilSpecialtyId, militarySpecialtyId, 'FAIL_MILITARY_QUOTA']
                            });
                        }
                        quotaCheckFailed = true;
                        continue;
                    }

                    // Uğurlu yerləşmə
                    updateColumn = 'assignedMilitarySpecialtyId';
                    updateValue = militarySpecialtyId;
                    isFinalPlaced = true;

                    // Kvotanı həm simulasiya həm də real rejimində azalt
                    militaryQuotas.set(militarySpecialtyId, militaryQuota - 1);

                    if (!isSimulation) {
                        placementUpdateQueries.push({
                            sql: 'INSERT INTO allocation_decision_logs (runId, userId, preferenceRank, troopTypeId, civilSpecialtyId, militarySpecialtyId, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
                            params: [runId, user.id, preferenceRank, troopTypeId, civilSpecialtyId, militarySpecialtyId, 'SUCCESS']
                        });

                        placementUpdateQueries.push({
                            sql: 'INSERT INTO allocation_results (runId, userId, score, status, placedRank, placedTroopTypeId, placedCivilSpecialtyId, placedMilitarySpecialtyId, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), placedRank = VALUES(placedRank), placedMilitarySpecialtyId = VALUES(placedMilitarySpecialtyId), reason = VALUES(reason)',
                            params: [runId, user.id, user.score, 'PLACED', preferenceRank, troopTypeId, civilSpecialtyId, militarySpecialtyId, null]
                        });
                    }

                    allocationResults.push({
                        userId: user.id, 
                        firstName: user.firstName,
                        lastName: user.lastName,
                        finCode: user.finCode,
                        score: user.score, 
                        status: 'PLACED', 
                        placedRank: preferenceRank, 
                        reason: null,
                        placedTroopTypeId: troopTypeId, 
                        placedCivilSpecialtyId: civilSpecialtyId, 
                        placedMilitarySpecialtyId: militarySpecialtyId
                    });
                }

                // --- Yerləşdirmənin Qeydə Alınması ---
                if (updateColumn && !quotaCheckFailed) {
                    if (!isSimulation) {
                        // A) assignments yenilə
                        placementUpdateQueries.push({
                            sql: `UPDATE users SET ${updateColumn} = ?, updatedAt = ? WHERE id = ?`,
                            params: [updateValue, new Date(), user.id]
                        });

                        // B) Troop/Civil mərhələsində allocation_results-a PARTIAL yaz
                        if (stage === 'troop' || stage === 'civil') {
                            const status = 'PLACED_PARTIAL';
                            const reason = `${stage.toUpperCase()} təyinatı tapıldı`;
                            const newTroopId = stage === 'troop' ? pref.troopTypeId : currentAssignment.assignedTroopTypeId;
                            const newCivilId = stage === 'civil' ? pref.civilSpecialtyId : currentAssignment.assignedCivilSpecialtyId;

                            placementUpdateQueries.push({
                                sql: 'INSERT INTO allocation_results (runId, userId, score, status, placedRank, placedTroopTypeId, placedCivilSpecialtyId, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), placedRank = VALUES(placedRank), placedTroopTypeId = VALUES(placedTroopTypeId), placedCivilSpecialtyId = VALUES(placedCivilSpecialtyId), reason = VALUES(reason)',
                                params: [runId, user.id, user.score, status, preferenceRank, newTroopId, newCivilId, reason]
                            });
                        }
                    }

                    // C) Simulyasiya nəticəsi (troop/civil mərhələləri üçün)
                    if (isSimulation && stage !== 'military') {
                        allocationResults.push({
                            userId: user.id, 
                            firstName: user.firstName,
                            lastName: user.lastName,
                            finCode: user.finCode,
                            score: user.score, 
                            status: 'PLACED_PARTIAL', 
                            placedRank: preferenceRank, 
                            reason: null,
                            placedTroopTypeId: stage === 'troop' ? pref.troopTypeId : currentAssignment.assignedTroopTypeId,
                            placedCivilSpecialtyId: stage === 'civil' ? pref.civilSpecialtyId : currentAssignment.assignedCivilSpecialtyId,
                            placedMilitarySpecialtyId: null
                        });
                    }

                    // Bu mərhələdə təyinat tapılıbsa artıq növbəti preference-ə keçməyə ehtiyac yoxdur
                    if (stage !== 'military' || isFinalPlaced) {
                        break;
                    }
                }
            }

            // Military mərhələsində heç yerə düşməyibsə
            if (!isFinalPlaced && stage === 'military') {
                const reason = 'Seçimlərinin heç biri mövcud kvotalara uyğun gəlmədi.';

                allocationResults.push({ 
                    userId: user.id, 
                    firstName: user.firstName,
                    lastName: user.lastName,
                    finCode: user.finCode,
                    score: user.score, 
                    status: 'NOT_PLACED', 
                    reason 
                });

                if (!isSimulation) {
                    placementUpdateQueries.push({
                        sql: 'INSERT INTO allocation_results (runId, userId, score, status, reason) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), reason = VALUES(reason)',
                        params: [runId, user.id, user.score, 'NOT_PLACED', reason]
                    });
                }
            }
        }

        // 9) Database əməliyyatları
        if (!isSimulation) {
            for (const query of placementUpdateQueries) {
                await conn.query(query.sql, query.params);
            }
            await conn.commit();
        }

        const finalResults = isSimulation ? allocationResults : undefined;
        const placedCount = allocationResults.filter(r => r.status && r.status.startsWith('PLACED')).length;
        const notPlacedCount = allocationResults.filter(r => r.status === 'NOT_PLACED').length;

        return res.json({
            success: true,
            message: `${stage === 'troop' ? 'Qoşun növü təyinatları' : stage === 'civil' ? 'İxtisas təyinatları' : 'Hərbi uçot təyinatları'} uğurla tamamlandı. ${stage === 'military' ? `Cəmi ${placedCount} kursant yerləşdirildi, ${notPlacedCount} kursant yerləşdirilmədi.` : ''}`,
            data: {
                mode: isSimulation ? 'simulation' : 'final',
                runId,
                placedCount,
                notPlacedCount,
                results: finalResults
            }
        });

    } catch (err) {
        if (!isSimulation) {
            try { await conn.rollback(); } catch (e) {}
        }
        console.error('run-allocation error:', err);
        let errorMessage = err.message || 'Yerləşdirmə zamanı kritik xəta baş verdi.';
        if (errorMessage.includes('Yerləşdirməyə namizəd kursant tapılmadı')) {
            errorMessage = 'Yerləşdirməyə namizəd kursant tapılmadı. Bütün kursantların balı daxil edilməyib və ya heç kim seçim etməyib.';
        }
        return res.status(500).json({ success: false, message: errorMessage });
    } finally {
        if (conn) conn.release();
    }
});





router.get('/allocation-results', authenticateToken, requirePermission('allocation.view'), async (req, res) => {
    try {
        const { troopTypeId, civilSpecialtyId, militarySpecialtyId, minScore, maxScore, status } = req.query;

        // Baza sorğusu
        let sql = `
            SELECT ar.*, u.finCode, u.pagonNo, u.firstName, u.lastName, u.fatherName,
                   tt.name AS troopTypeName,
                   cs.name AS civilSpecialtyName,
                   ms.name AS militarySpecialtyName
            FROM allocation_results ar
            JOIN users u ON u.id = ar.userId
            LEFT JOIN troop_types tt ON tt.id = ar.placedTroopTypeId
            LEFT JOIN civil_specialties cs ON cs.id = ar.placedCivilSpecialtyId
            LEFT JOIN military_specialties ms ON ms.id = ar.placedMilitarySpecialtyId
            WHERE (ar.userId, ar.createdAt) IN (
                SELECT userId, MAX(createdAt)
                FROM allocation_results
                GROUP BY userId
            )
        `;
        const params = [];

        // --- Filtrləri əlavə edirik
        if (status) { sql += ' AND ar.status = ?'; params.push(status); }
        if (troopTypeId) { sql += ' AND ar.placedTroopTypeId = ?'; params.push(troopTypeId); }
        if (civilSpecialtyId) { sql += ' AND ar.placedCivilSpecialtyId = ?'; params.push(civilSpecialtyId); }
        if (militarySpecialtyId) { sql += ' AND ar.placedMilitarySpecialtyId = ?'; params.push(militarySpecialtyId); }
        if (minScore) { sql += ' AND ar.score >= ?'; params.push(minScore); }
        if (maxScore) { sql += ' AND ar.score <= ?'; params.push(maxScore); }

        // --- Sonda bir dəfə sıralama
        sql += ' ORDER BY ar.score DESC';

        const [results] = await pool.query(sql, params);
        res.json({ success: true, data: results });
    } catch (error) {
        console.error('Get allocation results error:', error);
        res.status(500).json({ success: false, message: 'Nəticələr yüklənərkən xəta baş verdi' });
    }
});




// Eski kodu bu yeni kod bloğuyla değiştirin
// Yerləşdirmə nəticələrini sıfırla (allocation.run və ya users.update deyə ayrıca icazə - burada allocation.run istifadə edirik)
router.delete('/allocation-results', authenticateToken, requirePermission('allocation.run'), async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Yalnızca yerleştirme sonuçlarını ve loglarını sil
        await conn.query('TRUNCATE TABLE allocation_results');
        await conn.query('TRUNCATE TABLE allocation_decision_logs');

        // DİKKAT: users tablosundaki seçimleri sıfırlayan kısım burada kaldırıldı.

        await conn.commit();
        res.json({ success: true, message: 'Yerləşdirmə nəticələri uğurla sıfırlandı.' });
    } catch (err) {
        await conn.rollback();
        console.error('Reset allocation error:', err);
        res.status(500).json({ success: false, message: 'Nəticələr sıfırlanarkən xəta baş verdi.' });
    } finally {
        if (conn) conn.release();
    }
});



// Qoşun növünə görə istifadəçilər (users.view icazəsi tələb olunur)
router.get('/troop-types/:id/users', authenticateToken, requirePermission('users.view'), async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(parseInt(id))) {
            return res.status(400).json({ success: false, message: 'Yanlış qoşun növü ID' });
        }
        const [users] = await pool.execute(`
      SELECT 
        u.*, 
        ms.name AS militarySpecialtyName, 
        cs.name AS civilSpecialtyName,
        tt.name AS troopTypeName
      FROM users u
      LEFT JOIN military_specialties ms ON u.assignedMilitarySpecialtyId = ms.id
      LEFT JOIN civil_specialties cs ON u.assignedCivilSpecialtyId = cs.id
      LEFT JOIN troop_types tt ON u.assignedTroopTypeId = tt.id
      WHERE u.assignedTroopTypeId = ?
      ORDER BY u.createdAt DESC`, [parseInt(id)]);

        users.forEach(user => {
            user.militarySpecialty = { name: user.militarySpecialtyName };
            user.civilSpecialty = { name: user.civilSpecialtyName };
            user.troopType = { name: user.troopTypeName };
            delete user.militarySpecialtyName;
            delete user.civilSpecialtyName;
            delete user.troopTypeName;
        });
        res.json({ success: true, data: users });
    } catch (error) {
        console.error('Get users by troop type error:', error);
        res.status(500).json({ success: false, message: 'İstifadəçi məlumatları yüklənərkən xəta baş verdi' });
    }
});
// İstifadəçi seçimlərini sıfırlamaq (users.update icazəsi tələb olunur)
router.delete('/users/:id/preferences', authenticateToken, requirePermission('users.update'), async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const { id } = req.params;

        // Kullanıcının tercihleri tablosunu temizle
        await conn.query('DELETE FROM user_preferences WHERE userId = ?', [parseInt(id)]);

        // Kullanıcının hasSubmittedPreferences, atama bilgilerini və çap statusunu sıfırla
        await conn.query('UPDATE users SET hasSubmittedPreferences = 0, assignedTroopTypeId = NULL, assignedCivilSpecialtyId = NULL, assignedMilitarySpecialtyId = NULL, isPrinted = FALSE WHERE id = ?', [parseInt(id)]);

        await conn.commit();
        res.json({ success: true, message: 'İstifadəçinin seçimləri və çap statusu uğurla sıfırlandı' });
    } catch (error) {
        await conn.rollback();
        console.error('Reset user preferences error:', error);
        res.status(500).json({ success: false, message: 'Seçimlər sıfırlanarkən xəta baş verdi' });
    } finally {
        if (conn) conn.release();
    }
});




// YENİ ENDPOINT: Tək bir kursantın etirazını yoxlamaq üçün qərar qeydlərini gətirir
router.get('/users/:id/decision-logs', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const [logs] = await pool.query(`
            SELECT 
                adl.*,
                tt.name as troopTypeName,
                cs.name as civilSpecialtyName,
                ms.name as militarySpecialtyName
            FROM allocation_decision_logs adl
            LEFT JOIN troop_types tt ON tt.id = adl.troopTypeId
            LEFT JOIN civil_specialties cs ON cs.id = adl.civilSpecialtyId
            LEFT JOIN military_specialties ms ON ms.id = adl.militarySpecialtyId
            WHERE adl.userId = ?
            ORDER BY adl.preferenceRank ASC
        `, [id]);
        res.json({ success: true, data: logs });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Qərar qeydləri yüklənərkən xəta baş verdi.' });
    }
});

router.get('/validate-token', authenticateToken, async (req, res) => {
    try {
        // authenticateToken middleware-i tokeni yoxlayır.
        // Əgər bu nöqtəyə gəlinsə, token etibarlıdır.
        const userPermissions = await getUserPermissions(req.user.role);
        
        res.json({
            success: true,
            message: 'Token etibarlıdır',
            data: {
                id: req.user.id,
                username: req.user.username,
                role: req.user.role,
                permissions: Array.from(userPermissions)
            }
        });
    } catch (error) {
        console.error('Validate token error:', error);
        res.status(500).json({
            success: false,
            message: 'Token yoxlanılarkən xəta baş verdi'
        });
    }
});


router.get('/military-specialties', authenticateToken, requirePermission('specialties.view'), async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM military_specialties ORDER BY rating ASC, name ASC');
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: 'Server xətası' }); }
});
router.get('/military-specialties/:id/users', authenticateToken, requirePermission('users.view'), async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(parseInt(id))) {
            return res.status(400).json({ success: false, message: 'Yanlış ixtisas ID' });
        }
        const [users] = await pool.execute(`
      SELECT 
        users.*, 
        ms.name AS militarySpecialtyName, 
        cs.name AS civilSpecialtyName,
        tt.name as troopTypeName
      FROM users
      LEFT JOIN military_specialties ms ON users.assignedMilitarySpecialtyId = ms.id
      LEFT JOIN civil_specialties cs ON users.assignedCivilSpecialtyId = cs.id
      LEFT JOIN troop_types tt ON users.assignedTroopTypeId = tt.id
      WHERE users.assignedMilitarySpecialtyId = ?
      ORDER BY users.createdAt DESC`, [parseInt(id)]);

        users.forEach(user => {
            user.militarySpecialty = { name: user.militarySpecialtyName };
            user.civilSpecialty = { name: user.civilSpecialtyName };
            user.troopType = { name: user.troopTypeName };
            delete user.militarySpecialtyName;
            delete user.civilSpecialtyName;
            delete user.troopTypeName;
        });

        res.json({ success: true, data: users });
    } catch (error) {
        console.error('Get users by military specialty error:', error);
        res.status(500).json({
            success: false,
            message: 'İstifadəçi məlumatları yüklənərkən xəta baş verdi'
        });
    }
});

router.get('/pre-allocation-stats', authenticateToken, async (req, res) => {
    try {
        // DƏYİŞİKLİK: Yalnız seçim etmə şərtini saxlayırıq
        const [applicantCountRows] = await pool.query(
            'SELECT COUNT(*) as totalApplicants FROM users WHERE hasSubmittedPreferences = 1'
        );

        const baseQuery = `
            FROM user_preferences up
            JOIN users u ON u.id = up.userId
        `;

        // DƏYİŞİKLİK: Yalnız seçim etmə şərtini saxlayırıq
        const whereClause = `
            WHERE u.hasSubmittedPreferences = 1
        `;

        const [troopChoices] = await pool.query(`
            SELECT tt.name, COUNT(up.troopTypeId) as choiceCount
            ${baseQuery}
            JOIN troop_types tt ON tt.id = up.troopTypeId
            ${whereClause}
            GROUP BY up.troopTypeId, tt.name
            ORDER BY choiceCount DESC LIMIT 5
        `);

        const [civilChoices] = await pool.query(`
            SELECT cs.name, COUNT(up.civilSpecialtyId) as choiceCount
            ${baseQuery}
            JOIN civil_specialties cs ON cs.id = up.civilSpecialtyId
            ${whereClause}
            GROUP BY up.civilSpecialtyId, cs.name
            ORDER BY choiceCount DESC LIMIT 5
        `);

        const [militaryChoices] = await pool.query(`
            SELECT ms.name, COUNT(up.militarySpecialtyId) as choiceCount
            ${baseQuery}
            JOIN military_specialties ms ON ms.id = up.militarySpecialtyId
            ${whereClause}
            GROUP BY up.militarySpecialtyId, ms.name
            ORDER BY choiceCount DESC LIMIT 5
        `);

        res.json({
            success: true,
            data: {
                totalApplicants: applicantCountRows[0].totalApplicants || 0,
                troopChoices,
                civilChoices,
                militaryChoices
            }
        });

    } catch (error) {
        console.error('Get pre-allocation stats error:', error);
        res.status(500).json({ success: false, message: 'Statistikalar yüklənərkən xəta baş verdi.' });
    }
});
router.get('/civil-specialties/:id/users', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { troopTypeId } = req.query; // Query parametrini alırıq

        let sql = `
      SELECT 
        users.*, 
        ms.name AS militarySpecialtyName, 
        cs.name AS civilSpecialtyName,
        tt.name as troopTypeName
      FROM users
      LEFT JOIN military_specialties ms ON users.assignedMilitarySpecialtyId = ms.id
      LEFT JOIN civil_specialties cs ON users.assignedCivilSpecialtyId = cs.id
      LEFT JOIN troop_types tt ON users.assignedTroopTypeId = tt.id
      WHERE users.assignedCivilSpecialtyId = ?`;
        const params = [parseInt(id)];

        // troopTypeId varsa, filtri əlavə edin
        if (troopTypeId) {
            sql += ' AND users.assignedTroopTypeId = ?';
            params.push(parseInt(troopTypeId));
        }

        sql += ' ORDER BY users.createdAt DESC';

        const [users] = await pool.execute(sql, params);

        users.forEach(user => {
            user.militarySpecialty = { name: user.militarySpecialtyName };
            user.civilSpecialty = { name: user.civilSpecialtyName };
            user.troopType = { name: user.troopTypeName };
            delete user.militarySpecialtyName;
            delete user.civilSpecialtyName;
            delete user.troopTypeName;
        });

        res.json({ success: true, data: users });
    } catch (error) {
        console.error('Get users by civil specialty error:', error);
        res.status(500).json({
            success: false,
            message: 'İstifadəçi məlumatları yüklənərkən xəta baş verdi'
        });
    }
});

// ================= Additional CRUD for bachelor & UCOT specialties =================
// Bachelor specialties CRUD
router.get('/bachelor-specialties', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM bachelor_specialties ORDER BY name ASC');
        res.json({ success: true, data: rows });
    } catch (e) { res.status(500).json({ success: false, message: 'Bakalavr ixtisasları yüklənərkən xəta baş verdi' }); }
});

router.post('/bachelor-specialties', authenticateToken, [body('name').trim().notEmpty()], async (req, res) => {
    try {
        const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
        const name = req.body.name.trim();
        const [ex] = await pool.query('SELECT id FROM bachelor_specialties WHERE name = ? LIMIT 1', [name]);
        if (ex[0]) return res.status(400).json({ success: false, message: 'Bu ad artıq mövcuddur' });
        const now = new Date();
        const [ins] = await pool.query('INSERT INTO bachelor_specialties (name, isActive, createdAt, updatedAt) VALUES (?, TRUE, ?, ?)', [name, now, now]);
        const [row] = await pool.query('SELECT * FROM bachelor_specialties WHERE id = ?', [ins.insertId]);
        res.status(201).json({ success: true, data: row[0] });
    } catch (e) { res.status(500).json({ success: false, message: 'Bakalavr ixtisası əlavə edilərkən xəta baş verdi' }); }
});

router.put('/bachelor-specialties/:id', authenticateToken, [body('name').trim().notEmpty(), body('isActive').isBoolean()], async (req, res) => {
    try {
        const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
        const id = parseInt(req.params.id); const { name, isActive } = req.body;
        const [ex] = await pool.query('SELECT id FROM bachelor_specialties WHERE name = ? AND id != ? LIMIT 1', [name, id]);
        if (ex[0]) return res.status(400).json({ success: false, message: 'Bu ad artıq mövcuddur' });
        await pool.query('UPDATE bachelor_specialties SET name = ?, isActive = ?, updatedAt = ? WHERE id = ?', [name.trim(), !!isActive, new Date(), id]);
        const [row] = await pool.query('SELECT * FROM bachelor_specialties WHERE id = ?', [id]);
        if (!row[0]) return res.status(404).json({ success: false, message: 'Tapılmadı' });
        res.json({ success: true, data: row[0] });
    } catch (e) { res.status(500).json({ success: false, message: 'Bakalavr ixtisası yenilənərkən xəta baş verdi' }); }
});

router.delete('/bachelor-specialties/:id', authenticateToken, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const [cnt] = await pool.query('SELECT COUNT(*) AS cnt FROM users WHERE bachelorSpecialtyId = ?', [id]);
        if ((cnt[0]?.cnt || 0) > 0) return res.status(400).json({ success: false, message: 'Bu ixtisas istifadə olunduğu üçün silinə bilməz' });
        await pool.query('DELETE FROM bachelor_specialties WHERE id = ?', [id]);
        res.json({ success: true, message: 'Bakalavr ixtisası silindi' });
    } catch (e) { res.status(500).json({ success: false, message: 'Bakalavr ixtisası silinərkən xəta baş verdi' }); }
});

// Military UCOT specialties CRUD
router.get('/military-ucot-specialties', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM military_ucot_specialties ORDER BY name ASC');
        res.json({ success: true, data: rows });
    } catch (e) { res.status(500).json({ success: false, message: 'UCOT ixtisasları yüklənərkən xəta baş verdi' }); }
});

router.post('/military-ucot-specialties', authenticateToken, [body('name').trim().notEmpty()], async (req, res) => {
    try {
        const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
        const name = req.body.name.trim();
        const [ex] = await pool.query('SELECT id FROM military_ucot_specialties WHERE name = ? LIMIT 1', [name]);
        if (ex[0]) return res.status(400).json({ success: false, message: 'Bu ad artıq mövcuddur' });
        const now = new Date();
        const [ins] = await pool.query('INSERT INTO military_ucot_specialties (name, isActive, createdAt, updatedAt) VALUES (?, TRUE, ?, ?)', [name, now, now]);
        const [row] = await pool.query('SELECT * FROM military_ucot_specialties WHERE id = ?', [ins.insertId]);
        res.status(201).json({ success: true, data: row[0] });
    } catch (e) { res.status(500).json({ success: false, message: 'UCOT ixtisası əlavə edilərkən xəta baş verdi' }); }
});

router.put('/military-ucot-specialties/:id', authenticateToken, [body('name').trim().notEmpty(), body('isActive').isBoolean()], async (req, res) => {
    try {
        const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
        const id = parseInt(req.params.id); const { name, isActive } = req.body;
        const [ex] = await pool.query('SELECT id FROM military_ucot_specialties WHERE name = ? AND id != ? LIMIT 1', [name, id]);
        if (ex[0]) return res.status(400).json({ success: false, message: 'Bu ad artıq mövcuddur' });
        await pool.query('UPDATE military_ucot_specialties SET name = ?, isActive = ?, updatedAt = ? WHERE id = ?', [name.trim(), !!isActive, new Date(), id]);
        const [row] = await pool.query('SELECT * FROM military_ucot_specialties WHERE id = ?', [id]);
        if (!row[0]) return res.status(404).json({ success: false, message: 'Tapılmadı' });
        res.json({ success: true, data: row[0] });
    } catch (e) { res.status(500).json({ success: false, message: 'UCOT ixtisası yenilənərkən xəta baş verdi' }); }
});

router.delete('/military-ucot-specialties/:id', authenticateToken, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const [cnt] = await pool.query('SELECT COUNT(*) AS cnt FROM users WHERE militaryUcotSpecialtyId = ?', [id]);
        if ((cnt[0]?.cnt || 0) > 0) return res.status(400).json({ success: false, message: 'Bu ixtisas istifadə olunduğu üçün silinə bilməz' });
        await pool.query('DELETE FROM military_ucot_specialties WHERE id = ?', [id]);
        res.json({ success: true, message: 'UCOT ixtisası silindi' });
    } catch (e) { res.status(500).json({ success: false, message: 'UCOT ixtisası silinərkən xəta baş verdi' }); }
});


router.post('/reset-user-assignments', authenticateToken, async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Bütün kursant təyinatlarını sıfırla
        await conn.query(`
            UPDATE users SET 
                assignedTroopTypeId = NULL,
                assignedCivilSpecialtyId = NULL, 
                assignedMilitarySpecialtyId = NULL,
                updatedAt = ?
        `, [new Date()]);

        await conn.commit();

        res.json({
            success: true,
            message: 'Bütün kursant təyinatları uğurla sıfırlandı.'
        });
    } catch (error) {
        await conn.rollback();
        console.error('reset-user-assignments error:', error);
        res.status(500).json({
            success: false,
            message: 'Kursant təyinatları sıfırlanarkən xəta baş verdi.'
        });
    } finally {
        if (conn) conn.release();
    }
});

// İcazələri əldə etmək
router.get('/permissions', authenticateToken, async (req, res) => {
    try {
        const [permissionRows] = await pool.execute('SELECT * FROM permissions ORDER BY name');
        const [rolePermissionRows] = await pool.execute(`
            SELECT rp.role, rp.permission_name, p.description 
            FROM role_permissions rp
            JOIN permissions p ON rp.permission_name = p.name
            ORDER BY rp.role, rp.permission_name
        `);

        const rolePermissions = {};
        rolePermissionRows.forEach(row => {
            if (!rolePermissions[row.role]) {
                rolePermissions[row.role] = [];
            }
            rolePermissions[row.role].push({
                name: row.permission_name,
                description: row.description
            });
        });

        res.json({
            success: true,
            data: {
                allPermissions: permissionRows,
                rolePermissions: rolePermissions,
                userRole: req.user.role,
                userPermissions: Array.from(await getUserPermissions(req.user.role))
            }
        });
    } catch (error) {
        console.error('Get permissions error:', error);
        res.status(500).json({
            success: false,
            message: 'İcazələr yüklənərkən xəta baş verdi'
        });
    }
});

// Role permissions yeniləmək (yalnız super_admin)
router.put('/role-permissions/:role', authenticateToken, requirePermission('admins.update'), [
    body('permissions').isArray().withMessage('Permissions array olmalıdır')
], async (req, res) => {
    const conn = await pool.getConnection();
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation xətaları',
                errors: errors.array()
            });
        }

        const { role } = req.params;
        const { permissions } = req.body;

        if (!['super_admin', 'viewer', 'admin'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Yanlış role'
            });
        }

        await conn.beginTransaction();

        // Köhnə icazələri sil
        await conn.execute('DELETE FROM role_permissions WHERE role = ?', [role]);

        // Yeni icazələri əlavə et
        for (const permission of permissions) {
            await conn.execute(
                'INSERT INTO role_permissions (role, permission_name) VALUES (?, ?)',
                [role, permission]
            );
        }

        await conn.commit();

        // Cache-i təmizlə
        const { clearPermissionsCache } = require('../middleware/permissions');
        clearPermissionsCache();

        res.json({
            success: true,
            message: `${role} rolunun icazələri yeniləndi`
        });

    } catch (error) {
        await conn.rollback();
        console.error('Update role permissions error:', error);
        res.status(500).json({
            success: false,
            message: 'İcazələr yenilənərkən xəta baş verdi'
        });
    } finally {
        if (conn) conn.release();
    }
});

// Mövcud rolları almaq
router.get('/roles', authenticateToken, requirePermission('admins.view'), async (req, res) => {
    try {
        // Database-dən enum dəyərlərini al
        const [rows] = await pool.execute(`
            SELECT COLUMN_TYPE 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'admins' 
            AND COLUMN_NAME = 'role'
        `, [process.env.DB_NAME || 'mmu']);
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role enum məlumatı tapılmadı'
            });
        }
        
        const columnType = rows[0].COLUMN_TYPE;
        // enum('super_admin','viewer','admin') formatından rolları çıxar
        const roleMatches = columnType.match(/enum\((.*)\)/);
        if (!roleMatches) {
            return res.status(500).json({
                success: false,
                message: 'Role enum formatı tanınmadı'
            });
        }
        
        // Apostrofu çıxarıb array yarat
        const roles = roleMatches[1]
            .split(',')
            .map(role => role.trim().replace(/'/g, ''));
        
        res.json({
            success: true,
            data: roles
        });
    } catch (error) {
        console.error('Error fetching roles:', error);
        res.status(500).json({
            success: false,
            message: 'Rollar yüklənərkən xəta baş verdi'
        });
    }
});

// Seçim prioritet statistikaları (Yeni endpoint)
router.get('/preference-statistics', authenticateToken, requirePermission('statistics.view'), async (req, res) => {
    try {
        // Allocation results-dan yerləşdirilmiş istifadəçilərin məlumatlarını götürürük
        const [results] = await pool.query(`
            SELECT 
                ar.userId,
                ar.placedRank,
                ar.score,
                u.finCode,
                u.firstName,
                u.lastName,
                tt.name as troopTypeName,
                cs.name as civilSpecialtyName,
                ms.name as militarySpecialtyName
            FROM allocation_results ar
            JOIN users u ON u.id = ar.userId
            LEFT JOIN troop_types tt ON tt.id = ar.placedTroopTypeId
            LEFT JOIN civil_specialties cs ON cs.id = ar.placedCivilSpecialtyId
            LEFT JOIN military_specialties ms ON ms.id = ar.placedMilitarySpecialtyId
            WHERE ar.status LIKE 'PLACED%' 
            AND ar.placedRank IS NOT NULL
            AND (ar.userId, ar.createdAt) IN (
                SELECT userId, MAX(createdAt)
                FROM allocation_results
                WHERE status LIKE 'PLACED%'
                GROUP BY userId
            )
            ORDER BY ar.placedRank ASC, ar.score DESC
        `);

        // Neçənci seçimlərinə görə qruplaşdırma
        const rankGroups = {};
        results.forEach(result => {
            const rank = result.placedRank;
            if (!rankGroups[rank]) {
                rankGroups[rank] = {
                    rank: rank,
                    count: 0,
                    users: []
                };
            }
            rankGroups[rank].count++;
            rankGroups[rank].users.push({
                userId: result.userId,
                finCode: result.finCode,
                firstName: result.firstName,
                lastName: result.lastName,
                score: result.score,
                troopTypeName: result.troopTypeName,
                civilSpecialtyName: result.civilSpecialtyName,
                militarySpecialtyName: result.militarySpecialtyName
            });
        });

        // Array-ə çevirib sıralayırıq
        const statsArray = Object.values(rankGroups).sort((a, b) => a.rank - b.rank);
        
        // Faiz hesablayırıq
        const totalPlaced = results.length;
        statsArray.forEach(stat => {
            stat.percentage = totalPlaced > 0 ? ((stat.count / totalPlaced) * 100).toFixed(1) : 0;
        });

        // Əlavə statistikalar
        const summaryStats = {
            totalPlaced: totalPlaced,
            top3Choices: statsArray.filter(s => s.rank <= 3).reduce((sum, s) => sum + s.count, 0),
            top5Choices: statsArray.filter(s => s.rank <= 5).reduce((sum, s) => sum + s.count, 0),
            top10Choices: statsArray.filter(s => s.rank <= 10).reduce((sum, s) => sum + s.count, 0),
            midRange: statsArray.filter(s => s.rank >= 4 && s.rank <= 20).reduce((sum, s) => sum + s.count, 0),
            highRank: statsArray.filter(s => s.rank > 20).reduce((sum, s) => sum + s.count, 0),
            maxRank: statsArray.length > 0 ? Math.max(...statsArray.map(s => s.rank)) : 0
        };

        res.json({
            success: true,
            data: {
                rankDistribution: statsArray,
                summary: summaryStats
            }
        });

    } catch (error) {
        console.error('Get preference statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Seçim statistikaları yüklənərkən xəta baş verdi'
        });
    }
});

// Çap edilməyən materialları bildirən endpoint
router.get('/unprinted-materials', authenticateToken, requirePermission('users.view'), async (req, res) => {
    try {
        // Əvvəlcə isPrinted sütununun mövcudluğunu yoxla və əlavə et
        try {
            await pool.execute('ALTER TABLE users ADD COLUMN IF NOT EXISTS isPrinted BOOLEAN DEFAULT FALSE');
        } catch (alterError) {
            console.log('isPrinted sütunu artıq mövcuddur və ya əlavə edilə bilmədi:', alterError.message);
        }
        
        // Seçim edib lakin yerləşdirilməyən və çap edilməyən istifadəçiləri tap
        const [unprintedUsers] = await pool.execute(`
            SELECT 
                u.id, u.pagonNo, u.finCode, u.firstName, u.lastName, u.fatherName,
                u.hasSubmittedPreferences, u.createdAt, u.isPrinted,
                tt.name AS assignedTroopTypeName,
                ams.name AS assignedMilitarySpecialtyName, 
                acs.name AS assignedCivilSpecialtyName
            FROM users u
            LEFT JOIN troop_types tt ON tt.id = u.assignedTroopTypeId
            LEFT JOIN civil_specialties acs ON u.assignedCivilSpecialtyId = acs.id
            LEFT JOIN military_specialties ams ON u.assignedMilitarySpecialtyId = ams.id
            WHERE u.hasSubmittedPreferences = 1
            AND u.assignedTroopTypeId IS NULL
            AND (u.isPrinted = FALSE OR u.isPrinted IS NULL)
            ORDER BY u.lastName ASC, u.firstName ASC
        `);

        // Çap edilməyən materialların sayını hesabla
        const unprintedCount = unprintedUsers.length;

        res.json({
            success: true,
            data: {
                unprintedUsers,
                unprintedCount,
                message: unprintedCount > 0 
                    ? `${unprintedCount} kursantın materialı çap edilməyib` 
                    : 'Bütün kursantların materialları çap edilib'
            }
        });

    } catch (error) {
        console.error('Get unprinted materials error:', error);
        res.status(500).json({
            success: false,
            message: 'Çap edilməyən materiallar yüklənərkən xəta baş verdi'
        });
    }
});

// Material çap statusunu yeniləyən endpoint
router.post('/mark-material-printed/:userId', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        
        // İstifadəçinin mövcudluğunu yoxla
        const [userRows] = await pool.execute('SELECT id FROM users WHERE id = ?', [userId]);
        if (userRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'İstifadəçi tapılmadı'
            });
        }
        
        // Əvvəlcə isPrinted sütununun mövcudluğunu yoxla və əlavə et
        try {
            await pool.execute('ALTER TABLE users ADD COLUMN IF NOT EXISTS isPrinted BOOLEAN DEFAULT FALSE');
            console.log('isPrinted sütunu əlavə edildi və ya artıq mövcuddur');
        } catch (alterError) {
            console.log('isPrinted sütunu əlavə edilə bilmədi:', alterError.message);
        }
        
        // isPrinted statusunu true olaraq yenilə
        const [updateResult] = await pool.execute('UPDATE users SET isPrinted = TRUE WHERE id = ?', [userId]);
        console.log('Update result:', updateResult);
        
        // Yenilənmiş istifadəçi məlumatlarını yoxla
        const [updatedUser] = await pool.execute('SELECT id, firstName, lastName, isPrinted FROM users WHERE id = ?', [userId]);
        console.log('Updated user:', updatedUser[0]);
        
        res.json({
            success: true,
            message: 'Material çap statusu yeniləndi'
        });

    } catch (error) {
        console.error('Mark material printed error:', error);
        res.status(500).json({
            success: false,
            message: 'Material çap statusu yenilənərkən xəta baş verdi',
            error: error.message
        });
    }
});



module.exports = router;
