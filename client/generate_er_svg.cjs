const fs = require('fs');

const width = 2400;
const height = 1500;

// Colors
const bg = '#0d1117';
const boxFill = '#161b22';
const boxStroke = '#38bdf8';
const ovalFill = '#0f172a';
const ovalStroke = '#94a3b8';
const pkOvalStroke = '#f59e0b';
const pkOvalFill = '#451a03';
const diamondFill = '#1e293b';
const diamondStroke = '#a855f7';
const lineStroke = '#475569';
const activeLine = '#38bdf8';
const textPrimary = '#f8fafc';
const textSecondary = '#cbd5e1';
const textAccent = '#38bdf8';
const textPk = '#fbbf24';

let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background: ${bg}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.6"/>
    </filter>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
    <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
    </marker>
  </defs>

  <!-- BACKGROUND GRID -->
  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" stroke-width="0.75" stroke-opacity="0.4"/>
  </pattern>
  <rect width="${width}" height="${height}" fill="url(#grid)" />

  <!-- HEADER -->
  <text x="${width / 2}" y="55" fill="#ffffff" font-size="28" font-weight="800" text-anchor="middle" letter-spacing="1">C.K. PITHAWALA COLLEGE OF ENGINEERING &amp; TECHNOLOGY (GTU: 009)</text>
  <text x="${width / 2}" y="88" fill="#38bdf8" font-size="16" font-weight="600" text-anchor="middle" letter-spacing="0.5">SMART AI CAMPUS MANAGEMENT SYSTEM — COMPLETE CHEN NOTATION DATABASE ER DIAGRAM</text>
  <line x1="${width / 2 - 450}" y1="105" x2="${width / 2 + 450}" y2="105" stroke="#334155" stroke-width="1.5"/>

  <!-- LEGEND -->
  <g transform="translate(60, 40)">
    <rect x="0" y="0" width="360" height="75" rx="8" fill="#161b22" stroke="#334155" stroke-width="1" />
    <rect x="15" y="15" width="24" height="14" rx="2" fill="#161b22" stroke="#38bdf8" stroke-width="1.5" />
    <text x="46" y="27" fill="#f8fafc" font-size="12" font-weight="600">Entity Table</text>
    
    <ellipse cx="140" cy="22" rx="14" ry="8" fill="#0f172a" stroke="#94a3b8" stroke-width="1.5" />
    <text x="162" y="27" fill="#f8fafc" font-size="12" font-weight="600">Attribute</text>

    <ellipse cx="235" cy="22" rx="14" ry="8" fill="#451a03" stroke="#f59e0b" stroke-width="1.5" />
    <text x="256" y="27" fill="#fbbf24" font-size="12" font-weight="600">Primary Key (PK)</text>

    <polygon points="27,55 35,46 43,55 35,64" fill="#1e293b" stroke="#a855f7" stroke-width="1.5" />
    <text x="50" y="59" fill="#f8fafc" font-size="12" font-weight="600">Relationship (1:1, 1:N, N:M)</text>
  </g>
`;

// Helper Functions
function drawLine(x1, y1, x2, y2, color = lineStroke, width = 1.5, dashed = false) {
  const dashAttr = dashed ? 'stroke-dasharray="4 4"' : '';
  svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${dashAttr} />\n`;
}

function drawEntity(cx, cy, w, h, name, subtitle = '') {
  const x = cx - w / 2;
  const y = cy - h / 2;
  svg += `
    <g filter="url(#shadow)">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${boxFill}" stroke="${boxStroke}" stroke-width="2.5" />
      <text x="${cx}" y="${subtitle ? cy - 3 : cy + 5}" fill="${textPrimary}" font-size="16" font-weight="700" text-anchor="middle">${name}</text>
      ${subtitle ? `<text x="${cx}" y="${cy + 15}" fill="${textAccent}" font-size="11" font-weight="600" text-anchor="middle">${subtitle}</text>` : ''}
    </g>
  `;
}

