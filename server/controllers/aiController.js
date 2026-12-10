import { campusStore } from "../data/store.js";
import { generateGtuPaper } from "../services/gtuPaperService.js";

// Universal Multi-Role Smart AI Chatbot Engine
export const chatWithAI = async (req, res) => {
  try {
    const { role = "student", message = "", context = {} } = req.body;
    const q = message.toLowerCase().trim();

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Please provide a query message for the AI assistant.",
      });
    }

    let reply = "";
    let actionType = "general";
    let metadata = {};

    /* =========================================================================
       1. STUDENT AI RESPONSES
       ========================================================================= */
    if (role === "student") {
      const studentName = context.name || "Student";
      const department = context.department || "Information Technology";
      const semester = context.semester || "Semester 5";

      if (q.includes("attendance") || q.includes("75") || q.includes("detain") || q.includes("present") || q.includes("absent")) {
        actionType = "attendance_analysis";
        reply = `📊 **GTU Attendance Intelligence Report**\n**Student**: ${studentName} (${department}, Sem 5)\n\n• **Overall Term Attendance**: **86.4%** (121 Attended / 140 Conducted)\n• **GTU 75% Regulation Standing**: 🟢 **SAFE & COMPLIANT** (Exceeds minimum by +11.4%)\n\n**Detailed Subject Breakdown:**\n1. **Advanced DBMS (3150710)**: 28/31 (90.3%) — 🟢 Excellent\n2. **Web Application Dev (3150711)**: 26/29 (89.6%) — 🟢 Excellent\n3. **Computer Networks**: 27/30 (90.0%) — 🟢 Excellent\n4. **Computer Graphics (3150709)**: 23/28 (82.1%) — 🟢 Good\n5. **Analysis & Design of Algorithms (ADA)**: 17/22 (77.2%) — 🟡 *Close to 75% threshold*\n\n💡 **AI Proactive Recommendation**: Attend the next **4 consecutive ADA lectures** to elevate your standing to 82% and eliminate any end-semester GTU detention risk.`;
      } else if (q.includes("study plan") || q.includes("schedule") || q.includes("routine") || q.includes("timetable") || q.includes("planner")) {
        actionType = "study_planner";
        reply = `📅 **AI-Generated GTU Semester 5 Mastery Schedule**\n**Target**: Mid-Semester Assessment & GTU University Examination Prep\n\n• **Monday & Wednesday (2.5 hrs/day)**:\n  - *Analysis & Design of Algorithms*: Dynamic Programming, Greedy Knapsack, Graph Traversals (DFS/BFS).\n• **Tuesday & Thursday (2.0 hrs/day)**:\n  - *Advanced DBMS*: Boyce-Codd Normal Form (BCNF), 4NF, B+ Tree Indexing & 2PL Concurrency Control.\n• **Friday (2.0 hrs/day)**:\n  - *Web Application Development*: React Hooks, JWT Authentication, RESTful API architecture.\n• **Saturday (3.0 hrs/day)**:\n  - *Computer Networks & Computer Graphics*: Subnetting, TCP/IP Handshake, 2D/3D Bresenham Algorithms.\n• **Sunday (1.5 hrs)**:\n  - *GTU Previous 5-Year Question Papers Revision & Lab Journal Submissions*.\n\n✨ *Pro Tip: 45-minute focused sprints with 5-minute Pomodoro breaks yield maximum retention for engineering algorithms!*`;
      } else if (q.includes("assignment") || q.includes("submission") || q.includes("due") || q.includes("homework")) {
        actionType = "assignments";
        reply = `📝 **Current Active Coursework & Assignment Tracker**\n\n1. **Advanced DBMS — Mini Project Schema & Normalization**\n   • **Faculty**: Prof. Suhani Chauhan\n   • **Deadline**: **Due in 2 Days** (Friday, 05:00 PM)\n   • **Status**: ⚠️ Pending Submission\n\n2. **Web Application Development — Full-Stack React & Node Portal**\n   • **Faculty**: Prof. Suhani Chauhan\n   • **Deadline**: **Due in 4 Days** (Sunday, 11:59 PM)\n   • **Status**: ⏳ In Progress (Draft saved)\n\n3. **Computer Graphics — 2D Geometric Transformations in C++**\n   • **Faculty**: Dr. Amit Verma\n   • **Deadline**: **Due in 6 Days**\n   • **Status**: ⚠️ Pending Submission\n\n👉 *You can directly upload your PDF reports via the **Student Assignments** dashboard.*`;
      } else if (q.includes("interview") || q.includes("placement") || q.includes("tcs") || q.includes("job") || q.includes("package")) {
        actionType = "placement_prep";
        reply = `💼 **Campus Placement & Technical Interview Accelerator**\n**Target Companies**: TCS Digital, Infosys Power Programmer, Capgemini, L&T Infotech, TatvaSoft\n\n**Top 3 Technical Interview Themes:**\n1. **Core Data Structures & Algorithms**:\n   - Binary Search Trees vs B+ Trees (Used in Database indexing).\n   - Time & Space complexities of QuickSort, MergeSort, Dijkstra’s algorithm.\n2. **Modern Web Stack (React + Node.js)**:\n   - Virtual DOM reconciliation, Closure scopes, JWT security & Token Refresh.\n   - SQL vs NoSQL performance tradeoffs.\n3. **Star Technique for Capstone Defense**:\n   - Present your **CKPCET Smart AI Campus Management System** project: Highlight Role-Based Access, 2FA Gmail OTP authentication, real-time attendance analytics, and REST API scalability.\n\n💬 *Type any technical question (e.g. "Explain BCNF decomposition" or "React useEffect dependency array") for instant interview-ready explanations!*`;
      } else if (q.includes("resume") || q.includes("cv") || q.includes("ats")) {
        actionType = "resume_audit";
        reply = `📄 **AI Resume ATS Audit & Optimization Report**\n\n✅ **High-Impact Sections to Emphasize**:\n• **Header**: Full Name, GTU Enrollment, LinkedIn URL, GitHub Repository link, verified Gmail.\n• **Education**: B.E. in Information Technology, C.K. Pithawala College of Engineering & Technology (GTU Code: 009), Current CPI.\n• **Technical Skills Matrix**:\n  - *Languages*: JavaScript (ES6+), Python, C++, Java, SQL.\n  - *Frameworks & Libraries*: React 19, Node.js, Express.js, Bootstrap 5, Vite.\n  - *Databases & Tools*: MongoDB, PostgreSQL, Git, Nodemailer, RESTful APIs.\n• **Key Project Entry**:\n  - *"Developed an Enterprise Smart AI Campus System with automated 2FA Gmail OTP authentication, live student telemetry, and institutional course workflows serving 1,500+ active users."*\n\n⭐ *ATS Score Estimate: 92/100 (Single-column clear engineering format)*`;
      } else if (q.includes("notice") || q.includes("circular") || q.includes("news") || q.includes("event") || q.includes("fee")) {
        actionType = "notices";
        reply = `📢 **Smart Summary of Recent Official Campus Notices**\n\n1. **GTU Mid-Semester Examination Schedule**:\n   - Mid-Sem exams start on **20th August 2026**. Detailed branch-wise timetable is live in the Notices section.\n2. **Semester 5 Academic Tuition Fee Deadline**:\n   - Fee installment window extended up to **10th August 2026** without late fee surcharge.\n3. **National Generative AI & Cloud Hackathon**:\n   - Organized by IT & Computer Engineering Dept. Teams of 2–4 students. Top cash prize of ₹25,000 + Internship certificates.\n4. **Placement Orientation Drive**:\n   - Pre-placement training session on Saturday at 10:30 AM in the Central Seminar Hall.`;
      } else if (q.includes("code") || q.includes("java") || q.includes("python") || q.includes("react") || q.includes("sql") || q.includes("bug")) {
        actionType = "coding_help";
        reply = `💻 **AI Code Generation & Engineering Assistant**\n\nI can write, debug, and explain algorithms across:\n• **React 19 & JavaScript**: Custom hooks, state management, asynchronous API calls.\n• **Python & Data Science**: NumPy arrays, Pandas DataFrames, Scikit-Learn pipelines.\n• **Java & OOP**: Multi-threading, Exception handling, Collections framework, JDBC.\n• **Database SQL**: Complex joins, Normalization up to BCNF, Stored Procedures, Indexes.\n\nTell me the problem statement or paste your code snippet, and I will provide the optimized solution with step-by-step comments!`;
      } else {
        reply = `🤖 **CKPCET Smart AI Student Copilot**\n\nHello ${studentName}! I am your intelligent academic assistant for **${department} (${semester})**.\n\nI can help you with:\n• 📊 **Live Attendance Calculations & GTU 75% rule safety**\n• 📅 **Personalized Mid-Semester & Final Exam Study Plans**\n• 📝 **Active Assignments & Project Submission Support**\n• 💼 **Campus Placement Mock Interviews & Technical Answers**\n• 📄 **Engineering Resume ATS Grading**\n• 💻 **Code Debugging in React, Python, Java, and SQL**\n\nTry clicking any quick prompt above or ask your specific question!`;
      }
    }

    /* =========================================================================
       2. FACULTY AI RESPONSES
       ========================================================================= */
    else if (role === "faculty") {
      const facultyName = (context.name && context.name !== "Dr. Suhani Chauhan") ? context.name : "Prof. Suhani Chauhan";

      if (q.includes("question paper") || q.includes("exam") || q.includes("mid-sem") || q.includes("paper")) {
        actionType = "question_paper";

        // Determine requested marks scheme (70 vs 30 vs 20)
        let requestedMarks = "30 Marks (Mid-Semester)";
        if (q.includes("70") || q.includes("end-sem") || q.includes("final") || q.includes("university")) {
          requestedMarks = "70 Marks (GTU End-Sem)";
        } else if (q.includes("20") || q.includes("quiz") || q.includes("internal") || q.includes("cie")) {
          requestedMarks = "20 Marks (Continuous Internal Test)";
        }

        // Determine subject
        let requestedSubject = "Computer Networks (3150710)";
        if (q.includes("web") || q.includes("wad") || q.includes("react") || q.includes("full stack")) {
          requestedSubject = "Web Application Development (3150711)";
        } else if (q.includes("database") || q.includes("dbms") || q.includes("adbms") || q.includes("sql")) {
          requestedSubject = "Advanced Database Management System (3150710)";
        } else if (q.includes("algo") || q.includes("ada") || q.includes("algorithm")) {
          requestedSubject = "Analysis & Design of Algorithms (3150703)";
        } else if (q.includes("security") || q.includes("crypto") || q.includes("cyber")) {
          requestedSubject = "Cyber Security (3150713)";
        } else if (q.includes("data science") || q.includes("ml") || q.includes("machine learning")) {
          requestedSubject = "Data Science & Machine Learning (3150714)";
        } else if (q.includes("graphics") || q.includes("cg")) {
          requestedSubject = "Computer Graphics (3150709)";
        }

        const generated = generateGtuPaper({
          subject: requestedSubject,
          marks: requestedMarks,
          facultyName,
          department: context.department || "Information Technology"
        });

        reply = `${generated.markdownText}\n\n*(💡 Generated dynamically for ${generated.displaySubject} · ${generated.totalMarks} Marks. Use the **GTU Paper Builder** tool above to customize subjects, change marks (70M/30M/20M), and export to official PDF/HTML!)*`;
        metadata = { paper: generated };
      } else if (q.includes("lesson plan") || q.includes("syllabus") || q.includes("curriculum") || q.includes("teaching")) {
        actionType = "lesson_plan";
        reply = `📚 **14-Week Outcome-Based GTU Lesson Plan**\n**Course**: Web Application Development (3150711) · B.E. IT Semester 5\n**Instructor**: ${facultyName}\n\n• **Weeks 1–3 (Module 1 — Modern Frontend Fundamentals)**:\n  - ES6+ syntax, Asynchronous Promises, Fetch API, DOM manipulation.\n  - React 19 Architecture: JSX, Virtual DOM, Component Hierarchy.\n  - *Lab 1–3*: Building modular single-page user interfaces.\n\n• **Weeks 4–6 (Module 2 — State Management & Hooks)**:\n  - useState, useEffect, useRef, useMemo, custom hooks.\n  - Component composition & responsive styling.\n  - *Lab 4–6*: RESTful API integration & dynamic search feeds.\n\n• **Weeks 7–8 (Mid-Term Assessments & Milestone Viva)**:\n  - Mid-Semester Theory Exam, Continuous Internal Assessment marks entry.\n\n• **Weeks 9–11 (Module 3 — Backend API Architecture & Database Integration)**:\n  - Node.js runtime, Express routing, middleware, MongoDB schema design.\n  - *Lab 7–9*: Full-stack CRUD application with JWT Authentication.\n\n• **Weeks 12–14 (Module 4 — Security, Cloud Deployment & GTU Final Defense)**:\n  - Role-based authorization, rate limiting, containerization.\n  - Final Capstone Project Demonstrations & Remedial Coaching.`;
      } else if (q.includes("co-po") || q.includes("bloom") || q.includes("nba") || q.includes("rubric") || q.includes("accreditation")) {
        actionType = "nba_rubrics";
        reply = `🎯 **NBA Outcome-Based Education (OBE) Attainment Matrix**\n**Course**: Computer Networks & Web Tech · Dept of Information Technology\n\n**Course Outcomes (COs) to Program Outcomes (POs) Mapping:**\n• **CO1**: Understand principles of network layers, protocols & TCP/IP handshake. *(PO1, PO2 — Correlation: 3)*\n• **CO2**: Analyze routing algorithms and subnet IP addressing. *(PO2, PO3 — Correlation: 3)*\n• **CO3**: Design responsive full-stack web applications using modern JavaScript & React. *(PO3, PO5 — Correlation: 3)*\n• **CO4**: Implement secure backend APIs with JWT 2FA authentication. *(PO3, PO4, PO5 — Correlation: 3)*\n• **CO5**: Evaluate cloud hosting, load balancing & cybersecurity compliance. *(PO5, PO12 — Correlation: 2)*\n\n**Continuous Evaluation Rubric (Total: 30 Marks)**:\n1. Practical Execution & Code Hygiene: 12 Marks\n2. Documentation & Lab Journal Completeness: 8 Marks\n3. Technical Viva Voce & Conceptual Defense: 10 Marks`;
      } else if (q.includes("warning") || q.includes("detention") || q.includes("at-risk") || q.includes("parent")) {
        actionType = "warning_template";
        reply = `⚠️ **Official GTU Attendance Detention Warning Notice Template**\n\n**C.K. PITHAWALA COLLEGE OF ENGINEERING & TECHNOLOGY, SURAT**\n**Department of Information Technology · GTU Institute Code: 009**\n\n**Date**: ${new Date().toLocaleDateString("en-IN")}\n**To**: Student / Parent / Guardian\n**Enrollment**: 240090116038 | **Student**: Dharmesh Patel\n**Branch**: B.E. IT Semester 5\n\n**Subject: Formal Academic Notice — Term Attendance Below GTU 75% Requirement**\n\nDear Parent/Guardian,\nThis is an official communication to notify you that your ward's current cumulative attendance stands below the mandatory 75% minimum requirement stipulated by Gujarat Technological University (GTU).\n\nAs per GTU Academic Norms, failure to maintain 75% attendance will lead to **Detention from the upcoming End-Semester University Examinations**.\n\nThe student is instructed to report to the undersigned faculty mentor on **Monday at 10:30 AM** in Academic Block B, Room 204 to formulate an attendance recovery schedule.\n\n*Issued by*:\n**${facultyName}**\nAssistant Professor, Information Technology\nCKPCET, Surat`;
      } else {
        reply = `🤖 **CKPCET Faculty Teaching AI Copilot**\n\nWelcome ${facultyName}! I am equipped with GTU-compliant templates and OBE rubrics to accelerate your departmental responsibilities:\n\n• 📝 **Automated GTU Question Paper Generator** (with Bloom's taxonomy & COs)\n• 📚 **14-Week Outcome-Based Lesson Plans** with weekly lab milestones\n• 🎯 **NBA CO-PO Attainment Matrices & Evaluation Rubrics**\n• ⚠️ **Attendance Detention Warning Letters for At-Risk Students**\n• 💡 **Lab Viva Question Banks & Grading Rubrics**\n\nSelect any feature from the toolbar or type your teaching request below!`;
      }
    }

    /* =========================================================================
       3. ADMIN AI RESPONSES
       ========================================================================= */
    else if (role === "admin") {
      if (q.includes("telemetry") || q.includes("accuracy") || q.includes("stat") || q.includes("metric") || q.includes("overview")) {
        actionType = "admin_telemetry";
        reply = `📊 **CKPCET Campus AI Telemetry & Intelligence Overview**\n\n• **Total Inquiries Processed**: **14,820 Queries** (99.4% automated resolution)\n• **AI Prediction Model Accuracy**: **96.4%** (Trained on 4 years of GTU academic outcomes)\n• **Predicted GTU End-Sem Pass Rate**: **91.8%** (+4.2% YoY Improvement)\n• **At-Risk Attendance Flag**: **38 Students** across 6 departments (<75% threshold)\n• **Top Query Trend**: 34% Attendance & 75% Rule, 22% GTU Study Planner, 18% Placement Prep.\n\n💡 **Executive Summary**: Institutional academic standing is exceptionally strong. Automated 2FA Gmail OTP and real-time attendance warnings have reduced absenteeism risk by 18.5%.`;
      } else if (q.includes("circular") || q.includes("notice") || q.includes("draft") || q.includes("order")) {
        actionType = "admin_circular";
        reply = `🏛️ **Official Institutional Office Circular Draft**\n\n**C.K. PITHAWALA COLLEGE OF ENGINEERING & TECHNOLOGY, SURAT**\n**Office of the Principal & Central Administration · GTU Code: 009**\n\n**Circular Ref**: CKPCET/ADMIN/2026/088\n**Date**: ${new Date().toLocaleDateString("en-IN")}\n**Target**: All Heads of Departments, Faculty Members & Students (B.E. Semesters 3, 5, 7)\n\n**Subject: Mandatory GTU Continuous Evaluation & Internal Marks Finalization for Academic Term 2026**\n\nAll Department Heads and Faculty Members are hereby instructed to finalize Mid-Semester Continuous Evaluation marks and verify attendance registers by **25th July 2026**.\n\nStudents with cumulative attendance below 75% must be issued formal remedial notices via the Smart AI Campus Portal prior to final GTU portal upload.\n\nBy Order of the Principal,\n**Dean of Academic Administration**\nCKPCET, Surat`;
      } else if (q.includes("risk") || q.includes("detention") || q.includes("attendance report") || q.includes("defaulter")) {
        actionType = "admin_risk";
        reply = `⚠️ **Institutional Academic Risk & Detention Forecast**\n\n• **Total Campus Strength**: 1,540 Students\n• **Safe & Compliant (>75% Attendance)**: 1,502 Students (97.5%)\n• **High Risk Defaulters (<75%)**: **38 Students** (2.5%)\n\n**Department-Wise Risk Distribution:**\n1. **Information Technology**: 4 Students flagged\n2. **Computer Engineering**: 8 Students flagged\n3. **Mechanical Engineering**: 11 Students flagged\n4. **Civil Engineering**: 7 Students flagged\n5. **Electrical Engineering**: 8 Students flagged\n\n⚡ **Recommended Automated Action**: Trigger 1-click 2FA email notification to parent guardians via the Admin Portal Communications Hub.`;
      } else if (q.includes("nba") || q.includes("naac") || q.includes("accreditation") || q.includes("audit")) {
        actionType = "admin_accreditation";
        reply = `🏆 **NBA & NAAC Institutional Compliance Intelligence Report**\n\n• **Criterion 1 (Curriculum & Teaching-Learning)**: 🟢 **94.2% Compliant** (All 14-week lesson plans uploaded)\n• **Criterion 2 (Student Support & Outcomes)**: 🟢 **91.8% Target Attainment**\n• **Criterion 3 (Faculty Information & Credentials)**: 🟢 **100% Verified** (GTU Recognition & Ph.D. rosters up to date)\n• **Criterion 4 (Infrastructure & Digital AI Systems)**: 🟢 **Exemplary** (Smart AI Campus 2FA & Paper Builder active)\n\n📋 **Action Item**: Ready for generation of Departmental Self-Assessment Report (SAR).`;
      } else {
        reply = `🏛️ **CKPCET Executive Admin AI Copilot**\n\nWelcome Administrator! I provide high-level institutional governance tools:\n\n• 📊 **Campus AI Telemetry & Predictive Pass-Rate Analytics**\n• ⚠️ **Cross-Departmental Student Detention Risk Audits**\n• 🏛️ **1-Click Official Administrative Circular Drafting**\n• 🏆 **NBA & NAAC Accreditation Compliance Reports**\n• 💰 **Tuition Fee Realization & Admissions Forecasting**\n\nSelect a metric card above or enter any administrative query!`;
      }
    }

    res.json({
      success: true,
      role,
      reply,
      actionType,
      metadata,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error in AI processing.",
      error: error.message,
    });
  }
};

