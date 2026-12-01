-- Verity / AI_Proctoring database
-- Run: mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS AI_Proctoring;
USE AI_Proctoring;

CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'teacher', 'admin') DEFAULT 'student',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exams (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    teacher_id INT,
    duration_mins INT NOT NULL,
    total_marks INT NOT NULL,
    violation_limit INT DEFAULT 3,
    start_time DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME NULL DEFAULT NULL,
    FOREIGN KEY (teacher_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS questions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    exam_id INT,
    question_text TEXT NOT NULL,
    option_a VARCHAR(300),
    option_b VARCHAR(300),
    option_c VARCHAR(300),
    option_d VARCHAR(300),
    correct_option ENUM('a', 'b', 'c', 'd'),
    marks INT DEFAULT 1,
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attempts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    exam_id INT,
    student_id INT,
    start_time DATETIME,
    submit_time DATETIME,
    score INT DEFAULT 0,
    status ENUM('ongoing', 'submitted', 'flagged') DEFAULT 'ongoing',
    violation_count INT DEFAULT 0,
    FOREIGN KEY (exam_id) REFERENCES exams(id),
    FOREIGN KEY (student_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS answers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    attempt_id INT,
    question_id INT,
    selected_option ENUM('a', 'b', 'c', 'd'),
    is_correct BOOLEAN,
    FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id)
);

CREATE TABLE IF NOT EXISTS violations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    attempt_id INT,
    type VARCHAR(64) NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    screenshot_url VARCHAR(500),
    FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS biometric_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    studentId VARCHAR(50),
    studentName VARCHAR(100),
    action ENUM('add', 'block', 'unblock'),
    performedBy ENUM('system', 'admin'),
    adminId VARCHAR(50),
    status ENUM('success', 'failed'),
    error TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Existing installations created before soft-delete support need this column.
ALTER TABLE exams ADD COLUMN IF NOT EXISTS deleted_at DATETIME NULL DEFAULT NULL;
ALTER TABLE violations MODIFY COLUMN type VARCHAR(64) NOT NULL;