function drawAttribute(cx, cy, label, isPk = false, ex, ey) {
  // Line to entity
  drawLine(cx, cy, ex, ey, isPk ? pkOvalStroke : ovalStroke, 1.2);
  const rx = Math.max(38, label.length * 4.6 + 12);
  const ry = 16;
  const fill = isPk ? pkOvalFill : ovalFill;
  const stroke = isPk ? pkOvalStroke : ovalStroke;
  const textCol = isPk ? textPk : textSecondary;
  svg += `
    <g>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${isPk ? 2 : 1.5}" />
      <text x="${cx}" y="${cy + 4}" fill="${textCol}" font-size="11.5" font-weight="${isPk ? '700' : '500'}" text-anchor="middle" ${isPk ? 'text-decoration="underline"' : ''}>${label}</text>
    </g>
  `;
}

function drawDiamond(cx, cy, w, h, label, cardLeft = '', cardRight = '', cardTop = '', cardBottom = '') {
  const p1 = `${cx},${cy - h/2}`;
  const p2 = `${cx + w/2},${cy}`;
  const p3 = `${cx},${cy + h/2}`;
  const p4 = `${cx - w/2},${cy}`;
  svg += `
    <g filter="url(#shadow)">
      <polygon points="${p1} ${p2} ${p3} ${p4}" fill="${diamondFill}" stroke="${diamondStroke}" stroke-width="2" />
      <text x="${cx}" y="${cy + 4}" fill="#e2e8f0" font-size="12" font-weight="700" text-anchor="middle">${label}</text>
      ${cardLeft ? `<text x="${cx - w/2 - 10}" y="${cy - 6}" fill="#f59e0b" font-size="11" font-weight="700">${cardLeft}</text>` : ''}
      ${cardRight ? `<text x="${cx + w/2 + 5}" y="${cy - 6}" fill="#f59e0b" font-size="11" font-weight="700">${cardRight}</text>` : ''}
      ${cardTop ? `<text x="${cx + 6}" y="${cy - h/2 - 6}" fill="#f59e0b" font-size="11" font-weight="700">${cardTop}</text>` : ''}
      ${cardBottom ? `<text x="${cx + 6}" y="${cy + h/2 + 14}" fill="#f59e0b" font-size="11" font-weight="700">${cardBottom}</text>` : ''}
    </g>
  `;
}

// ================= LAYOUT POSITIONS =================

// TIER 1: ROOT USER & AUTH
const usersPos = { x: 1200, y: 220 };
drawEntity(usersPos.x, usersPos.y, 160, 56, 'USERS', 'Authentication Root');
drawAttribute(1050, 150, 'user_id (PK)', true, usersPos.x, usersPos.y);
drawAttribute(1160, 140, 'email', false, usersPos.x, usersPos.y);
drawAttribute(1260, 140, 'password_hash', false, usersPos.x, usersPos.y);
drawAttribute(1370, 150, 'role (Enum)', false, usersPos.x, usersPos.y);
drawAttribute(1200, 115, 'is_2fa_enabled', false, usersPos.x, usersPos.y);

// TIER 2: 3 PORTALS (Students, Faculty, Admins)
const studentsPos = { x: 500, y: 440 };
const facultyPos = { x: 1450, y: 440 };
const adminsPos = { x: 2100, y: 440 };

// Relationship diamonds from USERS to 3 Portals
drawDiamond(850, 330, 80, 44, 'is_a', '1', '1');
drawLine(usersPos.x, usersPos.y, 850, 330);
drawLine(850, 330, studentsPos.x, studentsPos.y);

drawDiamond(1325, 330, 80, 44, 'is_a', '1', '1');
drawLine(usersPos.x, usersPos.y, 1325, 330);
drawLine(1325, 330, facultyPos.x, facultyPos.y);

drawDiamond(1700, 330, 80, 44, 'is_a', '1', '1');
drawLine(usersPos.x, usersPos.y, 1700, 330);
drawLine(1700, 330, adminsPos.x, adminsPos.y);

