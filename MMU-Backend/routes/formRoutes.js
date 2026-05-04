const express = require('express');
const pool = require('../db'); // db.js faylını import edin
const router = express.Router();
const { body, check, validationResult } = require('express-validator');

/**
 * @swagger
 * /forms/check-status:
 *   post:
 *     summary: Kursantın form vəziyyətini yoxla
 *     tags: [Forms]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ userId ]
 *             properties:
 *               userId: { type: integer }
 *     responses:
 *       200:
 *         description: Cari mərhələ və tamamlanma vəziyyəti
 */
router.post('/check-status', [
  check('userId').notEmpty().isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success:false, message:'Validation xətaları', errors: errors.array() });
  const { userId } = req.body;
  try {
    const [userRows] = await pool.query(`
      SELECT u.*, tt.name AS troopTypeName, bs.name AS bachelorSpecialtyName, us.name AS militaryUcotSpecialtyName,
             ms.name AS militarySpecialtyName, cs.name AS civilSpecialtyName
      FROM users u
      LEFT JOIN troop_types tt ON tt.id = u.troopTypeId
      LEFT JOIN bachelor_specialties bs ON bs.id = u.bachelorSpecialtyId
      LEFT JOIN military_ucot_specialties us ON us.id = u.militaryUcotSpecialtyId
      LEFT JOIN military_specialties ms ON ms.id = u.militarySpecialtyId
      LEFT JOIN civil_specialties cs ON cs.id = u.civilSpecialtyId
      WHERE u.id = ?
    `, [userId]);
    const user = userRows[0];
    if (!user) return res.status(404).json({ success:false, message:'İstifadəçi tapılmadı' });

    // İstifadəçinin bütün seçimlərini əldə et
    const [preferencesRows] = await pool.query(`
        SELECT up.*, cs.name AS civilSpecialtyName, ms.name AS militarySpecialtyName
        FROM user_preferences up
        LEFT JOIN civil_specialties cs ON cs.id = up.civilSpecialtyId
        LEFT JOIN military_specialties ms ON ms.id = up.militarySpecialtyId
        WHERE up.userId = ?
        ORDER BY up.preferenceRank ASC
    `, [userId]);

    let stage = 'selectTroopType';
    if (user.troopTypeId) stage = 'rankPreferences';
    const isSelectionComplete = !!user.assignedMilitarySpecialtyId;

    // İstifadəçi obyektinə seçimləri əlavə et
    user.preferences = preferencesRows;

    return res.json({ success:true, data: { stage, isSelectionComplete, user } });
  } catch (e) {
    console.error('check-status error:', e);
    return res.status(500).json({ success:false, message:'Server xətası baş verdi' });
  }
});

/**
 * @swagger
 * /forms/submit:
 *   post:
 *     summary: Kursant seçimlərini (prioritetlə) yadda saxla
 *     tags: [Forms]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ userId, troopTypeId, preferences ]
 *             properties:
 *               userId: { type: integer }
 *               troopTypeId: { type: integer }
 *               preferences:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [ civilSpecialtyId, militarySpecialtyId, rank ]
 *                   properties:
 *                     civilSpecialtyId: { type: integer }
 *                     militarySpecialtyId: { type: integer }
 *                     rank: { type: integer, minimum: 1 }
 *     responses:
 *       200:
 *         description: Seçimlər yadda saxlandı
 */
