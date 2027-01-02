-- =====================================================================
-- Base de Datos MySQL 8 — Super KO Soccer (LAW Games)
-- Compatible con MySQL local (MySQL80) y AWS Lightsail
-- =====================================================================

CREATE DATABASE IF NOT EXISTS super_ko_soccer
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE super_ko_soccer;

-- 1. Usuarios / Cuentas Online + saldo oficial y rango competitivo (ELO)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(32) NOT NULL DEFAULT 'Jugador',
  logo_id VARCHAR(32) NOT NULL DEFAULT 'lion',
  coins INT UNSIGNED NOT NULL DEFAULT 50,
  diamonds INT UNSIGNED NOT NULL DEFAULT 0,
  elo_rating INT NOT NULL DEFAULT 1000,
  matches_played INT UNSIGNED NOT NULL DEFAULT 0,
  matches_won INT UNSIGNED NOT NULL DEFAULT 0,
  online_matches_played INT UNSIGNED NOT NULL DEFAULT 0,
  online_matches_won INT UNSIGNED NOT NULL DEFAULT 0,
  cups_won INT UNSIGNED NOT NULL DEFAULT 0,
  total_goals INT UNSIGNED NOT NULL DEFAULT 0,
  total_kos INT UNSIGNED NOT NULL DEFAULT 0,
  profile_json LONGTEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_elo (elo_rating DESC, online_matches_won DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Club Propio Online (nombre, colores, estilo de avatar y aura)
CREATE TABLE IF NOT EXISTS clubs (
  user_id BIGINT UNSIGNED NOT NULL,
  club_name VARCHAR(32) NOT NULL DEFAULT 'MI CLUB FC',
  jersey_primary VARCHAR(16) NOT NULL DEFAULT '#facc15',
  shorts_color VARCHAR(16) NOT NULL DEFAULT '#2563eb',
  gender_division ENUM('male', 'female') NOT NULL DEFAULT 'male',
  avatar_skin VARCHAR(32) NOT NULL DEFAULT 'skin_8bit',
  avatar_aura VARCHAR(32) NOT NULL DEFAULT 'aura_none',
  avatar_hair VARCHAR(32) NOT NULL DEFAULT 'hair_default',
  avatar_beard VARCHAR(32) NOT NULL DEFAULT 'beard_none',
  avatar_accessory VARCHAR(32) NOT NULL DEFAULT 'acc_default',
  equipped_supershot VARCHAR(32) NOT NULL DEFAULT 'shot_default',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_clubs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Inventario desbloqueado (avatares, auras, peinados, 40 súper tiros, mejoras Nv.2 y 20 fichajes)
CREATE TABLE IF NOT EXISTS user_inventory (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  item_type ENUM('shop_item', 'hair_color', 'supershot_upgrade', 'recruit') NOT NULL,
  item_id VARCHAR(64) NOT NULL,
  acquired_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_inv (user_id, item_type, item_id),
  CONSTRAINT fk_inv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Alineaciones titulares (6 posiciones, separadas por división ♂ Masculino y ♀ Femenino)
CREATE TABLE IF NOT EXISTS user_lineups (
  user_id BIGINT UNSIGNED NOT NULL,
  gender ENUM('male', 'female') NOT NULL,
  slot_0 VARCHAR(64) NULL,
  slot_1 VARCHAR(64) NULL,
  slot_2 VARCHAR(64) NULL,
  slot_3 VARCHAR(64) NULL,
  slot_4 VARCHAR(64) NULL,
  slot_5 VARCHAR(64) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, gender),
  CONSTRAINT fk_lineup_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Logros (Copas por selección, hitos Offline y hitos Online)
CREATE TABLE IF NOT EXISTS user_achievements (
  user_id BIGINT UNSIGNED NOT NULL,
  achievement_id VARCHAR(64) NOT NULL,
  progress INT UNSIGNED NOT NULL DEFAULT 0,
  claimed TINYINT(1) NOT NULL DEFAULT 0,
  unlocked_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (user_id, achievement_id),
  CONSTRAINT fk_ach_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Historial de partidos (CPU, Copa Mundial y Online 1v1)
CREATE TABLE IF NOT EXISTS match_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  mode ENUM('cpu', 'cup', 'online') NOT NULL DEFAULT 'online',
  player1_id BIGINT UNSIGNED NOT NULL,
  player2_id BIGINT UNSIGNED NULL,
  team1_name VARCHAR(48) NOT NULL,
  team2_name VARCHAR(48) NOT NULL,
  score1 TINYINT UNSIGNED NOT NULL DEFAULT 0,
  score2 TINYINT UNSIGNED NOT NULL DEFAULT 0,
  winner_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_matches_p1 (player1_id, created_at DESC),
  CONSTRAINT fk_match_p1 FOREIGN KEY (player1_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Registro auditable de compras reales de 💎 Diamantes (Wompi / Stripe / Play Store / App Store)
CREATE TABLE IF NOT EXISTS diamond_transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  pack_id VARCHAR(48) NOT NULL,
  diamonds_granted INT UNSIGNED NOT NULL,
  amount_cop INT UNSIGNED NOT NULL DEFAULT 0,
  amount_usd DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  provider ENUM('test', 'wompi', 'stripe', 'google_play', 'apple_iap') NOT NULL DEFAULT 'test',
  external_ref VARCHAR(128) NULL,
  status ENUM('pending', 'completed', 'failed', 'refunded') NOT NULL DEFAULT 'completed',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tx_user (user_id, created_at DESC),
  CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