// STUDENTS ENTITY
drawEntity(studentsPos.x, studentsPos.y, 180, 60, 'STUDENTS', 'Student Portal');
drawAttribute(340, 370, 'enrollment_no (PK)', true, studentsPos.x, studentsPos.y);
drawAttribute(300, 420, 'name', false, studentsPos.x, studentsPos.y);
drawAttribute(300, 470, 'semester', false, studentsPos.x, studentsPos.y);
drawAttribute(340, 520, 'cpi', false, studentsPos.x, studentsPos.y);
drawAttribute(430, 540, 'attendance_pct', false, studentsPos.x, studentsPos.y);
drawAttribute(570, 540, 'mobile', false, studentsPos.x, studentsPos.y);

// FACULTY ENTITY
drawEntity(facultyPos.x, facultyPos.y, 180, 60, 'FACULTY', 'Faculty Portal');
drawAttribute(1360, 520, 'faculty_id (PK)', true, facultyPos.x, facultyPos.y);
drawAttribute(1450, 540, 'name', false, facultyPos.x, facultyPos.y);
drawAttribute(1560, 520, 'designation', false, facultyPos.x, facultyPos.y);
drawAttribute(1640, 470, 'qualification', false, facultyPos.x, facultyPos.y);
drawAttribute(1640, 420, 'specialization', false, facultyPos.x, facultyPos.y);
drawAttribute(1570, 370, 'cabin_room', false, facultyPos.x, facultyPos.y);

// ADMINS ENTITY
drawEntity(adminsPos.x, adminsPos.y, 170, 60, 'ADMINS', 'Admin Portal');
drawAttribute(2000, 370, 'admin_id (PK)', true, adminsPos.x, adminsPos.y);
drawAttribute(2120, 360, 'designation', false, adminsPos.x, adminsPos.y);
drawAttribute(2240, 380, 'permissions', false, adminsPos.x, adminsPos.y);
drawAttribute(2260, 440, 'office_location', false, adminsPos.x, adminsPos.y);

// TIER 3: DEPARTMENTS & COURSES
const deptPos = { x: 1000, y: 640 };
const coursesPos = { x: 1000, y: 880 };

drawEntity(deptPos.x, deptPos.y, 180, 60, 'DEPARTMENTS', 'Academic Units');
drawAttribute(840, 590, 'dept_id (PK)', true, deptPos.x, deptPos.y);
drawAttribute(830, 640, 'dept_name', false, deptPos.x, deptPos.y);
drawAttribute(840, 690, 'gtu_code', false, deptPos.x, deptPos.y);
drawAttribute(960, 570, 'intake_capacity', false, deptPos.x, deptPos.y);

// Relationships for Departments
drawDiamond(750, 540, 90, 44, 'belongs_to', 'N', '1');
drawLine(studentsPos.x, studentsPos.y, 750, 540);
drawLine(750, 540, deptPos.x, deptPos.y);

drawDiamond(1225, 540, 90, 44, 'works_in', '1', 'N');
drawLine(deptPos.x, deptPos.y, 1225, 540);
drawLine(1225, 540, facultyPos.x, facultyPos.y);

// Departments -> Courses (offers 1:N)
drawDiamond(1000, 760, 80, 44, 'offers', '', '', '1', 'N');
drawLine(deptPos.x, deptPos.y, 1000, 760);
drawLine(1000, 760, coursesPos.x, coursesPos.y);

// COURSES ENTITY
drawEntity(coursesPos.x, coursesPos.y, 180, 60, 'COURSES', 'Curriculum Subjects');
drawAttribute(840, 840, 'course_code (PK)', true, coursesPos.x, coursesPos.y);
drawAttribute(830, 890, 'title', false, coursesPos.x, coursesPos.y);
drawAttribute(840, 940, 'credits', false, coursesPos.x, coursesPos.y);
drawAttribute(960, 970, 'semester', false, coursesPos.x, coursesPos.y);
drawAttribute(1060, 970, 'syllabus_url', false, coursesPos.x, coursesPos.y);