router.post('/submit', [
    check('userId').notEmpty().isInt({ min: 1 }).withMessage('İstifadəçi ID-si boş və ya səhv ola bilməz'),
    check('preferences').isArray({ min: 1 }).withMessage('preferences array vacibdir'),
    check('preferences.*.troopTypeId').isInt({ min: 1 }).withMessage('troopTypeId düzgün deyil'), // YENİ
    check('preferences.*.civilSpecialtyId').isInt({ min: 1 }).withMessage('civilSpecialtyId düzgün deyil'),
    check('preferences.*.militarySpecialtyId').isInt({ min: 1 }).withMessage('militarySpecialtyId düzgün deyil'),
    check('preferences.*.rank').isInt({ min: 1 }).withMessage('rank düzgün deyil')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation xətaları', errors: errors.array() });
    }
    
    // troopTypeId-i preference obyektinin içindən götürürük
    const { userId, preferences } = req.body;
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const [uRows] = await conn.query('SELECT assignedMilitarySpecialtyId FROM users WHERE id = ?', [userId]);
        if (uRows.length === 0) {
            await conn.rollback();
            return res.status(404).json({ success: false, message: 'İstifadəçi tapılmadı' });
        }
        if (uRows[0].assignedMilitarySpecialtyId) {
            await conn.rollback();
            return res.status(403).json({ success: false, message: 'Artıq təyin olunub, dəyişdirmək olmaz' });
        }

        // Köhnə seçimləri silirik
        await conn.query('DELETE FROM user_preferences WHERE userId = ?', [userId]);
        
        // DÜZƏLİŞ: 'preferences' massivindəki hər bir obyektdən troopTypeId-ni götürürük
        const values = preferences.map(p => [userId, p.troopTypeId, p.civilSpecialtyId, p.militarySpecialtyId, p.rank]);
        
        // DÜZƏLİŞ: INSERT sorğusuna 'troopTypeId' sütununu əlavə edirik
        await conn.query('INSERT INTO user_preferences (userId, troopTypeId, civilSpecialtyId, militarySpecialtyId, preferenceRank) VALUES ?', [values]);

        // Kursantın seçim etdiyini qeyd edirik
        await conn.query('UPDATE users SET hasSubmittedPreferences = 1 WHERE id = ?', [userId]);

        await conn.commit();
        return res.json({ success: true, message: 'Seçimlər yadda saxlanıldı' });

    } catch (error) {
        await conn.rollback();
        console.error('Preferences submit error:', error);
        return res.status(500).json({ success: false, message: 'Server xətası baş verdi' });
    } finally {
        if (conn) conn.release();
    }
});

/**
 * @swagger
 * /forms/military-specialties:
 *   get:
 *     summary: Hərbi ixtisasları əldə etmək
 *     description: Bütün aktiv hərbi ixtisasları qaytarır
 *     tags: [Forms]
 *     responses:
 *       200:
 *         description: Hərbi ixtisaslar uğurla yükləndi
 *       500:
 *         description: Server xətası
 */
router.get('/military-specialties', async (req, res) => {
  try {
    const [militarySpecialties] = await pool.execute(
      'SELECT * FROM military_specialties WHERE isActive = true ORDER BY name ASC'
    );
    res.json({ success: true, data: militarySpecialties });
  } catch (error) {
    console.error('Military specialties error:', error);
    res.status(500).json({ success: false, message: 'Hərbi ixtisaslar yüklənərkən xəta baş verdi' });
  }
});

/**
 * @swagger
 * /forms/specialties/{troopTypeId}:
 *   get:
 *     summary: Verilmiş qoşun növü üçün Orta ixtisas təhsili üzrə ixtisaslar və uyğun hərbi ixtisaslar
 *     tags: [Forms]
 *     parameters:
 *       - in: path
 *         name: troopTypeId
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: mode
 *         schema: { type: string, enum: [list, tree] }
 *         description: tree olduqda Cascader üçün { value,label,children } strukturunda qaytarır
 *     responses:
 *       200:
 *         description: Qruplaşdırılmış mülki ixtisaslar və onların uyğun hərbi ixtisasları
 */