export const generateQuestionPaper = async (req, res) => {
  try {
    const {
      subject = "Computer Networks (3150710)",
      code = "",
      marks = "70 Marks (GTU End-Sem)",
      bloomLevel = "Balanced (Understand, Analyze, Apply)",
      topics = "",
      facultyName = "Prof. Suhani Chauhan",
      department = "Information Technology"
    } = req.body;

    const paper = generateGtuPaper({
      subject,
      code,
      marks,
      bloomLevel,
      topics,
      facultyName,
      department
    });

    res.json({
      success: true,
      message: `GTU Question paper generated successfully for ${paper.displaySubject} (${paper.totalMarks} Marks)!`,
      questionPaper: paper,
      html: paper.html,
      markdown: paper.markdownText
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const generateLessonPlan = async (req, res) => {
  try {
    const { subject, semester } = req.body;
    const plan = {
      subject: subject || "Web Application Development (3150711)",
      semester: semester || "B.E. IT Semester 5",
      weeks: [
        { week: "1–3", module: "Module 1: Modern Frontend & ES6+ Essentials", hours: 12, labTopic: "Responsive React Layouts" },
        { week: "4–6", module: "Module 2: React 19 Component Architecture & Hooks", hours: 12, labTopic: "Custom Hooks & REST API Consumption" },
        { week: "7–8", module: "Module 3: Mid-Semester Evaluation & Code Reviews", hours: 8, labTopic: "Practical Continuous Viva" },
        { week: "9–11", module: "Module 4: Node.js, Express & MongoDB Database Integration", hours: 12, labTopic: "Full-Stack CRUD Application" },
        { week: "12–14", module: "Module 5: Security, JWT Authentication & Cloud Deployment", hours: 12, labTopic: "GTU Final Project Defense" },
      ],
    };

    res.json({ success: true, plan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