// Faculty -> Courses (teaches 1:N)
drawDiamond(1250, 700, 80, 44, 'teaches', 'N', '1');
drawLine(facultyPos.x, facultyPos.y, 1250, 700);
drawLine(1250, 700, coursesPos.x, coursesPos.y);

// Students -> Courses (enrolls N:M)
drawDiamond(750, 700, 80, 44, 'enrolls', 'N', 'M');
drawLine(studentsPos.x, studentsPos.y, 750, 700);
drawLine(750, 700, coursesPos.x, coursesPos.y);

// TIER 4: OPERATIONS (Attendance, Assignments, Exam Results, Fees)
const attendPos = { x: 250, y: 760 };
const asgPos = { x: 500, y: 1040 };
const resultsPos = { x: 1000, y: 1140 };
const feePos = { x: 1550, y: 1040 };

// ATTENDANCE
drawEntity(attendPos.x, attendPos.y, 170, 60, 'ATTENDANCE', 'Daily Class Logs');
drawAttribute(100, 710, 'attendance_id (PK)', true, attendPos.x, attendPos.y);
drawAttribute(90, 760, 'date', false, attendPos.x, attendPos.y);
drawAttribute(100, 810, 'time_slot', false, attendPos.x, attendPos.y);
drawAttribute(190, 840, 'status (P/A/L)', false, attendPos.x, attendPos.y);
drawAttribute(290, 840, 'type (Theory/Lab)', false, attendPos.x, attendPos.y);

drawDiamond(375, 600, 80, 44, 'attends', '1', 'N');
drawLine(studentsPos.x, studentsPos.y, 375, 600);
drawLine(375, 600, attendPos.x, attendPos.y);

drawLine(coursesPos.x, coursesPos.y, attendPos.x, attendPos.y, lineStroke, 1, true);

// ASSIGNMENTS
drawEntity(asgPos.x, asgPos.y, 180, 60, 'ASSIGNMENTS', 'Homework & Submissions');
drawAttribute(340, 1000, 'assign_id (PK)', true, asgPos.x, asgPos.y);
drawAttribute(330, 1050, 'title', false, asgPos.x, asgPos.y);
drawAttribute(340, 1100, 'due_date', false, asgPos.x, asgPos.y);
drawAttribute(430, 1130, 'max_marks', false, asgPos.x, asgPos.y);
drawAttribute(550, 1130, 'submission_url', false, asgPos.x, asgPos.y);

drawDiamond(500, 890, 80, 44, 'submits', '', '', '1', 'N');
drawLine(studentsPos.x, studentsPos.y, 500, 890);
drawLine(500, 890, asgPos.x, asgPos.y);
drawLine(coursesPos.x, coursesPos.y, asgPos.x, asgPos.y);

// EXAM RESULTS
drawEntity(resultsPos.x, resultsPos.y, 180, 60, 'EXAM_RESULTS', 'GTU Marksheets');
drawAttribute(840, 1100, 'result_id (PK)', true, resultsPos.x, resultsPos.y);
drawAttribute(830, 1150, 'spi / cpi', false, resultsPos.x, resultsPos.y);
drawAttribute(840, 1200, 'grade_points', false, resultsPos.x, resultsPos.y);
drawAttribute(960, 1230, 'semester', false, resultsPos.x, resultsPos.y);
drawAttribute(1070, 1230, 'exam_term', false, resultsPos.x, resultsPos.y);

drawDiamond(1000, 1010, 80, 44, 'evaluates', '', '', '1', 'N');
drawLine(coursesPos.x, coursesPos.y, 1000, 1010);
drawLine(1000, 1010, resultsPos.x, resultsPos.y);
drawLine(studentsPos.x, studentsPos.y, resultsPos.x, resultsPos.y, lineStroke, 1, true);