// Yeni asılılıq cədvəlinə uyğun: verilən qoşun növü üçün mülki və hərbi ixtisaslar
router.get('/specialties/:troopTypeId', async (req, res) => {
  try {
    const troopTypeId = parseInt(req.params.troopTypeId);
    if (Number.isNaN(troopTypeId)) return res.status(400).json({ success: false, message: 'troopTypeId düzgün deyil' });
    const [rows] = await pool.query(`
      SELECT sd.civilSpecialtyId, cs.name AS civilName, sd.militarySpecialtyId, ms.name AS militaryName
      FROM specialty_dependencies sd
      JOIN civil_specialties cs ON cs.id = sd.civilSpecialtyId AND cs.isActive = 1
      JOIN military_specialties ms ON ms.id = sd.militarySpecialtyId AND ms.isActive = 1
      WHERE sd.troopTypeId = ?
      ORDER BY cs.name ASC, ms.name ASC
    `, [troopTypeId]);
    // Group by civil
    const grouped = {};
    for (const r of rows) {
      if (!grouped[r.civilSpecialtyId]) grouped[r.civilSpecialtyId] = { id: r.civilSpecialtyId, name: r.civilName, label: r.civilName, value: r.civilSpecialtyId, military: [] };
      grouped[r.civilSpecialtyId].military.push({ id: r.militarySpecialtyId, name: r.militaryName, label: r.militaryName, value: r.militarySpecialtyId });
    }
    const data = Object.values(grouped);
    // Optional tree mode for Cascader components: ?mode=tree
    if ((req.query.mode || '').toString().toLowerCase() === 'tree') {
      const tree = data.map(c => ({ value: c.value, label: c.label, children: c.military.map(m => ({ value: m.value, label: m.label })) }));
      return res.json({ success: true, data: tree });
    }
    res.json({ success: true, data });
  } catch (error) {
    console.error('Specialties by troop error:', error);
    res.status(500).json({ success: false, message: 'İxtisaslar yüklənərkən xəta baş verdi' });
  }
});

/**
 * @swagger
 * /forms/troop-types:
 *   get:
 *     summary: Aktiv qoşun növlərini əldə et
 *     tags: [Forms]
 *     responses:
 *       200:
 *         description: Qoşun növləri siyahısı
 */
router.get('/troop-types', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, isActive, quota FROM troop_types WHERE isActive = 1 ORDER BY name ASC');
    return res.json({ success: true, data: rows });
  } catch (e) {
    console.error('troop-types error:', e);
    return res.status(500).json({ success:false, message:'Qoşun növləri yüklənərkən xəta baş verdi' });
  }
});

/**
 * @swagger
 * /forms/identify-user:
 *   post:
 *     summary: Kursantı tanı (FIN və ya Pagon ilə)
 *     tags: [Forms]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               finCode: { type: string }
 *               pagonNo: { type: string }
 *             anyOf:
 *               - required: [ finCode ]
 *               - required: [ pagonNo ]
 *     responses:
 *       200:
 *         description: İstifadəçi tapıldı
 */
router.post('/identify-user', [
  body('finCode').optional().isString().trim(),
  body('pagonNo').optional().isString().trim()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success:false, message:'Validation xətaları', errors: errors.array() });
  
  let { finCode, pagonNo } = req.body;
  finCode = typeof finCode === 'string' ? finCode.trim().toUpperCase() : undefined;
  pagonNo = typeof pagonNo === 'string' ? pagonNo.trim() : undefined;

  if (!finCode && !pagonNo) return res.status(400).json({ success:false, message:'finCode və ya pagonNo göndərilməlidir' });

  try {
    // DÜZƏLİŞ: hasSubmittedPreferences sütununu da sorğuya əlavə et
    const sql = 'SELECT id, finCode, pagonNo, firstName, lastName, fatherName, college, score, troopTypeId, hasSubmittedPreferences FROM users WHERE finCode = ? AND pagonNo = ? LIMIT 1';
    const params = [finCode, pagonNo];
    
    const [rows] = await pool.query(sql, params);
    const user = rows[0];

    if (!user) return res.status(404).json({ success:false, message:'İstifadəçi tapılmadı' });
    
    // DÜZƏLİŞ: İstifadəçinin artıq seçim edib-etmədiyini yoxla
    if (user.hasSubmittedPreferences) {
        return res.status(403).json({ success: false, message: 'Bu FİN kod ilə artıq seçim edilib.' });
    }

    return res.json({ success:true, data: user });
  } catch (e) {
    console.error('identify-user error:', e);
    return res.status(500).json({ success:false, message:'Server xətası baş verdi' });
  }
});

/**
 * @swagger
 * /forms/filtered-specialties:
 *   get:
 *     summary: Seçilən qoşun növü və mülki ixtisasa görə uyğun hərbi ixtisasları qaytar
 *     tags: [Forms]
 *     parameters:
 *       - in: query
 *         name: troopType
 *         schema: { type: integer }
 *         required: true
 *       - in: query
 *         name: dependency
 *         schema: { type: integer }
 *         description: civilSpecialtyId
 *         required: true
 *     responses:
 *       200:
 *         description: Uyğun hərbi ixtisaslar
 */
