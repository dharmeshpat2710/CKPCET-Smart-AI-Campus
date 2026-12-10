import { campusStore } from "../data/store.js";
import { xBase } from "../config/xbase.js";

// 1. Get Campus Administrative Stats
export const getAdminStats = async (req, res) => {
  try {
    const stats = campusStore.getCampusStats();
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. READ: Get All Students (55 Students with filtering & search directly from PostgreSQL)
export const getAllStudents = async (req, res) => {
  try {
    let students = null;

    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql("SELECT * FROM students ORDER BY id ASC;");
        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          students = pgRes.rows;
          if (req.query.department) {
            students = students.filter((s) =>
              s.department_name?.toLowerCase().includes(req.query.department.toLowerCase())
            );
          }
          if (req.query.semester) {
            students = students.filter((s) => s.semester === parseInt(req.query.semester));
          }
          if (req.query.search) {
            const q = req.query.search.toLowerCase();
            students = students.filter(
              (s) => s.name?.toLowerCase().includes(q) || s.enrollment?.includes(q)
            );
          }
        }
      } catch (err) {
        console.warn("PostgreSQL query fallback to store:", err.message);
      }
    }

    if (!students) {
      students = campusStore.getStudents(req.query);
    }

    res.json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. CREATE: Register New Student (PostgreSQL INSERT + In-Memory Store)
export const registerStudent = async (req, res) => {
  try {
    const {
      name,
      enrollment,
      department,
      semester,
      division,
      email,
      cpi,
      attendance,
      mobile,
      blood_group,
      admission_year,
      address,
      status,
      fee_status,
    } = req.body;

    if (!name || !enrollment) {
      return res.status(400).json({ success: false, message: "Name and enrollment number are required." });
    }

    const finalEmail = (email && email.trim()) || `${enrollment}@ckpcet.ac.in`;
    const finalDept = department || "Information Technology";
    const finalSem = parseInt(semester) || 5;
    const finalCpi = parseFloat(cpi) || 8.0;
    const finalAttendance = parseFloat(String(attendance || 85).replace("%", "")) || 85.0;
    const finalMobile = mobile || "+91 98251 08121";
    const finalStatus = status || "Active";
    const finalFeeStatus = fee_status || "Paid";

    const newStudent = {
      id: campusStore.students.length + 1,
      enrollment,
      name,
      email: finalEmail,
      college_email: finalEmail,
      department_name: finalDept,
      semester: finalSem,
      division: division || "A",
      batch: "A1",
      cpi: finalCpi,
      spi: finalCpi,
      cumulative_attendance: finalAttendance,
      mobile: finalMobile,
      blood_group: blood_group || "B+",
      admission_year: parseInt(admission_year) || 2024,
      address: address || "Surat, Gujarat",
      status: finalStatus,
      fee_status: finalFeeStatus,
    };

    // Insert into PostgreSQL if connected
    if (xBase.isPostgresConnected) {
      try {
        // 1. Ensure user account exists so student can login
        await xBase.sql(
          `INSERT INTO users (id, email, password_hash, role, name, enrollment, department, status)
           VALUES ($1, $2, 'student123', 'student', $3, $4, $5, 'Active')
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email;`,
          [`USR_${enrollment}`, finalEmail, name, enrollment, finalDept]
        ).catch(() => {});

        // 2. Insert into students table
        await xBase.sql(
          `INSERT INTO students (enrollment, name, email, college_email, department_name, semester, division, batch, cpi, spi, cumulative_attendance, mobile, blood_group, admission_year, address, fee_status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
           ON CONFLICT (enrollment) DO UPDATE SET 
             name = EXCLUDED.name, 
             email = EXCLUDED.email, 
             college_email = EXCLUDED.college_email,
             department_name = EXCLUDED.department_name,
             semester = EXCLUDED.semester,
             division = EXCLUDED.division,
             cpi = EXCLUDED.cpi, 
             spi = EXCLUDED.spi,
             cumulative_attendance = EXCLUDED.cumulative_attendance,
             mobile = EXCLUDED.mobile,
             fee_status = EXCLUDED.fee_status;`,
          [
            newStudent.enrollment,
            newStudent.name,
            newStudent.email,
            newStudent.college_email,
            newStudent.department_name,
            newStudent.semester,
            newStudent.division,
            newStudent.batch,
            newStudent.cpi,
            newStudent.spi,
            newStudent.cumulative_attendance,
            newStudent.mobile,
            newStudent.blood_group,
            newStudent.admission_year,
            newStudent.address,
            newStudent.fee_status,
          ]
        );

        // 3. Create default fee account entry
        await xBase.sql(
          `INSERT INTO fee_accounts (enrollment, term_fee, paid_amount, due_balance, status)
           VALUES ($1, 46200, 46200, 0, $2)
           ON CONFLICT (enrollment) DO NOTHING;`,
          [enrollment, finalFeeStatus]
        ).catch(() => {});

        // 4. Create default exam result entry
        await xBase.sql(
          `INSERT INTO exam_results (enrollment, semester, spi, cpi, total_credits, earned_credits, status, exam_session)
           VALUES ($1, $2, $3, $4, 24, 24, 'PASS', 'Summer 2026')
           ON CONFLICT (enrollment, semester) DO NOTHING;`,
          [enrollment, finalSem, finalCpi, finalCpi]
        ).catch(() => {});
      } catch (dbErr) {
        console.warn("PostgreSQL student insert warning:", dbErr.message);
      }
    }

    // Insert or update in store
    const existingIdx = campusStore.students.findIndex((s) => s.enrollment === enrollment);
    if (existingIdx !== -1) {
      campusStore.students[existingIdx] = { ...campusStore.students[existingIdx], ...newStudent };
    } else {
      campusStore.students.unshift(newStudent);
    }

    res.status(201).json({
      success: true,
      message: `Student ${name} (${enrollment}) successfully created in database.`,
      student: newStudent,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. UPDATE: Update Student Details (PostgreSQL UPDATE + In-Memory Store)
export const updateStudent = async (req, res) => {
  try {
    const { enrollment } = req.params;
    const updates = req.body;

    const studentIndex = campusStore.students.findIndex((s) => s.enrollment === enrollment);
    if (studentIndex === -1) {
      return res.status(404).json({ success: false, message: `Student with enrollment ${enrollment} not found.` });
    }

    const current = campusStore.students[studentIndex];
    const email = updates.email || updates.college_email || current.email || `${enrollment}@ckpcet.ac.in`;
    const college_email = updates.college_email || updates.email || current.college_email || `${enrollment}@ckpcet.ac.in`;
    const cpi = updates.cpi !== undefined ? parseFloat(updates.cpi) : (current.cpi || 8.0);
    const attendance = updates.attendance !== undefined
      ? parseFloat(String(updates.attendance).replace("%", ""))
      : (current.cumulative_attendance || 85.0);
    const mobile = updates.mobile || current.mobile || "+91 98251 08121";
    const status = updates.status || current.status || "Active";
    const department_name = updates.department || updates.department_name || current.department_name || "Information Technology";
    const semester = updates.semester ? parseInt(updates.semester) : (current.semester || 5);
    const division = updates.division || current.division || "A";

    // Update in store
    const updated = {
      ...current,
      ...updates,
      name: updates.name || current.name,
      email,
      college_email,
      department_name,
      semester,
      division,
      cpi,
      spi: updates.spi ? parseFloat(updates.spi) : (current.spi || cpi),
      cumulative_attendance: attendance,
      mobile,
      status,
      fee_status: updates.fee_status || current.fee_status || "Paid",
    };
    campusStore.students[studentIndex] = updated;

    // Update in PostgreSQL if connected
    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `UPDATE students 
           SET name = $1, 
               email = $2, 
               college_email = $3, 
               department_name = $4, 
               semester = $5, 
               division = $6, 
               cpi = $7, 
               cumulative_attendance = $8,
               mobile = $9,
               fee_status = $10
           WHERE enrollment = $11;`,
          [
            updated.name,
            updated.email,
            updated.college_email,
            updated.department_name,
            updated.semester,
            updated.division,
            updated.cpi,
            updated.cumulative_attendance,
            updated.mobile,
            updated.fee_status,
            enrollment
          ]
        );

        // Also update users table if user exists
        await xBase.sql(
          `UPDATE users SET name = $1, email = $2 WHERE enrollment = $3;`,
          [updated.name, updated.email, enrollment]
        ).catch(() => {});
      } catch (dbErr) {
        console.warn("PostgreSQL student update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Student ${enrollment} successfully updated in database.`,
      student: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. DELETE: Remove Student (PostgreSQL DELETE + In-Memory Store)
export const deleteStudent = async (req, res) => {
  try {
    const { enrollment } = req.params;

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Enrollment number is required." });
    }

    let deletedFromDb = false;
    let removedName = "Student";

    // 1. Delete in PostgreSQL if connected
    if (xBase.isPostgresConnected) {
      try {
        // Query student name first
        const stuRes = await xBase.sql("SELECT name FROM students WHERE enrollment = $1;", [enrollment]);
        if (stuRes && stuRes.rows && stuRes.rows.length > 0) {
          removedName = stuRes.rows[0].name;
        }

        // Delete all dependent child records
        await xBase.sql("DELETE FROM attendance_records WHERE student_enrollment = $1;", [enrollment]).catch(() => {});
        await xBase.sql("DELETE FROM course_enrollments WHERE student_enrollment = $1;", [enrollment]).catch(() => {});
        await xBase.sql("DELETE FROM exam_results WHERE enrollment = $1;", [enrollment]).catch(() => {});
        await xBase.sql("DELETE FROM fee_transactions WHERE enrollment = $1;", [enrollment]).catch(() => {});
        await xBase.sql("DELETE FROM fee_accounts WHERE enrollment = $1;", [enrollment]).catch(() => {});

        // Delete student record
        const delRes = await xBase.sql("DELETE FROM students WHERE enrollment = $1;", [enrollment]);
        if (delRes && delRes.rowCount > 0) {
          deletedFromDb = true;
        }

        // Delete linked user login account
        await xBase.sql("DELETE FROM users WHERE enrollment = $1 OR id = $2;", [enrollment, `USR_${enrollment}`]).catch(() => {});
      } catch (dbErr) {
        console.error("PostgreSQL student delete error:", dbErr.message);
        return res.status(500).json({ success: false, message: `Database delete error: ${dbErr.message}` });
      }
    }

    // 2. Remove from in-memory store
    const studentIndex = campusStore.students.findIndex((s) => s.enrollment === enrollment);
    if (studentIndex !== -1) {
      const removed = campusStore.students.splice(studentIndex, 1)[0];
      removedName = removed.name || removedName;
    }

    if (!deletedFromDb && studentIndex === -1) {
      return res.status(404).json({ success: false, message: `Student with enrollment ${enrollment} not found in database.` });
    }

    res.json({
      success: true,
      message: `Student ${removedName} (${enrollment}) permanently deleted from database.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 6. READ: Get All Faculty (50 Faculty records directly from PostgreSQL)
export const getAllFaculty = async (req, res) => {
  try {
    let faculty = null;

    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql("SELECT * FROM faculty ORDER BY id ASC;");
        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          faculty = pgRes.rows;
          if (req.query.department) {
            faculty = faculty.filter((f) =>
              f.department_name?.toLowerCase().includes(req.query.department.toLowerCase())
            );
          }
          if (req.query.search) {
            const q = req.query.search.toLowerCase();
            faculty = faculty.filter(
              (f) => f.name?.toLowerCase().includes(q) || f.faculty_id?.toLowerCase().includes(q)
            );
          }
        }
      } catch (err) {
        console.warn("PostgreSQL faculty query fallback to store:", err.message);
      }
    }

    if (!faculty) {
      faculty = campusStore.getFacultyList(req.query);
    }

    res.json({
      success: true,
      count: faculty.length,
      faculty,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 7. Full Database Backup Snapshot
export const getDatabaseBackup = async (req, res) => {
  try {
    const snapshot = {
      institution: "C.K. Pithawala College of Engineering & Technology, Surat",
      gtuInstituteCode: "009",
      timestamp: new Date().toISOString(),
      databaseSchemaVersion: "5.0",
      databases: {
        postgresql: {
          connected: xBase.isPostgresConnected,
          tables: ["departments", "users", "students", "faculty", "courses", "attendance_records", "exam_results", "fee_transactions"],
        },
        mongodb: {
          connected: xBase.isMongoConnected,
          collections: ["notices", "assignments", "study_materials", "inquiries"],
        },
        basex: {
          connected: xBase.isBaseXConnected,
          url: "http://localhost:8080",
        },
      },
      counts: {
        students: campusStore.students.length,
        faculty: campusStore.faculty.length,
        courses: campusStore.courses.length,
        notices: campusStore.notices.length,
        assignments: campusStore.assignments.length,
      },
    };

    res.json({ success: true, snapshot });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 8. FACULTY CRUD OPERATIONS (PostgreSQL)
// ==========================================
export const addFaculty = async (req, res) => {
  try {
    const { id, faculty_id, name, designation, department, email, phone, subjects, status } = req.body;
    const fid = (id && String(id).trim()) || (faculty_id && String(faculty_id).trim()) || `FAC${Math.floor(1000 + Math.random() * 9000)}`;

    const newFac = {
      id: fid,
      faculty_id: fid,
      name: name || "Faculty Member",
      designation: designation || "Assistant Professor",
      department_name: department || "Information Technology",
      department: department || "Information Technology",
      email: email || `${fid.toLowerCase()}@ckpcet.ac.in`,
      mobile: phone || "+91 98251 08121",
      phone: phone || "+91 98251 08121",
      specialization: subjects || "Core Engineering",
      subjects: subjects || "Core Engineering",
      status: status || "Active"
    };

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `INSERT INTO users (id, email, password_hash, role, name, faculty_id, department, status)
           VALUES ($1, $2, 'faculty123', 'faculty', $3, $4, $5, 'Active')
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email;`,
          [`USR_${fid}`, newFac.email, newFac.name, fid, newFac.department_name]
        ).catch(() => {});

        await xBase.sql(
          `INSERT INTO faculty (faculty_id, name, designation, department_name, email, mobile, specialization)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (faculty_id) DO UPDATE 
           SET name = EXCLUDED.name, designation = EXCLUDED.designation, department_name = EXCLUDED.department_name, email = EXCLUDED.email, mobile = EXCLUDED.mobile, specialization = EXCLUDED.specialization;`,
          [newFac.faculty_id, newFac.name, newFac.designation, newFac.department_name, newFac.email, newFac.mobile, newFac.specialization]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL faculty insert warning:", dbErr.message);
      }
    }

    const existingIdx = campusStore.faculty.findIndex((f) => f.id === fid || f.faculty_id === fid);
    if (existingIdx !== -1) {
      campusStore.faculty[existingIdx] = newFac;
    } else {
      campusStore.faculty.unshift(newFac);
    }

    res.status(201).json({
      success: true,
      message: `Faculty ${newFac.name} (${fid}) added successfully.`,
      faculty: newFac,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, designation, department, email, phone, subjects, status } = req.body;

    let updated = null;
    const idx = campusStore.faculty.findIndex(
      (f) => String(f.faculty_id) === String(id) || String(f.id) === String(id)
    );

    if (idx !== -1) {
      const cur = campusStore.faculty[idx];
      updated = {
        ...cur,
        name: name || cur.name,
        designation: designation || cur.designation,
        department_name: department || cur.department_name || cur.department,
        department: department || cur.department || cur.department_name,
        email: email || cur.email,
        mobile: phone || cur.mobile || cur.phone,
        specialization: subjects || cur.specialization || cur.subjects,
        status: status || cur.status || "Active",
      };
      campusStore.faculty[idx] = updated;
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `UPDATE faculty 
           SET name = COALESCE($1, name),
               designation = COALESCE($2, designation),
               department_name = COALESCE($3, department_name),
               email = COALESCE($4, email),
               mobile = COALESCE($5, mobile),
               specialization = COALESCE($6, specialization)
           WHERE faculty_id = $7 OR id::text = $7;`,
          [name, designation, department, email, phone, subjects, id]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL faculty update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Faculty ${id} updated successfully.`,
      faculty: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteFaculty = async (req, res) => {
  try {
    const { id } = req.params;

    const idx = campusStore.faculty.findIndex(
      (f) => String(f.faculty_id) === String(id) || String(f.id) === String(id)
    );
    if (idx !== -1) {
      campusStore.faculty.splice(idx, 1);
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql("DELETE FROM faculty WHERE faculty_id = $1 OR id::text = $1;", [id]);
      } catch (dbErr) {
        console.warn("PostgreSQL faculty delete warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Faculty ${id} deleted successfully.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 9. DEPARTMENTS CRUD OPERATIONS (PostgreSQL)
// ==========================================
export const getAllDepartments = async (req, res) => {
  try {
    let depts = null;
    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql("SELECT * FROM departments ORDER BY id ASC;");
        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          depts = pgRes.rows.map((d) => ({
            id: d.code || `D0${d.id}`,
            name: d.name,
            hod: d.hod_name || "Dr. HOD",
            faculty: 12,
            students: (d.intake || 60) * 4,
            intake: d.intake || 60,
            labs: 8,
          }));
        }
      } catch (err) {
        console.warn("PostgreSQL departments query fallback:", err.message);
      }
    }

    if (!depts || depts.length === 0) {
      depts = campusStore.getDepartments();
    }

    res.json({ success: true, count: depts.length, departments: depts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addDepartment = async (req, res) => {
  try {
    const { id, name, hod, intake, labs, students, faculty } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: "Department name is required." });
    }
    const code = (id && String(id).trim()) || name.slice(0, 4).toUpperCase();

    const newDept = {
      id: code,
      code,
      name,
      hod: hod || "Dr. Faculty Head",
      faculty: faculty || 10,
      students: students || 240,
      intake: parseInt(intake) || 60,
      labs: labs || 6,
    };

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `INSERT INTO departments (code, name, hod_name, intake, established_year)
           VALUES ($1, $2, $3, $4, 1998)
           ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, hod_name = EXCLUDED.hod_name, intake = EXCLUDED.intake;`,
          [code, name, newDept.hod, newDept.intake]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL department insert warning:", dbErr.message);
      }
    }

    const existingIdx = campusStore.departments.findIndex((d) => d.id === code || d.code === code);
    if (existingIdx !== -1) {
      campusStore.departments[existingIdx] = newDept;
    } else {
      campusStore.departments.push(newDept);
    }

    res.status(201).json({
      success: true,
      message: `Department ${name} added successfully.`,
      department: newDept,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, hod, intake, labs, students, faculty } = req.body;

    const idx = campusStore.departments.findIndex((d) => d.id === id || d.code === id);
    let updated = null;
    if (idx !== -1) {
      const cur = campusStore.departments[idx];
      updated = {
        ...cur,
        name: name || cur.name,
        hod: hod || cur.hod,
        intake: intake ? parseInt(intake) : cur.intake,
        labs: labs !== undefined ? labs : cur.labs,
        students: students !== undefined ? students : cur.students,
        faculty: faculty !== undefined ? faculty : cur.faculty,
      };
      campusStore.departments[idx] = updated;
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `UPDATE departments 
           SET name = COALESCE($1, name),
               hod_name = COALESCE($2, hod_name),
               intake = COALESCE($3, intake)
           WHERE code = $4 OR id::text = $4;`,
          [name, hod, intake ? parseInt(intake) : null, id]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL department update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Department ${id} updated successfully.`,
      department: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    const idx = campusStore.departments.findIndex((d) => d.id === id || d.code === id);
    if (idx !== -1) {
      campusStore.departments.splice(idx, 1);
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql("DELETE FROM departments WHERE code = $1 OR id::text = $1;", [id]);
      } catch (dbErr) {
        console.warn("PostgreSQL department delete warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Department ${id} deleted successfully.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 10. COURSES CRUD OPERATIONS (PostgreSQL)
// ==========================================
export const getAllCourses = async (req, res) => {
  try {
    let courses = null;
    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql("SELECT * FROM courses ORDER BY id ASC;");
        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          courses = pgRes.rows.map((c) => ({
            code: c.code,
            name: c.name,
            department: c.department_name || "Information Technology",
            semester: c.semester || 5,
            credits: c.credits || 4,
            faculty: c.faculty_name || "Prof. Suhani Chauhan",
          }));
        }
      } catch (err) {
        console.warn("PostgreSQL courses query fallback:", err.message);
      }
    }

    if (!courses || courses.length === 0) {
      courses = campusStore.getCourses();
    }

    res.json({ success: true, count: courses.length, courses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addCourse = async (req, res) => {
  try {
    const { code, name, department, semester, credits, faculty } = req.body;
    if (!code || !name) {
      return res.status(400).json({ success: false, message: "Course Code and Name are required." });
    }

    const newCourse = {
      code,
      name,
      short_name: name.split(" ").map((w) => w[0]).join("").slice(0, 6).toUpperCase(),
      department_name: department || "Information Technology",
      department: department || "Information Technology",
      semester: parseInt(semester) || 5,
      credits: parseInt(credits) || 4,
      faculty_name: faculty || "Prof. Faculty",
      faculty: faculty || "Prof. Faculty",
    };

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `INSERT INTO courses (code, name, short_name, department_name, semester, credits, faculty_name)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (code) DO UPDATE 
           SET name = EXCLUDED.name, department_name = EXCLUDED.department_name, semester = EXCLUDED.semester, credits = EXCLUDED.credits, faculty_name = EXCLUDED.faculty_name;`,
          [newCourse.code, newCourse.name, newCourse.short_name, newCourse.department_name, newCourse.semester, newCourse.credits, newCourse.faculty_name]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL course insert warning:", dbErr.message);
      }
    }

    const cIdx = campusStore.courses.findIndex((c) => c.code === code);
    if (cIdx !== -1) {
      campusStore.courses[cIdx] = newCourse;
    } else {
      campusStore.courses.unshift(newCourse);
    }

    res.status(201).json({
      success: true,
      message: `Course ${name} (${code}) added successfully.`,
      course: newCourse,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCourse = async (req, res) => {
  try {
    const { code } = req.params;
    const { name, department, semester, credits, faculty } = req.body;

    const idx = campusStore.courses.findIndex((c) => c.code === code);
    let updated = null;
    if (idx !== -1) {
      const cur = campusStore.courses[idx];
      updated = {
        ...cur,
        name: name || cur.name,
        department_name: department || cur.department_name || cur.department,
        department: department || cur.department || cur.department_name,
        semester: semester ? parseInt(semester) : cur.semester,
        credits: credits ? parseInt(credits) : cur.credits,
        faculty_name: faculty || cur.faculty_name || cur.faculty,
        faculty: faculty || cur.faculty || cur.faculty_name,
      };
      campusStore.courses[idx] = updated;
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `UPDATE courses 
           SET name = COALESCE($1, name),
               department_name = COALESCE($2, department_name),
               semester = COALESCE($3, semester),
               credits = COALESCE($4, credits),
               faculty_name = COALESCE($5, faculty_name)
           WHERE code = $6;`,
          [name, department, semester ? parseInt(semester) : null, credits ? parseInt(credits) : null, faculty, code]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL course update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Course ${code} updated successfully.`,
      course: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteCourse = async (req, res) => {
  try {
    const { code } = req.params;

    const idx = campusStore.courses.findIndex((c) => c.code === code);
    if (idx !== -1) {
      campusStore.courses.splice(idx, 1);
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql("DELETE FROM courses WHERE code = $1;", [code]);
      } catch (dbErr) {
        console.warn("PostgreSQL course delete warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Course ${code} deleted successfully.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 11. RESULTS CRUD OPERATIONS (PostgreSQL)
// ==========================================
export const getAllResults = async (req, res) => {
  try {
    let results = [];
    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql(`
          SELECT s.enrollment, s.name, s.department_name, s.semester, s.spi, s.cpi
          FROM students s
          WHERE s.spi IS NOT NULL AND s.spi > 0
          ORDER BY s.id ASC;
        `);
        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          results = pgRes.rows.map((s) => {
            const spiNum = parseFloat(s.spi);
            const cpiNum = parseFloat(s.cpi) || spiNum;
            return {
              enrollment: s.enrollment,
              name: s.name,
              department: s.department_name || "Information Technology",
              semester: s.semester || 5,
              spi: spiNum.toFixed(2),
              cpi: cpiNum.toFixed(2),
              status: cpiNum >= 8.5 ? "Distinction" : cpiNum >= 7.0 ? "First Class" : "Pass",
            };
          });
        }
      } catch (err) {
        console.warn("PostgreSQL results query fallback:", err.message);
      }
    }

    if (!results || results.length === 0) {
      results = campusStore.students
        .filter((s) => s.spi !== undefined && s.spi !== null && parseFloat(s.spi) > 0)
        .map((s) => ({
          enrollment: s.enrollment,
          name: s.name,
          department: s.department_name || "Information Technology",
          semester: s.semester || 5,
          spi: parseFloat(s.spi).toFixed(2),
          cpi: parseFloat(s.cpi || s.spi).toFixed(2),
          status: parseFloat(s.cpi || s.spi) >= 8.5 ? "Distinction" : "First Class",
        }));
    }

    res.json({ success: true, count: results.length, results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateResult = async (req, res) => {
  try {
    const enrollment = req.params.enrollment || req.body.enrollment;
    const { spi, cpi, name, department, semester, status } = req.body;

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Enrollment number is required." });
    }

    const spiNum = parseFloat(spi) || 8.0;
    const cpiNum = parseFloat(cpi) || 8.0;
    const semNum = parseInt(semester) || 5;
    const stuName = name || `Student ${enrollment}`;
    const deptName = department || "Information Technology";
    const resStatus = status || (cpiNum >= 8.5 ? "Distinction" : cpiNum >= 7.0 ? "First Class" : "Pass");

    // Update in store
    const student = campusStore.students.find((s) => s.enrollment === enrollment);
    if (student) {
      student.spi = spiNum;
      student.cpi = cpiNum;
      if (name) student.name = name;
      if (department) student.department_name = department;
      if (semester) student.semester = semNum;
    } else {
      campusStore.students.unshift({
        id: campusStore.students.length + 1,
        enrollment,
        name: stuName,
        email: `${enrollment}@ckpcet.ac.in`,
        department_name: deptName,
        semester: semNum,
        spi: spiNum,
        cpi: cpiNum,
        cumulative_attendance: 85.0,
        mobile: "+91 98251 08121",
        status: "Active",
        fee_status: "Paid",
      });
    }

    // Update in PostgreSQL
    if (xBase.isPostgresConnected) {
      try {
        const stuCheck = await xBase.sql("SELECT enrollment FROM students WHERE enrollment = $1;", [enrollment]);
        if (!stuCheck.rows || stuCheck.rows.length === 0) {
          await xBase.sql(
            `INSERT INTO students (enrollment, name, email, department_name, semester, spi, cpi, status, fee_status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'Active', 'Paid')
             ON CONFLICT (enrollment) DO UPDATE SET spi = EXCLUDED.spi, cpi = EXCLUDED.cpi;`,
            [enrollment, stuName, `${enrollment}@ckpcet.ac.in`, deptName, semNum, spiNum, cpiNum]
          );
        } else {
          await xBase.sql(
            `UPDATE students 
             SET spi = $1, 
                 cpi = $2,
                 name = COALESCE($3, name),
                 department_name = COALESCE($4, department_name),
                 semester = COALESCE($5, semester)
             WHERE enrollment = $6;`,
            [spiNum, cpiNum, name || null, department || null, semester ? semNum : null, enrollment]
          );
        }

        await xBase.sql(
          `INSERT INTO exam_results (enrollment, semester, spi, cpi, total_credits, earned_credits, status, exam_session)
           VALUES ($1, $2, $3, $4, 24, 24, $5, 'Summer 2026')
           ON CONFLICT (enrollment, semester) DO UPDATE 
           SET spi = EXCLUDED.spi, cpi = EXCLUDED.cpi, status = EXCLUDED.status;`,
          [enrollment, semNum, spiNum, cpiNum, resStatus]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL result update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Grade marksheet for student ${enrollment} updated successfully.`,
      result: { enrollment, name: stuName, department: deptName, semester: semNum, spi: spiNum.toFixed(2), cpi: cpiNum.toFixed(2), status: resStatus },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteResult = async (req, res) => {
  try {
    const { enrollment } = req.params;

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Enrollment number is required." });
    }

    // 1. Update in memory store
    const student = campusStore.students.find((s) => s.enrollment === enrollment);
    if (student) {
      student.spi = 0.0;
      student.cpi = 0.0;
    }

    // 2. Update in PostgreSQL
    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql("UPDATE students SET spi = 0.00, cpi = 0.00 WHERE enrollment = $1;", [enrollment]);
        await xBase.sql("DELETE FROM exam_results WHERE enrollment = $1;", [enrollment]).catch(() => {});
      } catch (dbErr) {
        console.error("PostgreSQL result delete error:", dbErr.message);
        return res.status(500).json({ success: false, message: dbErr.message });
      }
    }

    res.json({ success: true, message: `Exam marksheet result for student ${enrollment} deleted successfully.` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 12. FEES CRUD OPERATIONS (PostgreSQL)
// ==========================================
export const getAllFees = async (req, res) => {
  try {
    let fees = [];
    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql(
          `SELECT s.enrollment, s.name, s.department_name as department, s.semester, s.fee_status,
                  COALESCE(fa.term_fee, 46200) as total,
                  COALESCE(fa.paid_amount, CASE WHEN s.fee_status = 'Paid' THEN 46200 ELSE 0 END) as paid,
                  COALESCE(fa.due_balance, CASE WHEN s.fee_status = 'Paid' THEN 0 ELSE 46200 END) as due
           FROM students s
           LEFT JOIN fee_accounts fa ON s.enrollment = fa.enrollment
           ORDER BY s.id ASC;`
        );

        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          fees = pgRes.rows.map((f, idx) => ({
            enrollment: f.enrollment,
            name: f.name,
            department: f.department || "Information Technology",
            semester: f.semester || 5,
            total: `₹${Number(f.total).toLocaleString("en-IN")}`,
            paid: `₹${Number(f.paid).toLocaleString("en-IN")}`,
            due: `₹${Number(f.due).toLocaleString("en-IN")}`,
            status: f.fee_status || (Number(f.due) === 0 ? "Paid" : "Pending"),
            txnId: `TXN${984320000 + idx}`,
          }));
        }
      } catch (err) {
        console.warn("PostgreSQL fees query fallback:", err.message);
      }
    }

    if (fees.length === 0) {
      fees = campusStore.students.map((s, idx) => ({
        enrollment: s.enrollment,
        name: s.name,
        department: s.department_name || "Information Technology",
        semester: s.semester || 5,
        total: "₹46,200",
        paid: s.fee_status === "Paid" ? "₹46,200" : "₹0",
        due: s.fee_status === "Paid" ? "₹0" : "₹46,200",
        status: s.fee_status || "Paid",
        txnId: `TXN${984320000 + idx}`,
      }));
    }

    res.json({ success: true, count: fees.length, fees });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFee = async (req, res) => {
  try {
    const enrollment = req.params.enrollment || req.body.enrollment;
    const { status, total, paid, due, txnId, name, department, semester } = req.body;

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Enrollment number is required." });
    }

    const rawTotal = parseFloat(String(total || "46200").replace(/[^0-9.]/g, "")) || 46200;
    const rawPaid = parseFloat(String(paid || (status === "Paid" ? rawTotal : 0)).replace(/[^0-9.]/g, "")) || 0;
    const rawDue = parseFloat(String(due || (rawTotal - rawPaid)).replace(/[^0-9.]/g, "")) || 0;
    const finalStatus = status || (rawDue === 0 ? "Paid" : rawPaid > 0 ? "Partial" : "Pending");
    const stuName = name || `Student ${enrollment}`;
    const deptName = department || "Information Technology";
    const semNum = parseInt(semester) || 5;

    // Update in store
    const student = campusStore.students.find((s) => s.enrollment === enrollment);
    if (student) {
      student.fee_status = finalStatus;
      if (name) student.name = name;
      if (department) student.department_name = department;
      if (semester) student.semester = semNum;
    }
    if (campusStore.studentProfile && campusStore.studentProfile.enrollment === enrollment) {
      campusStore.studentProfile.feeStatus = finalStatus;
    }
    if (!student) {
      campusStore.students.unshift({
        id: campusStore.students.length + 1,
        enrollment,
        name: stuName,
        email: `${enrollment}@ckpcet.ac.in`,
        department_name: deptName,
        semester: semNum,
        fee_status: finalStatus,
        status: "Active",
        spi: 8.0,
        cpi: 8.0,
        cumulative_attendance: 85.0,
        mobile: "+91 98251 08121",
      });
    }

    // Update in PostgreSQL
    if (xBase.isPostgresConnected) {
      try {
        const stuCheck = await xBase.sql("SELECT enrollment FROM students WHERE enrollment = $1;", [enrollment]);
        if (!stuCheck.rows || stuCheck.rows.length === 0) {
          await xBase.sql(
            `INSERT INTO students (enrollment, name, email, department_name, semester, fee_status, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'Active')
             ON CONFLICT (enrollment) DO UPDATE SET fee_status = EXCLUDED.fee_status;`,
            [enrollment, stuName, `${enrollment}@ckpcet.ac.in`, deptName, semNum, finalStatus]
          );
        } else {
          await xBase.sql(
            `UPDATE students 
             SET fee_status = $1,
                 name = COALESCE($2, name),
                 department_name = COALESCE($3, department_name),
                 semester = COALESCE($4, semester)
             WHERE enrollment = $5;`,
            [finalStatus, name || null, department || null, semester ? semNum : null, enrollment]
          );
        }

        await xBase.sql(
          `INSERT INTO fee_accounts (enrollment, term_fee, paid_amount, due_balance, status)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (enrollment) DO UPDATE 
           SET term_fee = EXCLUDED.term_fee, paid_amount = EXCLUDED.paid_amount, due_balance = EXCLUDED.due_balance, status = EXCLUDED.status;`,
          [enrollment, rawTotal, rawPaid, rawDue, finalStatus]
        );

        const currentTxn = txnId || `TXN${Math.floor(100000000 + Math.random() * 900000000)}`;
        await xBase.sql(
          `INSERT INTO fee_transactions (enrollment, txn_id, amount, date, mode, receipt_no, status, term)
           VALUES ($1, $2, $3, CURRENT_DATE, 'Online / Admin Counter', $4, 'Success', 'Winter 2026')
           ON CONFLICT (txn_id) DO NOTHING;`,
          [enrollment, currentTxn, `₹${rawPaid.toLocaleString("en-IN")}`, `REC-${currentTxn.slice(-6)}`]
        ).catch(() => {});
      } catch (dbErr) {
        console.warn("PostgreSQL fee update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Fee record for student ${enrollment} successfully saved.`,
      fee: {
        enrollment,
        name: stuName,
        department: deptName,
        semester: semNum,
        status: finalStatus,
        total: `₹${rawTotal.toLocaleString("en-IN")}`,
        paid: `₹${rawPaid.toLocaleString("en-IN")}`,
        due: `₹${rawDue.toLocaleString("en-IN")}`,
        txnId: txnId || `TXN${Math.floor(100000000 + Math.random() * 900000000)}`,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 13. LIBRARY BOOKS CRUD (PostgreSQL)
// ==========================================
export const getAllBooks = async (req, res) => {
  try {
    let books = null;
    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql("SELECT * FROM library_books ORDER BY id ASC;");
        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          books = pgRes.rows.map((b) => ({
            id: b.id,
            isbn: b.isbn,
            title: b.title,
            author: b.author,
            department: b.department,
            available: b.available,
            total: b.total,
            shelf: b.shelf,
          }));
        }
      } catch (err) {
        console.warn("PostgreSQL books query fallback:", err.message);
      }
    }

    if (!books || books.length === 0) {
      books = campusStore.getBooks();
    }

    res.json({ success: true, count: books.length, books });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addBook = async (req, res) => {
  try {
    const { id, isbn, title, author, department, available, total, shelf } = req.body;
    const bid = id || `BK${Math.floor(100 + Math.random() * 900)}`;

    const newBook = {
      id: bid,
      isbn: isbn || "978-0000000000",
      title: title || "New Technical Title",
      author: author || "Author Name",
      department: department || "Information Technology",
      available: parseInt(available) || 5,
      total: parseInt(total) || 10,
      shelf: shelf || "A1-Rack 01",
    };

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `INSERT INTO library_books (id, isbn, title, author, department, available, total, shelf)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE 
           SET title = EXCLUDED.title, author = EXCLUDED.author, department = EXCLUDED.department, available = EXCLUDED.available, total = EXCLUDED.total, shelf = EXCLUDED.shelf;`,
          [newBook.id, newBook.isbn, newBook.title, newBook.author, newBook.department, newBook.available, newBook.total, newBook.shelf]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL book insert warning:", dbErr.message);
      }
    }

    const bIdx = campusStore.books.findIndex((b) => b.id === bid);
    if (bIdx !== -1) {
      campusStore.books[bIdx] = newBook;
    } else {
      campusStore.books.unshift(newBook);
    }

    res.status(201).json({
      success: true,
      message: `Book "${newBook.title}" added to library catalog.`,
      book: newBook,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateBook = async (req, res) => {
  try {
    const { id } = req.params;
    const { isbn, title, author, department, available, total, shelf } = req.body;

    const idx = campusStore.books.findIndex((b) => b.id === id);
    let updated = null;
    if (idx !== -1) {
      const cur = campusStore.books[idx];
      updated = {
        ...cur,
        isbn: isbn || cur.isbn,
        title: title || cur.title,
        author: author || cur.author,
        department: department || cur.department,
        available: available !== undefined ? parseInt(available) : cur.available,
        total: total !== undefined ? parseInt(total) : cur.total,
        shelf: shelf || cur.shelf,
      };
      campusStore.books[idx] = updated;
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `UPDATE library_books 
           SET title = COALESCE($1, title),
               author = COALESCE($2, author),
               department = COALESCE($3, department),
               isbn = COALESCE($4, isbn),
               available = COALESCE($5, available),
               total = COALESCE($6, total),
               shelf = COALESCE($7, shelf)
           WHERE id = $8;`,
          [title, author, department, isbn, available ? parseInt(available) : null, total ? parseInt(total) : null, shelf, id]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL book update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Book ${id} catalog record updated.`,
      book: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteBook = async (req, res) => {
  try {
    const { id } = req.params;

    const idx = campusStore.books.findIndex((b) => b.id === id);
    if (idx !== -1) {
      campusStore.books.splice(idx, 1);
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql("DELETE FROM library_books WHERE id = $1;", [id]);
      } catch (dbErr) {
        console.warn("PostgreSQL book delete warning:", dbErr.message);
      }
    }

    res.json({ success: true, message: `Book ${id} deleted from catalog.` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 14. PLACEMENT DRIVES CRUD (PostgreSQL)
// ==========================================
export const getAllPlacements = async (req, res) => {
  try {
    let placements = null;
    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql("SELECT * FROM placement_drives ORDER BY id ASC;");
        if (pgRes && pgRes.rows && pgRes.rows.length > 0) {
          placements = pgRes.rows.map((p) => ({
            id: p.id,
            company: p.company,
            role: p.role,
            package: p.package,
            eligible: p.eligible,
            date: p.drive_date,
            status: p.status,
            registered: p.registered,
          }));
        }
      } catch (err) {
        console.warn("PostgreSQL placement query fallback:", err.message);
      }
    }

    if (!placements || placements.length === 0) {
      placements = campusStore.getPlacements();
    }

    res.json({ success: true, count: placements.length, placements });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addPlacement = async (req, res) => {
  try {
    const { company, role, package: pkg, eligible, date, status, registered } = req.body;

    const newDrive = {
      id: Date.now(),
      company: company || "New Recruiter",
      role: role || "Graduate Engineer Trainee",
      package: pkg || "6.0 LPA",
      eligible: eligible || "IT, CE",
      date: date || "Upcoming 2026",
      status: status || "Open",
      registered: parseInt(registered) || 0,
    };

    if (xBase.isPostgresConnected) {
      try {
        const pgRes = await xBase.sql(
          `INSERT INTO placement_drives (company, role, package, eligible, drive_date, status, registered)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id;`,
          [newDrive.company, newDrive.role, newDrive.package, newDrive.eligible, newDrive.date, newDrive.status, newDrive.registered]
        );
        if (pgRes && pgRes.rows[0]) {
          newDrive.id = pgRes.rows[0].id;
        }
      } catch (dbErr) {
        console.warn("PostgreSQL placement insert warning:", dbErr.message);
      }
    }

    campusStore.placements.unshift(newDrive);

    res.status(201).json({
      success: true,
      message: `Placement drive for ${newDrive.company} published.`,
      placement: newDrive,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePlacement = async (req, res) => {
  try {
    const { id } = req.params;
    const { company, role, package: pkg, eligible, date, status, registered } = req.body;

    const idx = campusStore.placements.findIndex((p) => String(p.id) === String(id));
    let updated = null;
    if (idx !== -1) {
      const cur = campusStore.placements[idx];
      updated = {
        ...cur,
        company: company || cur.company,
        role: role || cur.role,
        package: pkg || cur.package,
        eligible: eligible || cur.eligible,
        date: date || cur.date,
        status: status || cur.status,
        registered: registered !== undefined ? parseInt(registered) : cur.registered,
      };
      campusStore.placements[idx] = updated;
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql(
          `UPDATE placement_drives 
           SET company = COALESCE($1, company),
               role = COALESCE($2, role),
               package = COALESCE($3, package),
               eligible = COALESCE($4, eligible),
               drive_date = COALESCE($5, drive_date),
               status = COALESCE($6, status),
               registered = COALESCE($7, registered)
           WHERE id::text = $8;`,
          [company, role, pkg, eligible, date, status, registered ? parseInt(registered) : null, id]
        );
      } catch (dbErr) {
        console.warn("PostgreSQL placement update warning:", dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Placement drive ${id} updated successfully.`,
      placement: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePlacement = async (req, res) => {
  try {
    const { id } = req.params;

    const idx = campusStore.placements.findIndex((p) => String(p.id) === String(id));
    if (idx !== -1) {
      campusStore.placements.splice(idx, 1);
    }

    if (xBase.isPostgresConnected) {
      try {
        await xBase.sql("DELETE FROM placement_drives WHERE id::text = $1;", [id]);
      } catch (dbErr) {
        console.warn("PostgreSQL placement delete warning:", dbErr.message);
      }
    }

    res.json({ success: true, message: `Placement drive ${id} deleted.` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
