-- =============================================================================
-- C.K. PITHAWALA COLLEGE OF ENGINEERING & TECHNOLOGY (CKPCET) - GTU CODE: 009
-- RELATIONAL DATABASE SCHEMA (POSTGRESQL)
-- =============================================================================

-- 1. Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    hod_name VARCHAR(100) NOT NULL,
    intake INT DEFAULT 60,
    established_year INT DEFAULT 1998,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users & Authentication Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    email VARCHAR(150) UNIQUE NOT NULL,
    secondary_email VARCHAR(150),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'faculty', 'admin')),
    name VARCHAR(100) NOT NULL,
    enrollment VARCHAR(20),
    faculty_id VARCHAR(20),
    admin_id VARCHAR(20),
    department VARCHAR(100),
    avatar_url TEXT,
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Students Table (Relational Profile)
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
    enrollment VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    college_email VARCHAR(150),
    department_id INT REFERENCES departments(id),
    department_name VARCHAR(100) NOT NULL,
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    division VARCHAR(5) DEFAULT 'A',
    batch VARCHAR(10) DEFAULT 'A1',
    cpi NUMERIC(4,2) DEFAULT 8.00,
    spi NUMERIC(4,2) DEFAULT 8.00,
    cumulative_attendance NUMERIC(5,2) DEFAULT 85.00,
    mobile VARCHAR(20),
    blood_group VARCHAR(10),
    admission_year INT DEFAULT 2024,
    address TEXT,
    mentor_faculty VARCHAR(100),
    fee_status VARCHAR(50) DEFAULT 'Paid',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Faculty Table (Relational Directory)
CREATE TABLE IF NOT EXISTS faculty (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
    faculty_id VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    designation VARCHAR(100) NOT NULL,
    department_id INT REFERENCES departments(id),
    department_name VARCHAR(100) NOT NULL,
    gtu_recognition VARCHAR(50),
    email VARCHAR(150) NOT NULL,
    college_email VARCHAR(150),
    mobile VARCHAR(20),
    qualifications VARCHAR(150),
    experience_years INT DEFAULT 5,
    office_location VARCHAR(100),
    specialization TEXT,
    publications_count INT DEFAULT 0,
    patents_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Courses Table (GTU Syllabus Scheme)
CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY,
    code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    short_name VARCHAR(20) NOT NULL,
    credits INT NOT NULL DEFAULT 4,
    department_id INT REFERENCES departments(id),
    department_name VARCHAR(100) NOT NULL,
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    faculty_name VARCHAR(100),
    faculty_id VARCHAR(20),
    schedule VARCHAR(100),
    room VARCHAR(50),
    total_lectures INT DEFAULT 36,
    completed_lectures INT DEFAULT 26,
    attendance_pct NUMERIC(5,2) DEFAULT 88.00,
    progress_pct INT DEFAULT 75,
    status VARCHAR(50) DEFAULT 'In Progress',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Course Enrollments (Junction Table)
CREATE TABLE IF NOT EXISTS course_enrollments (
    id SERIAL PRIMARY KEY,
    student_enrollment VARCHAR(20) REFERENCES students(enrollment) ON DELETE CASCADE,
    course_code VARCHAR(15) REFERENCES courses(code) ON DELETE CASCADE,
    semester INT NOT NULL,
    attendance_pct NUMERIC(5,2) DEFAULT 85.00,
    internal_marks INT DEFAULT 24,
    grade VARCHAR(5) DEFAULT 'AA',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_enrollment, course_code)
);

-- 7. Attendance Records Table
CREATE TABLE IF NOT EXISTS attendance_records (
    id SERIAL PRIMARY KEY,
    course_code VARCHAR(15) REFERENCES courses(code),
    course_name VARCHAR(150),
    student_enrollment VARCHAR(20) REFERENCES students(enrollment),
    student_name VARCHAR(100),
    session_date DATE NOT NULL,
    time_slot VARCHAR(50),
    status VARCHAR(20) NOT NULL CHECK (status IN ('Present', 'Absent', 'Leave')),
    marked_by_faculty VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Exam Results Table
CREATE TABLE IF NOT EXISTS exam_results (
    id SERIAL PRIMARY KEY,
    enrollment VARCHAR(20) REFERENCES students(enrollment) ON DELETE CASCADE,
    semester INT NOT NULL,
    spi NUMERIC(4,2) NOT NULL,
    cpi NUMERIC(4,2) NOT NULL,
    total_credits INT NOT NULL DEFAULT 24,
    earned_credits INT NOT NULL DEFAULT 24,
    status VARCHAR(20) DEFAULT 'PASS',
    exam_session VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(enrollment, semester)
);

-- 9. Fee Accounts Table
CREATE TABLE IF NOT EXISTS fee_accounts (
    id SERIAL PRIMARY KEY,
    enrollment VARCHAR(20) UNIQUE REFERENCES students(enrollment) ON DELETE CASCADE,
    term_fee NUMERIC(10,2) NOT NULL DEFAULT 46200.00,
    paid_amount NUMERIC(10,2) NOT NULL DEFAULT 46200.00,
    due_balance NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'Paid',
    last_payment_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. Fee Transactions Table
CREATE TABLE IF NOT EXISTS fee_transactions (
    id SERIAL PRIMARY KEY,
    fee_account_id INT REFERENCES fee_accounts(id) ON DELETE CASCADE,
    enrollment VARCHAR(20) NOT NULL,
    txn_id VARCHAR(50) UNIQUE NOT NULL,
    amount VARCHAR(30) NOT NULL,
    date DATE NOT NULL,
    mode VARCHAR(50) NOT NULL,
    receipt_no VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(30) DEFAULT 'Success',
    term VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- PERFORMANCE INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_students_enrollment ON students(enrollment);
CREATE INDEX IF NOT EXISTS idx_students_dept_sem ON students(department_name, semester);
CREATE INDEX IF NOT EXISTS idx_faculty_fid ON faculty(faculty_id);
CREATE INDEX IF NOT EXISTS idx_courses_code ON courses(code);
CREATE INDEX IF NOT EXISTS idx_courses_dept_sem ON courses(department_name, semester);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance_records(student_enrollment, session_date);
CREATE INDEX IF NOT EXISTS idx_exam_results_enrollment ON exam_results(enrollment);
CREATE INDEX IF NOT EXISTS idx_fee_txns_enrollment ON fee_transactions(enrollment);