router.get('/filtered-specialties', async (req, res) => {
  try {
    const troopType = parseInt(req.query.troopType);
    const dependency = parseInt(req.query.dependency);
    if (!troopType || !dependency) {
      return res.status(400).json({ success:false, message: 'troopType və dependency tələb olunur' });
    }
    // Validate that such dependency exists for troopType
    const [deps] = await pool.query(
      `SELECT sd.militarySpecialtyId, ms.name
       FROM specialty_dependencies sd
       JOIN military_specialties ms ON ms.id = sd.militarySpecialtyId AND ms.isActive = 1
       WHERE sd.troopTypeId = ? AND sd.civilSpecialtyId = ?
       ORDER BY ms.name ASC`, [troopType, dependency]
    );
    return res.json({ success:true, data: deps.map(d => ({ id: d.militarySpecialtyId, name: d.name, value: d.militarySpecialtyId, label: d.name })) });
  } catch (error) {
    console.error('filtered-specialties error:', error);
    return res.status(500).json({ success:false, message: 'Server xətası baş verdi' });
  }
});

/**
 * @swagger
 * /forms/dependencies:
 *   get:
 *     summary: Aktiv asılılıqların (qoşun → mülki → hərbi) siyahısı
 *     tags: [Forms]
 *     parameters:
 *       - in: query
 *         name: troopTypeId
 *         schema: { type: integer }
 *       - in: query
 *         name: civilSpecialtyId
 *         schema: { type: integer }
 *       - in: query
 *         name: militarySpecialtyId
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Asılılıqlar siyahısı
 */
router.get('/dependencies', async (req, res) => {
  try {
    const troopTypeId = req.query.troopTypeId ? parseInt(req.query.troopTypeId) : undefined;
    const civilSpecialtyId = req.query.civilSpecialtyId ? parseInt(req.query.civilSpecialtyId) : undefined;
    const militarySpecialtyId = req.query.militarySpecialtyId ? parseInt(req.query.militarySpecialtyId) : undefined;

    let sql = `
      SELECT sd.id, sd.troopTypeId, sd.civilSpecialtyId, sd.militarySpecialtyId,
             tt.name AS troopTypeName, cs.name AS civilSpecialtyName, ms.name AS militarySpecialtyName
      FROM specialty_dependencies sd
      JOIN troop_types tt ON tt.id = sd.troopTypeId AND tt.isActive = 1
      JOIN civil_specialties cs ON cs.id = sd.civilSpecialtyId AND cs.isActive = 1
      JOIN military_specialties ms ON ms.id = sd.militarySpecialtyId AND ms.isActive = 1
      WHERE 1=1`;
    const params = [];
    if (Number.isInteger(troopTypeId)) { sql += ' AND sd.troopTypeId = ?'; params.push(troopTypeId); }
    if (Number.isInteger(civilSpecialtyId)) { sql += ' AND sd.civilSpecialtyId = ?'; params.push(civilSpecialtyId); }
    if (Number.isInteger(militarySpecialtyId)) { sql += ' AND sd.militarySpecialtyId = ?'; params.push(militarySpecialtyId); }
    sql += ' ORDER BY tt.name ASC, cs.name ASC, ms.name ASC';

    const [rows] = await pool.query(sql, params);
    const data = rows.map(r => ({
      id: r.id,
      name: r.civilSpecialtyName, // ChoiceBuilderStep bu sahəni gözləyir
      troopTypeId: r.troopTypeId,
      civilSpecialtyId: r.civilSpecialtyId,
      militarySpecialtyId: r.militarySpecialtyId,
      troopTypeName: r.troopTypeName,
      civilSpecialtyName: r.civilSpecialtyName,
      militarySpecialtyName: r.militarySpecialtyName
    }));
    return res.json({ success:true, data });
  } catch (error) {
    console.error('forms/dependencies error:', error);
    return res.status(500).json({ success:false, message:'Server xətası baş verdi' });
  }
});
module.exports = router;