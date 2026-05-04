-- MySQL dump 10.13  Distrib 8.0.41, for Win64 (x86_64)
--
-- Host: localhost    Database: mm-form
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admins`
--

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admins` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('super_admin','viewer','admin') COLLATE utf8mb4_unicode_ci DEFAULT 'viewer',
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `admins_username_key` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admins`
--

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
INSERT INTO `admins` VALUES (4,'admin_print','$2a$10$tKoFrUpWyGu42ZNwuvbBieOdjv2WiJSyGff7PbVNODB1xJNERgUcm','viewer',1,'2025-10-05 23:23:17.950','2025-10-15 13:55:35.000'),(5,'admin_rehber','$2a$10$C78F.Nr0ZDqz9AQA9JVvZOScZRG71Rl./38TFxjynveGFGVOK4vni','admin',1,'2025-10-05 23:23:44.666','2025-10-15 13:55:16.000'),(6,'admin_server','$2a$10$gtfsl6WYyMJY9UMoo48YNOVcLAnH.vVCEZRYt310ihgf9.L.vepVC','super_admin',1,'2025-10-05 23:24:30.225','2025-10-05 23:24:30.225'),(7,'admin_print3','$2a$10$LZtHbXqQyFrD2YwCoPAEqeCd9CVvq6eSpIOLkWwqbeKWtVye6wPm.','viewer',1,'2025-10-06 11:16:30.420','2025-10-15 13:58:44.000');
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `allocation_decision_logs`
--

DROP TABLE IF EXISTS `allocation_decision_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `allocation_decision_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `runId` varchar(36) NOT NULL,
  `userId` int NOT NULL,
  `preferenceRank` int NOT NULL,
  `troopTypeId` int NOT NULL,
  `civilSpecialtyId` int DEFAULT NULL,
  `militarySpecialtyId` int DEFAULT NULL,
  `status` enum('SUCCESS','FAIL_TROOP_QUOTA','FAIL_CIVIL_QUOTA','FAIL_MILITARY_QUOTA') NOT NULL,
  `createdAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `allocation_decision_logs_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `allocation_decision_logs`
--

LOCK TABLES `allocation_decision_logs` WRITE;
/*!40000 ALTER TABLE `allocation_decision_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `allocation_decision_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `allocation_results`
--

DROP TABLE IF EXISTS `allocation_results`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `allocation_results` (
  `id` int NOT NULL AUTO_INCREMENT,
  `runId` varchar(36) NOT NULL,
  `userId` int NOT NULL,
  `score` decimal(5,2) DEFAULT NULL,
  `status` varchar(20) NOT NULL,
  `placedRank` int DEFAULT NULL,
  `placedTroopTypeId` int DEFAULT NULL,
  `placedCivilSpecialtyId` int DEFAULT NULL,
  `placedMilitarySpecialtyId` int DEFAULT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `createdAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `allocation_results_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `allocation_results`
--

LOCK TABLES `allocation_results` WRITE;
/*!40000 ALTER TABLE `allocation_results` DISABLE KEYS */;
INSERT INTO `allocation_results` VALUES (1,'a668f675-5629-4af3-bfff-3408566b734d',2,92.00,'PLACED_PARTIAL',1,633,NULL,NULL,'TROOP təyinatı tapıldı','2026-03-17 07:05:09'),(2,'a668f675-5629-4af3-bfff-3408566b734d',1,85.50,'PLACED_PARTIAL',1,633,NULL,NULL,'TROOP təyinatı tapıldı','2026-03-17 07:05:09');
/*!40000 ALTER TABLE `allocation_results` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bachelor_specialties`
--

DROP TABLE IF EXISTS `bachelor_specialties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bachelor_specialties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bachelor_specialties`
--

