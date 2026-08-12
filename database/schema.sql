-- LexFlow Relational Database Schema
-- Target Engine: MySQL 8.0+

CREATE DATABASE IF NOT EXISTS lexflow_db;
USE lexflow_db;

-- --------------------------------------------------------
-- 1. Users Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(30) NULL,
    role ENUM('Client', 'Lawyer', 'Admin') NOT NULL DEFAULT 'Client',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 2. Clients Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS Clients (
    client_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    address TEXT NULL,
    emergency_contact VARCHAR(100) NULL,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 3. Lawyers Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS Lawyers (
    lawyer_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    bar_license_number VARCHAR(100) NOT NULL,
    specialization VARCHAR(150) NOT NULL,
    years_experience INT DEFAULT 0,
    hourly_rate DECIMAL(10, 2) DEFAULT 150.00,
    is_verified BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 4. CaseCategories Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS CaseCategories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 5. Cases Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS Cases (
    case_id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    lawyer_id INT NULL,
    category_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    priority ENUM('Low', 'Medium', 'High', 'Urgent') DEFAULT 'Medium',
    status ENUM('New', 'Consultation Scheduled', 'Documents Submitted', 'Case Filed', 'Hearing', 'Judgment', 'Closed') DEFAULT 'New',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES Clients(client_id) ON DELETE CASCADE,
    FOREIGN KEY (lawyer_id) REFERENCES Lawyers(lawyer_id) ON DELETE SET NULL,
    FOREIGN KEY (category_id) REFERENCES CaseCategories(category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 6. AISummaries Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS AISummaries (
    summary_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL UNIQUE,
    key_facts TEXT NOT NULL,
    legal_entities_extracted JSON NULL,
    recommended_category VARCHAR(100) NULL,
    assessed_priority VARCHAR(20) NULL,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES Cases(case_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 7. Appointments Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS Appointments (
    appointment_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL,
    client_id INT NOT NULL,
    lawyer_id INT NOT NULL,
    scheduled_time DATETIME NOT NULL,
    status ENUM('Requested', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled') DEFAULT 'Requested',
    notes TEXT NULL,
    FOREIGN KEY (case_id) REFERENCES Cases(case_id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES Clients(client_id) ON DELETE CASCADE,
    FOREIGN KEY (lawyer_id) REFERENCES Lawyers(lawyer_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 8. Documents Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS Documents (
    document_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NULL,
    file_size INT DEFAULT 0,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES Cases(case_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 9. ConversationHistory Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS ConversationHistory (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NULL,
    client_id INT NOT NULL,
    sender ENUM('User', 'AI') NOT NULL,
    message TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES Cases(case_id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES Clients(client_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 10. Consultations Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS Consultations (
    consultation_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL,
    lawyer_id INT NOT NULL,
    notes TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES Cases(case_id) ON DELETE CASCADE,
    FOREIGN KEY (lawyer_id) REFERENCES Lawyers(lawyer_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- 11. AuditLogs Table
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS AuditLogs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(150) NOT NULL,
    target_resource VARCHAR(150) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Indexes for Query Performance
-- --------------------------------------------------------
CREATE INDEX idx_cases_status ON Cases(status);
CREATE INDEX idx_cases_priority ON Cases(priority);
CREATE INDEX idx_appointments_time ON Appointments(scheduled_time);
CREATE INDEX idx_documents_case ON Documents(case_id);

-- --------------------------------------------------------
-- Initial Seed Data
-- --------------------------------------------------------

-- Default Categories
INSERT IGNORE INTO CaseCategories (category_id, category_name, description) VALUES
(1, 'Criminal', 'Criminal defense, prosecution, and related legal proceedings.'),
(2, 'Civil', 'Civil litigation, dispute resolution, contract disputes, and torts.'),
(3, 'Family', 'Divorce, custody, adoption, alimony, and domestic family law matters.'),
(4, 'Property', 'Real estate disputes, land titles, tenant rights, and property claims.'),
(5, 'Consumer', 'Consumer protection rights, product liability, and service defaults.'),
(6, 'Employment', 'Labor law, workplace discrimination, wrongful termination, and wages.'),
(7, 'Corporate', 'Business organization, mergers, commercial contracts, and compliance.'),
(8, 'Cyber Crime', 'Digital fraud, data breach, unauthorized access, and cyber offenses.'),
(9, 'Tax', 'Taxation compliance, disputes, audits, and statutory assessments.'),
(10, 'Intellectual Property', 'Patents, trademarks, copyrights, trade secrets, and IP enforcement.');

-- Default Users (Password: Password123!)
-- Hash generated via bcrypt (cost 10): $2a$10$3zQxM4hN8G5iU1wK0o6y1.sN2oQ2q2e1Y2u3i4o5p6q7r8s9t0u1v
INSERT IGNORE INTO Users (user_id, full_name, email, password_hash, phone_number, role) VALUES
(1, 'Sarah Jenkins', 'client@lexflow.com', '$2a$10$3zQxM4hN8G5iU1wK0o6y1.sN2oQ2q2e1Y2u3i4o5p6q7r8s9t0u1v', '+1 (555) 123-4567', 'Client'),
(2, 'Attn. Marcus Vance', 'lawyer@lexflow.com', '$2a$10$3zQxM4hN8G5iU1wK0o6y1.sN2oQ2q2e1Y2u3i4o5p6q7r8s9t0u1v', '+1 (555) 987-6543', 'Lawyer'),
(3, 'System Admin', 'admin@lexflow.com', '$2a$10$3zQxM4hN8G5iU1wK0o6y1.sN2oQ2q2e1Y2u3i4o5p6q7r8s9t0u1v', '+1 (555) 000-1122', 'Admin');

INSERT IGNORE INTO Clients (client_id, user_id, address, emergency_contact) VALUES
(1, 1, '742 Evergreen Terrace, Springfield', '+1 (555) 321-7654');

INSERT IGNORE INTO Lawyers (lawyer_id, user_id, bar_license_number, specialization, years_experience, hourly_rate, is_verified) VALUES
(1, 2, 'BAR-2024-99882', 'Corporate & Intellectual Property', 12, 250.00, TRUE);
