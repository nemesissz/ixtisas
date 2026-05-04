const pool = require('../db');

// Helper to check if a column exists
async function columnExists(table, column) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0].cnt > 0;
}

// Helper to check if a table exists
async function tableExists(table) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [table]
  );
  return rows[0].cnt > 0;
}

async function ensureTroopTypesTable() {
  const exists = await tableExists('troop_types');
  if (!exists) {
    await pool.query(`
      CREATE TABLE troop_types (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(200) NOT NULL UNIQUE,
        isActive BOOLEAN NOT NULL DEFAULT TRUE,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }
  // Ensure isActive column exists on older deployments
  const hasIsActive = await columnExists('troop_types', 'isActive');
  if (!hasIsActive) {
    await pool.query('ALTER TABLE troop_types ADD COLUMN isActive BOOLEAN NOT NULL DEFAULT TRUE');
  }
}

async function ensureUsersColumns() {
  const alters = [];
  if (!(await columnExists('users', 'college'))) {
    alters.push('ADD COLUMN college VARCHAR(255) NULL');
  }
  if (!(await columnExists('users', 'score'))) {
    alters.push('ADD COLUMN score DECIMAL(10,2) NULL');
  }
  if (!(await columnExists('users', 'troopTypeId'))) {
    alters.push('ADD COLUMN troopTypeId INT NULL');
  }
  if (!(await columnExists('users', 'assignedMilitarySpecialtyId'))) {
    alters.push('ADD COLUMN assignedMilitarySpecialtyId INT NULL');
  }
  if (!(await columnExists('users', 'bachelorSpecialtyId'))) {
    alters.push('ADD COLUMN bachelorSpecialtyId INT NULL');
  }
  if (!(await columnExists('users', 'militaryUcotSpecialtyId'))) {
    alters.push('ADD COLUMN militaryUcotSpecialtyId INT NULL');
  }
  if (!(await columnExists('users', 'isPrinted'))) {
    alters.push('ADD COLUMN isPrinted BOOLEAN DEFAULT FALSE');
  }

  if (alters.length) {
    const sql = `ALTER TABLE users ${alters.join(', ')};`;
    await pool.query(sql);
  }

  // Add index for troopTypeId if missing
  try {
    await pool.query('CREATE INDEX idx_users_troopTypeId ON users (troopTypeId)');
  } catch (e) {
    // ignore if exists
  }
  try { await pool.query('CREATE INDEX idx_users_assignedMilitarySpecialtyId ON users (assignedMilitarySpecialtyId)'); } catch (e) {}
  try {
    await pool.query('CREATE INDEX idx_users_bachelorSpecialtyId ON users (bachelorSpecialtyId)');
  } catch (e) {}
  try {
    await pool.query('CREATE INDEX idx_users_militaryUcotSpecialtyId ON users (militaryUcotSpecialtyId)');
  } catch (e) {}

  // Try to add FK constraint safely (ignore if already exists or fails)
  try {
    await pool.query(
      'ALTER TABLE users ADD CONSTRAINT fk_users_troopTypeId FOREIGN KEY (troopTypeId) REFERENCES troop_types(id) ON DELETE SET NULL ON UPDATE CASCADE'
    );
  } catch (e) {
    // ignore
  }
  try {
    await pool.query(
      'ALTER TABLE users ADD CONSTRAINT fk_users_assignedMilitarySpecialtyId FOREIGN KEY (assignedMilitarySpecialtyId) REFERENCES military_specialties(id) ON DELETE SET NULL ON UPDATE CASCADE'
    );
  } catch (e) {}
}

async function initDatabase() {
  // First, minimal DB ping
  try {
    await pool.query('SELECT 1');
    console.log('Database connection check: OK');
  } catch (err) {
    console.error('Database connection check failed:', err.message);
    // Continue; do not throw to allow server to start
  }

  // Create table then ensure user columns
  await ensureTroopTypesTable();
  // Ensure quotas on troop_types
  try {
    const hasQuotaTT = await columnExists('troop_types', 'quota');
    if (!hasQuotaTT) {
      await pool.query('ALTER TABLE troop_types ADD COLUMN quota INT NOT NULL DEFAULT 0');
      await pool.query('CREATE INDEX idx_troop_types_quota ON troop_types (quota)');
    }
  } catch (e) {}

  // Ensure quotas and rating on specialties
  try {
    const hasQuotaMS = await columnExists('military_specialties', 'quota');
    if (!hasQuotaMS) await pool.query('ALTER TABLE military_specialties ADD COLUMN quota INT NOT NULL DEFAULT 0');
  } catch (e) {}
  try {
    const hasRatingMS = await columnExists('military_specialties', 'rating');
    if (!hasRatingMS) await pool.query('ALTER TABLE military_specialties ADD COLUMN rating INT NULL');
  } catch (e) {}
  try {
    const hasQuotaCS = await columnExists('civil_specialties', 'quota');
    if (!hasQuotaCS) await pool.query('ALTER TABLE civil_specialties ADD COLUMN quota INT NOT NULL DEFAULT 0');
  } catch (e) {}
  // Create bachelor_specialties table
  const hasBachelor = await tableExists('bachelor_specialties');
  if (!hasBachelor) {
    await pool.query(`
      CREATE TABLE bachelor_specialties (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        isActive BOOLEAN NOT NULL DEFAULT TRUE,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }
  // Create military_ucot_specialties table
  const hasUcot = await tableExists('military_ucot_specialties');
  if (!hasUcot) {
    await pool.query(`
      CREATE TABLE military_ucot_specialties (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        isActive BOOLEAN NOT NULL DEFAULT TRUE,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }
  await ensureUsersColumns();
  // Add FKs for bachelor and ucot specialties
  try {
    await pool.query(
      'ALTER TABLE users ADD CONSTRAINT fk_users_bachelorSpecialtyId FOREIGN KEY (bachelorSpecialtyId) REFERENCES bachelor_specialties(id) ON DELETE SET NULL ON UPDATE CASCADE'
    );
  } catch (e) {}
  try {
    await pool.query(
      'ALTER TABLE users ADD CONSTRAINT fk_users_militaryUcotSpecialtyId FOREIGN KEY (militaryUcotSpecialtyId) REFERENCES military_ucot_specialties(id) ON DELETE SET NULL ON UPDATE CASCADE'
    );
  } catch (e) {}

  // Create specialty_dependencies table
  if (!(await tableExists('specialty_dependencies'))) {
    await pool.query(`
      CREATE TABLE specialty_dependencies (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        troopTypeId INT NOT NULL,
        civilSpecialtyId INT NOT NULL,
        militarySpecialtyId INT NOT NULL,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_dep (troopTypeId, civilSpecialtyId, militarySpecialtyId),
        INDEX idx_dep_troop (troopTypeId),
        INDEX idx_dep_civil (civilSpecialtyId),
        INDEX idx_dep_military (militarySpecialtyId),
        CONSTRAINT fk_dep_troop FOREIGN KEY (troopTypeId) REFERENCES troop_types(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_dep_civil FOREIGN KEY (civilSpecialtyId) REFERENCES civil_specialties(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_dep_military FOREIGN KEY (militarySpecialtyId) REFERENCES military_specialties(id) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  // Create user_preferences table
  if (!(await tableExists('user_preferences'))) {
    await pool.query(`
      CREATE TABLE user_preferences (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        troopTypeId INT NOT NULL,
        civilSpecialtyId INT NOT NULL,
        militarySpecialtyId INT NOT NULL,
        preferenceRank INT NOT NULL,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_up_user (userId),
        INDEX idx_up_preferenceRank (preferenceRank),
        UNIQUE KEY uniq_user_pref (userId, troopTypeId, civilSpecialtyId, militarySpecialtyId),
        CONSTRAINT fk_up_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_up_troop FOREIGN KEY (troopTypeId) REFERENCES troop_types(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_up_civil FOREIGN KEY (civilSpecialtyId) REFERENCES civil_specialties(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_up_military FOREIGN KEY (militarySpecialtyId) REFERENCES military_specialties(id) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }
}

module.exports = { initDatabase };