// FEE LEDGER
drawEntity(feePos.x, feePos.y, 180, 60, 'FEE_LEDGER', 'Tuition & Accounts');
drawAttribute(1710, 990, 'ledger_id (PK)', true, feePos.x, feePos.y);
drawAttribute(1720, 1040, 'total_due', false, feePos.x, feePos.y);
drawAttribute(1710, 1090, 'total_paid', false, feePos.x, feePos.y);
drawAttribute(1640, 1130, 'payment_status', false, feePos.x, feePos.y);
drawAttribute(1500, 1130, 'receipt_no', false, feePos.x, feePos.y);

drawDiamond(1050, 480, 80, 44, 'pays', '1', '1');
drawLine(studentsPos.x, studentsPos.y, 1050, 480);
drawLine(1050, 480, feePos.x, feePos.y);

// TIER 5: SERVICES (Library, Notices, Admissions)
const libPos = { x: 250, y: 1300 };
const noticePos = { x: 1950, y: 760 };
const admPos = { x: 1950, y: 1140 };

// LIBRARY
drawEntity(libPos.x, libPos.y, 170, 60, 'LIBRARY_BOOKS', 'Central Library');
drawAttribute(90, 1250, 'book_id (PK)', true, libPos.x, libPos.y);
drawAttribute(80, 1300, 'title', false, libPos.x, libPos.y);
drawAttribute(90, 1350, 'author', false, libPos.x, libPos.y);
drawAttribute(180, 1390, 'isbn', false, libPos.x, libPos.y);
drawAttribute(290, 1390, 'due_date', false, libPos.x, libPos.y);

drawDiamond(250, 1040, 80, 44, 'borrows', '', '', 'N', 'M');
drawLine(studentsPos.x, studentsPos.y, 250, 1040);
drawLine(250, 1040, libPos.x, libPos.y);

// NOTICES
drawEntity(noticePos.x, noticePos.y, 170, 60, 'NOTICES', 'Official Circulars');
drawAttribute(2110, 710, 'notice_id (PK)', true, noticePos.x, noticePos.y);
drawAttribute(2120, 760, 'title', false, noticePos.x, noticePos.y);
drawAttribute(2110, 810, 'category', false, noticePos.x, noticePos.y);
drawAttribute(2030, 840, 'publish_date', false, noticePos.x, noticePos.y);
drawAttribute(1910, 840, 'is_urgent', false, noticePos.x, noticePos.y);

drawDiamond(1550, 760, 90, 44, 'publishes', '1', 'N');
drawLine(deptPos.x, deptPos.y, 1550, 760);
drawLine(1550, 760, noticePos.x, noticePos.y);
drawLine(adminsPos.x, adminsPos.y, noticePos.x, noticePos.y);

// ADMISSIONS / PUBLIC INQUIRIES
drawEntity(admPos.x, admPos.y, 180, 60, 'ADMISSIONS_LEADS', 'Public Inquiries Desk');
drawAttribute(2120, 1090, 'inquiry_id (PK)', true, admPos.x, admPos.y);
drawAttribute(2140, 1140, 'name', false, admPos.x, admPos.y);
drawAttribute(2120, 1190, 'email', false, admPos.x, admPos.y);
drawAttribute(2040, 1230, 'phone', false, admPos.x, admPos.y);
drawAttribute(1910, 1230, 'target_branch', false, admPos.x, admPos.y);

drawDiamond(1950, 950, 90, 44, 'routes_to', '', '', '1', '1');
drawLine(adminsPos.x, adminsPos.y, 1950, 950);
drawLine(1950, 950, admPos.x, admPos.y);

svg += `\n</svg>`;

fs.writeFileSync('C:/Users/Admin/Desktop/CKPCET-Smart-AI-Campus/client/public/ckpcet_er_diagram_perfect.svg', svg, 'utf8');
console.log('Vector SVG ER Diagram written successfully!');