LOCK TABLES `bachelor_specialties` WRITE;
/*!40000 ALTER TABLE `bachelor_specialties` DISABLE KEYS */;
/*!40000 ALTER TABLE `bachelor_specialties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `civil_specialties`
--

DROP TABLE IF EXISTS `civil_specialties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `civil_specialties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `quota` int NOT NULL DEFAULT '0',
  `rating` int DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `civil_specialties_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=48 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `civil_specialties`
--

LOCK TABLES `civil_specialties` WRITE;
/*!40000 ALTER TABLE `civil_specialties` DISABLE KEYS */;
INSERT INTO `civil_specialties` VALUES (38,'Müdafiə fəaliyyətləri',1,'2025-10-07 11:09:51.175','2025-10-07 11:09:51.175',2,NULL),(40,'Telekommunikasiya  vasitələri və qurğuları',1,'2025-10-07 11:10:05.000','2025-10-07 11:10:05.000',15,NULL),(41,'Kompüter şəbəkələri və  şəbəkə inzibatçılığı',1,'2025-10-07 11:10:10.820','2025-10-07 11:10:10.820',25,NULL),(43,'Nəqliyyat vasitələrinin  texniki istismarı',1,'2025-10-07 11:10:36.121','2025-10-07 11:10:36.121',17,NULL),(44,'Gəmi sürücülüyü',1,'2025-10-07 11:10:40.691','2025-10-07 11:10:40.691',5,NULL),(45,'Gəmi energetik qurğularının  istismarı',1,'2025-10-07 11:10:46.722','2025-10-07 11:10:46.722',5,NULL),(46,'Uçan aparatların texniki  istismarı',1,'2025-10-07 11:10:50.954','2025-10-07 11:10:50.954',29,NULL),(47,'B',1,'2026-03-17 11:07:08.831','2026-03-17 11:07:08.831',2,8);
/*!40000 ALTER TABLE `civil_specialties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `civil_specialty_ratings`
--

DROP TABLE IF EXISTS `civil_specialty_ratings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `civil_specialty_ratings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `troopTypeId` int NOT NULL,
  `civilSpecialtyId` int NOT NULL,
  `rating` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `troopTypeId` (`troopTypeId`,`civilSpecialtyId`),
  UNIQUE KEY `troopTypeId_2` (`troopTypeId`,`rating`),
  KEY `civilSpecialtyId` (`civilSpecialtyId`),
  CONSTRAINT `civil_specialty_ratings_ibfk_1` FOREIGN KEY (`troopTypeId`) REFERENCES `troop_types` (`id`) ON DELETE CASCADE,
  CONSTRAINT `civil_specialty_ratings_ibfk_2` FOREIGN KEY (`civilSpecialtyId`) REFERENCES `civil_specialties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=203 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `civil_specialty_ratings`
--

LOCK TABLES `civil_specialty_ratings` WRITE;
/*!40000 ALTER TABLE `civil_specialty_ratings` DISABLE KEYS */;
/*!40000 ALTER TABLE `civil_specialty_ratings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `military_civil_dependencies`
--

DROP TABLE IF EXISTS `military_civil_dependencies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `military_civil_dependencies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `militarySpecialtyId` int NOT NULL,
  `civilSpecialtyId` int NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `military_civil_dependencies_militarySpecialtyId_civilSpecial_key` (`militarySpecialtyId`,`civilSpecialtyId`),
  KEY `military_civil_dependencies_civilSpecialtyId_fkey` (`civilSpecialtyId`),
  CONSTRAINT `military_civil_dependencies_civilSpecialtyId_fkey` FOREIGN KEY (`civilSpecialtyId`) REFERENCES `civil_specialties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `military_civil_dependencies_militarySpecialtyId_fkey` FOREIGN KEY (`militarySpecialtyId`) REFERENCES `military_specialties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `military_civil_dependencies`
--

LOCK TABLES `military_civil_dependencies` WRITE;
/*!40000 ALTER TABLE `military_civil_dependencies` DISABLE KEYS */;
/*!40000 ALTER TABLE `military_civil_dependencies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `military_specialties`
--

DROP TABLE IF EXISTS `military_specialties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `military_specialties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `quota` int NOT NULL DEFAULT '0',
  `rating` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `military_specialties_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `military_specialties`
--

LOCK TABLES `military_specialties` WRITE;
/*!40000 ALTER TABLE `military_specialties` DISABLE KEYS */;
INSERT INTO `military_specialties` VALUES (37,'Motoatıcı',1,'2025-10-07 11:11:01.958','2025-10-07 11:11:01.958',50,NULL),(38,'Tankçı',1,'2025-10-07 11:11:10.095','2025-10-07 11:11:10.095',15,NULL),(39,'Artilleriya',1,'2025-10-07 11:11:14.807','2025-10-07 11:11:14.807',2,NULL),(40,'QQ HHM',1,'2025-10-07 11:11:18.444','2025-10-07 11:11:18.444',30,NULL),(41,'Kəşfiyyat',1,'2025-10-07 11:11:22.969','2025-10-07 11:11:22.969',15,NULL),(42,'Mühəndis-İstehkam',1,'2025-10-07 11:11:26.720','2025-10-07 11:11:26.720',20,NULL),(43,'Kimyaçı',1,'2025-10-07 11:11:30.470','2025-10-07 11:11:30.470',15,NULL),(44,'Mənzil-istismar xidmətinin təşkili',1,'2025-10-07 11:11:34.691','2025-10-07 11:11:34.691',10,NULL),(45,'Arxa cəbhə təminatının təşkili',1,'2025-10-07 11:11:38.535','2025-10-07 11:11:38.535',22,NULL),(46,'REM və REK vasitələrinin istismarı və texniki xidməti',1,'2025-10-07 11:11:42.790','2025-10-07 11:11:42.790',15,NULL),(47,'Radiolokasiya vasitələrinin istismarı və texniki xidməti (QQ)',1,'2025-10-07 11:11:46.572','2025-10-07 11:11:46.572',8,NULL),(48,'Radiolokasiya vasitələrinin istismarı və texniki xidməti (HHQ)',1,'2025-10-07 11:11:50.544','2025-10-07 11:11:50.544',7,NULL),(49,'Rabitə vasitələrinin istismarı və texniki xidməti',1,'2025-10-07 11:11:54.713','2025-10-07 11:11:54.713',10,NULL),(50,'Gəmi radiorabitə vasitələrinin istismarı və texniki xidməti',1,'2025-10-07 11:11:57.947','2025-10-07 11:11:57.947',5,NULL),(51,'Kompüterlər və şəbəkə avadanlıqları',1,'2025-10-07 11:12:10.816','2025-10-07 11:12:10.816',25,NULL),(52,'Qoşunların HHM silahlarının istismarı və texniki xidməti',1,'2025-10-07 11:12:16.362','2025-10-07 11:12:16.362',5,NULL),(53,'Optik-elektron, optik-mexaniki və mexaniki cihazların istismarı və texniki',1,'2025-10-07 11:12:21.541','2025-10-07 11:12:21.541',5,NULL),(54,'Məişət avadanlıqları və qurğularının texniki xidməti',1,'2025-10-07 11:12:26.402','2025-10-07 11:12:26.402',5,NULL),(55,'Döyüş sursatlarının texniki xidməti',1,'2025-10-07 11:12:31.647','2025-10-07 11:12:31.647',5,NULL),(56,'Silahların istismarı və  texniki xidməti',1,'2025-10-07 11:12:37.026','2025-10-07 11:12:37.026',5,NULL),(57,'Təkərli texnikanın istismarı',1,'2025-10-07 11:12:42.343','2025-10-07 11:12:42.343',5,NULL),(58,'Tırtıllı texnikanın istismarı',1,'2025-10-07 11:12:47.074','2025-10-07 11:12:47.074',6,NULL),(59,'Xüsusi mühəndis texnikasının istsimarı',1,'2025-10-07 11:12:51.425','2025-10-07 11:12:51.425',6,NULL),(60,'Gəmi göyərtə qurğuları, üzən vasitələr, ranqout və onun ləvazimatı',1,'2025-10-07 11:12:55.940','2025-10-07 11:12:55.940',5,NULL),(61,'Gəmi enerji qurğuları və sistemlərinin texniki istismarı',1,'2025-10-07 11:13:00.510','2025-10-07 11:13:00.510',5,NULL),(62,'Uçuş aparatlarının və güc qurğularının texniki istismarı',1,'2025-10-07 11:13:05.307','2025-10-07 11:13:05.307',10,NULL),(63,'Aviasiya avadanlıqlarının texniki istismarı',1,'2025-10-07 11:13:11.910','2025-10-07 11:13:11.910',5,NULL),(64,'Aviasiya radioelektron avadanlıqları və sistemlərinin texniki istismarı',1,'2025-10-07 11:13:16.808','2025-10-07 11:13:16.808',8,NULL),(65,'Aviasiya silahları və sistemlərin texniki istismarı',1,'2025-10-07 11:13:21.297','2025-10-07 11:13:21.297',8,NULL),(66,'C',1,'2026-03-17 11:07:13.994','2026-03-17 11:07:13.994',3,0);
/*!40000 ALTER TABLE `military_specialties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `military_ucot_specialties`
--

DROP TABLE IF EXISTS `military_ucot_specialties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `military_ucot_specialties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `military_ucot_specialties`
--

LOCK TABLES `military_ucot_specialties` WRITE;
/*!40000 ALTER TABLE `military_ucot_specialties` DISABLE KEYS */;
/*!40000 ALTER TABLE `military_ucot_specialties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `description` text,
  `createdAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES (1,'users.view','İstifadəçiləri görə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(2,'users.view_details','İstifadəçi detallarını görə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(3,'users.create','Yeni istifadəçi yarada bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(4,'users.update','İstifadəçi məlumatlarını yeniləyə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(5,'users.delete','İstifadəçi silə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(6,'users.export','İstifadəçi məlumatlarını export edə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(7,'users.import','İstifadəçi məlumatlarını import edə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(8,'admins.view','Adminləri görə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(9,'admins.create','Yeni admin yarada bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(10,'admins.update','Admin məlumatlarını yeniləyə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(11,'admins.delete','Admin silə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(12,'specialties.view','İxtisasları görə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(13,'specialties.create','Yeni ixtisas yarada bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(14,'specialties.update','İxtisas məlumatlarını yeniləyə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(15,'specialties.delete','İxtisas silə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(16,'allocation.run','Yerləşdirmə işə sala bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(17,'allocation.view','Yerləşdirmə nəticələrini görə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(18,'statistics.view','Statistikaları görə bilər','2025-10-05 14:53:33','2025-10-05 14:53:33'),(19,'admins.manage_permissions','Admin icazələrini idarə etmək','2025-10-07 07:03:13','2025-10-07 07:03:13');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `role` enum('super_admin','viewer','admin') NOT NULL,
  `permission_name` varchar(100) NOT NULL,
  `createdAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_role_permission` (`role`,`permission_name`),
  KEY `permission_name` (`permission_name`),
  CONSTRAINT `role_permissions_ibfk_1` FOREIGN KEY (`permission_name`) REFERENCES `permissions` (`name`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=127 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
INSERT INTO `role_permissions` VALUES (30,'super_admin','admins.create','2025-10-05 19:24:36'),(31,'super_admin','admins.delete','2025-10-05 19:24:36'),(32,'super_admin','admins.update','2025-10-05 19:24:36'),(33,'super_admin','admins.view','2025-10-05 19:24:36'),(34,'super_admin','allocation.run','2025-10-05 19:24:36'),(35,'super_admin','allocation.view','2025-10-05 19:24:36'),(36,'super_admin','specialties.create','2025-10-05 19:24:36'),(37,'super_admin','specialties.delete','2025-10-05 19:24:36'),(38,'super_admin','specialties.update','2025-10-05 19:24:36'),(39,'super_admin','specialties.view','2025-10-05 19:24:36'),(40,'super_admin','statistics.view','2025-10-05 19:24:36'),(41,'super_admin','users.create','2025-10-05 19:24:36'),(42,'super_admin','users.delete','2025-10-05 19:24:36'),(43,'super_admin','users.export','2025-10-05 19:24:36'),(44,'super_admin','users.import','2025-10-05 19:24:36'),(45,'super_admin','users.update','2025-10-05 19:24:36'),(46,'super_admin','users.view','2025-10-05 19:24:36'),(47,'super_admin','users.view_details','2025-10-05 19:24:36'),(98,'super_admin','admins.manage_permissions','2025-10-07 07:03:13'),(104,'admin','users.view','2025-10-15 09:50:58'),(105,'admin','users.view_details','2025-10-15 09:50:58'),(106,'admin','users.create','2025-10-15 09:50:58'),(107,'admin','users.update','2025-10-15 09:50:58'),(108,'admin','users.export','2025-10-15 09:50:58'),(109,'admin','users.import','2025-10-15 09:50:58'),(110,'admin','specialties.view','2025-10-15 09:50:58'),(111,'admin','specialties.create','2025-10-15 09:50:58'),(112,'admin','specialties.update','2025-10-15 09:50:58'),(113,'admin','allocation.view','2025-10-15 09:50:58'),(114,'admin','allocation.run','2025-10-15 09:50:58'),(115,'admin','statistics.view','2025-10-15 09:50:58'),(122,'viewer','specialties.view','2025-10-16 05:31:10'),(123,'viewer','statistics.view','2025-10-16 05:31:10'),(124,'viewer','allocation.view','2025-10-16 05:31:10'),(125,'viewer','users.view','2025-10-16 05:31:10'),(126,'viewer','users.view_details','2025-10-16 05:31:10');
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `specialty_dependencies`
--

DROP TABLE IF EXISTS `specialty_dependencies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `specialty_dependencies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `troopTypeId` int NOT NULL,
  `civilSpecialtyId` int NOT NULL,
  `militarySpecialtyId` int NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `rating` int DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_dep` (`troopTypeId`,`civilSpecialtyId`,`militarySpecialtyId`),
  KEY `idx_dep_troop` (`troopTypeId`),
  KEY `idx_dep_civil` (`civilSpecialtyId`),
  KEY `idx_dep_military` (`militarySpecialtyId`),
  CONSTRAINT `fk_dep_civil` FOREIGN KEY (`civilSpecialtyId`) REFERENCES `civil_specialties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_dep_military` FOREIGN KEY (`militarySpecialtyId`) REFERENCES `military_specialties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_dep_troop` FOREIGN KEY (`troopTypeId`) REFERENCES `troop_types` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=124 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `specialty_dependencies`
--

LOCK TABLES `specialty_dependencies` WRITE;
/*!40000 ALTER TABLE `specialty_dependencies` DISABLE KEYS */;
INSERT INTO `specialty_dependencies` VALUES (91,29,38,37,'2025-10-07 11:13:52','2025-10-07 11:13:52',0),(92,29,38,38,'2025-10-07 11:14:07','2025-10-07 11:14:07',0),(93,29,38,40,'2025-10-07 11:14:19','2025-10-07 11:14:19',0),(94,29,38,39,'2025-10-07 11:14:29','2025-10-07 11:14:29',0),(95,29,38,41,'2025-10-07 11:14:38','2025-10-07 11:14:38',0),(96,29,38,42,'2025-10-07 11:14:51','2025-10-07 11:14:51',0),(97,29,38,43,'2025-10-07 11:15:04','2025-10-07 11:15:04',0),(98,29,38,44,'2025-10-07 11:15:15','2025-10-07 11:15:15',0),(99,29,38,45,'2025-10-07 11:15:26','2025-10-07 11:15:26',0),(120,632,45,48,'2025-10-15 12:02:28','2025-10-15 12:02:28',0),(121,633,46,62,'2025-10-15 12:11:51','2025-10-15 12:11:51',0),(122,632,45,47,'2025-10-26 20:21:00','2025-10-26 20:21:00',0),(123,634,47,66,'2026-03-17 11:08:51','2026-03-17 11:08:51',0);
/*!40000 ALTER TABLE `specialty_dependencies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `troop_type_ratings`
--

DROP TABLE IF EXISTS `troop_type_ratings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `troop_type_ratings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `troopTypeId` int NOT NULL,
  `rating` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `troopTypeId` (`troopTypeId`),
  UNIQUE KEY `rating` (`rating`),
  CONSTRAINT `troop_type_ratings_ibfk_1` FOREIGN KEY (`troopTypeId`) REFERENCES `troop_types` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=135 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `troop_type_ratings`
--

LOCK TABLES `troop_type_ratings` WRITE;
/*!40000 ALTER TABLE `troop_type_ratings` DISABLE KEYS */;
/*!40000 ALTER TABLE `troop_type_ratings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `troop_types`
--

DROP TABLE IF EXISTS `troop_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `troop_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `quota` int NOT NULL DEFAULT '0',
  `rating` int DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `idx_troop_types_quota` (`quota`)
) ENGINE=InnoDB AUTO_INCREMENT=635 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `troop_types`
--

LOCK TABLES `troop_types` WRITE;
/*!40000 ALTER TABLE `troop_types` DISABLE KEYS */;
INSERT INTO `troop_types` VALUES (29,'Quru Qoşunları',1,'2025-10-05 23:29:18','2025-10-15 00:45:20',2,0),(632,'Hava',1,'2025-10-15 12:02:22','2025-10-15 12:02:22',3,2),(633,'Hərbi Hava Qüvvələri',1,'2025-10-15 12:05:07','2025-10-26 20:27:50',2,0),(634,'A',1,'2026-03-17 11:07:01','2026-03-17 11:07:01',2,4);
/*!40000 ALTER TABLE `troop_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_preferences`
--

DROP TABLE IF EXISTS `user_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_preferences` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `troopTypeId` int NOT NULL,
  `civilSpecialtyId` int NOT NULL,
  `militarySpecialtyId` int NOT NULL,
  `preferenceRank` int NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_pref` (`userId`,`troopTypeId`,`civilSpecialtyId`,`militarySpecialtyId`),
  KEY `idx_up_user` (`userId`),
  KEY `idx_up_preferenceRank` (`preferenceRank`),
  KEY `fk_up_troop` (`troopTypeId`),
  KEY `fk_up_civil` (`civilSpecialtyId`),
  KEY `fk_up_military` (`militarySpecialtyId`),
  CONSTRAINT `fk_up_civil` FOREIGN KEY (`civilSpecialtyId`) REFERENCES `civil_specialties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_up_military` FOREIGN KEY (`militarySpecialtyId`) REFERENCES `military_specialties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_up_troop` FOREIGN KEY (`troopTypeId`) REFERENCES `troop_types` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_up_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=133 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_preferences`
--

LOCK TABLES `user_preferences` WRITE;
/*!40000 ALTER TABLE `user_preferences` DISABLE KEYS */;
INSERT INTO `user_preferences` VALUES (97,1,633,46,62,1,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(98,1,29,38,38,2,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(99,1,29,38,39,3,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(100,1,29,38,37,4,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(101,1,29,38,45,5,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(102,1,29,38,41,6,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(103,1,29,38,43,7,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(104,1,29,38,44,8,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(105,1,29,38,42,9,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(106,1,29,38,40,10,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(107,1,632,45,48,11,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(108,1,632,45,47,12,'2026-02-06 21:44:22','2026-02-06 21:44:22'),(121,2,633,46,62,1,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(122,2,632,45,48,2,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(123,2,632,45,47,3,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(124,2,29,38,38,4,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(125,2,29,38,44,5,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(126,2,29,38,45,6,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(127,2,29,38,41,7,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(128,2,29,38,43,8,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(129,2,29,38,39,9,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(130,2,29,38,37,10,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(131,2,29,38,42,11,'2026-03-17 11:04:32','2026-03-17 11:04:32'),(132,2,29,38,40,12,'2026-03-17 11:04:32','2026-03-17 11:04:32');
/*!40000 ALTER TABLE `user_preferences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pagonNo` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finCode` varchar(7) COLLATE utf8mb4_unicode_ci NOT NULL,
  `firstName` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lastName` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fatherName` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `militarySpecialtyId` int DEFAULT NULL,
  `civilSpecialtyId` int DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `college` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `score` decimal(5,2) DEFAULT NULL,
  `troopTypeId` int DEFAULT NULL,
  `bachelorSpecialtyId` int DEFAULT NULL,
  `militaryUcotSpecialtyId` int DEFAULT NULL,
  `assignedMilitarySpecialtyId` int DEFAULT NULL,
  `hasSubmittedPreferences` tinyint(1) NOT NULL DEFAULT '0',
  `assignedTroopTypeId` int DEFAULT NULL,
  `assignedCivilSpecialtyId` int DEFAULT NULL,
  `mathScore` decimal(5,2) DEFAULT '0.00',
  `englishScore` decimal(5,2) DEFAULT NULL,
  `azerbaijaniScore` decimal(5,2) DEFAULT NULL,
  `isPrinted` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_pagonNo_key` (`pagonNo`),
  UNIQUE KEY `users_finCode_key` (`finCode`),
  KEY `users_militarySpecialtyId_fkey` (`militarySpecialtyId`),
  KEY `users_civilSpecialtyId_fkey` (`civilSpecialtyId`),
  KEY `idx_users_troopTypeId` (`troopTypeId`),
  KEY `idx_users_bachelorSpecialtyId` (`bachelorSpecialtyId`),
  KEY `idx_users_militaryUcotSpecialtyId` (`militaryUcotSpecialtyId`),
  KEY `idx_users_assignedMilitarySpecialtyId` (`assignedMilitarySpecialtyId`),
  CONSTRAINT `fk_users_assignedMilitarySpecialtyId` FOREIGN KEY (`assignedMilitarySpecialtyId`) REFERENCES `military_specialties` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_users_bachelorSpecialtyId` FOREIGN KEY (`bachelorSpecialtyId`) REFERENCES `bachelor_specialties` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_users_militaryUcotSpecialtyId` FOREIGN KEY (`militaryUcotSpecialtyId`) REFERENCES `military_ucot_specialties` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_users_troopTypeId` FOREIGN KEY (`troopTypeId`) REFERENCES `troop_types` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `users_civilSpecialtyId_fkey` FOREIGN KEY (`civilSpecialtyId`) REFERENCES `civil_specialties` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `users_militarySpecialtyId_fkey` FOREIGN KEY (`militarySpecialtyId`) REFERENCES `military_specialties` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'123456','7MB4XY1','Əli','Hüseynov','Vəli',NULL,NULL,'2025-12-02 08:58:45.722','2026-03-17 11:05:09.350','Hərbi Kollec',85.50,NULL,NULL,NULL,NULL,1,633,NULL,90.00,78.00,82.50,1),(2,'654321','8NC5YZ2','Aygün','Məmmədova','Rəşid',NULL,NULL,'2025-12-02 08:58:45.735','2026-03-17 11:05:09.350','Hərbi Kollec',92.00,NULL,NULL,NULL,NULL,1,633,NULL,88.50,80.00,85.00,1);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-05-02 13:22:08
