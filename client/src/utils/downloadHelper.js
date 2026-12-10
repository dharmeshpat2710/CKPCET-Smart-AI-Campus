// Utility for direct client-side file downloads with official institutional templates

export function downloadBlob(filename, content, mimeType = "text/html;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadMarksheet(activeResult, student = { name: "Dharmesh Patel", enrollment: "240090116038", dept: "Information Technology" }) {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>GTU Grade Card - ${student.enrollment}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
    .header { text-align: center; border-bottom: 2px solid #0f3460; padding-bottom: 20px; margin-bottom: 20px; }
    .header h3 { color: #64748b; margin: 0; text-transform: uppercase; font-size: 14px; letter-spacing: 1px; }
    .header h1 { color: #0f3460; margin: 5px 0; font-size: 24px; }
    .header h2 { color: #e94560; margin: 0; font-size: 16px; font-weight: normal; }
    .student-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px 20px; margin-bottom: 25px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 14px; }
    th { background: #0f3460; color: #fff; padding: 10px; text-align: center; }
    th.left, td.left { text-align: left; }
    td { padding: 10px; border: 1px solid #cbd5e1; text-align: center; }
    tr:nth-child(even) { background: #f8fafc; }
    .summary-grid { display: flex; justify-content: space-around; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; margin-bottom: 30px; text-align: center; }
    .summary-item h4 { margin: 0 0 5px; color: #64748b; font-size: 12px; }
    .summary-item p { margin: 0; font-size: 20px; font-weight: bold; color: #0f3460; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 15px; }
    .stamp { border: 2px solid #22c55e; color: #22c55e; padding: 8px 16px; border-radius: 4px; font-weight: bold; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="header">
    <h3>Gujarat Technological University (GTU)</h3>
    <h1>C.K. Pithawala College of Engineering & Technology, Surat</h1>
    <h2>Official Grade Statement — Bachelor of Engineering (${activeResult.semester})</h2>
  </div>

  <div class="student-box">
    <div><strong>Student Name:</strong> ${student.name}</div>
    <div><strong>Enrollment No:</strong> ${student.enrollment}</div>
    <div><strong>Department:</strong> ${student.dept || activeResult.department}</div>
    <div><strong>Examination Session:</strong> ${activeResult.examDate || 'Winter 2026'}</div>
    <div><strong>Academic Term:</strong> ${activeResult.semester}</div>
    <div><strong>Institution Code:</strong> 009 (CKPCET Surat)</div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Subject Code</th>
        <th class="left">Course Title</th>
        <th>Internal (30)</th>
        <th>External (70)</th>
        <th>Total (100)</th>
        <th>Grade</th>
        <th>Grade Point</th>
        <th>Credits</th>
      </tr>
    </thead>
    <tbody>
      ${activeResult.subjects.map(s => `
        <tr>
          <td><code>${s.code}</code></td>
          <td class="left"><strong>${s.subject}</strong></td>
          <td>${s.internal}</td>
          <td>${s.external}</td>
          <td><strong>${s.total}</strong></td>
          <td><span style="font-weight:bold; color:#0f3460;">${s.grade}</span></td>
          <td>${s.gradePoint}</td>
          <td>${s.credits}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="summary-grid">
    <div class="summary-item">
      <h4>SEMESTER SPI</h4>
      <p style="color:#0f3460;">${activeResult.spi}</p>
    </div>
    <div class="summary-item">
      <h4>CUMULATIVE CPI</h4>
      <p style="color:#0f3460;">${activeResult.cpi}</p>
    </div>
    <div class="summary-item">
      <h4>EARNED CREDITS</h4>
      <p>${activeResult.earnedCredits || activeResult.totalCredits} / ${activeResult.totalCredits}</p>
    </div>
    <div class="summary-item">
      <h4>FINAL RESULT</h4>
      <p style="color:#16a34a;">${activeResult.result}</p>
    </div>
  </div>

  <div class="footer">
    <div>
      <p>Issued on: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <p>Digitally Authenticated by Controller of Examinations, GTU</p>
    </div>
    <div class="stamp">
      ✓ Digitally Verified
    </div>
  </div>
</body>
</html>`;

  downloadBlob(`GTU_Marksheet_${activeResult.semester.replace(/\s+/g, '_')}_${student.enrollment}.html`, htmlContent);
}

export function downloadFeeReceipt(feeDetails = {
  receiptNo: "CKPCET/2026/FEE-" + Math.floor(100000 + Math.random() * 900000),
  studentName: "Dharmesh Patel",
  enrollment: "240090116038",
  department: "Information Technology",
  semester: "Semester 5 (2026-27)",
  amount: "₹46,200",
  paymentMode: "Online UPI / NetBanking",
  transactionId: "UPI" + Math.floor(100000000000 + Math.random() * 900000000000),
  date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
}) {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Fee Receipt - ${feeDetails.receiptNo}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
    .receipt-container { max-width: 700px; margin: 0 auto; border: 2px solid #0f3460; padding: 30px; border-radius: 12px; }
    .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 20px; margin-bottom: 20px; }
    .header h1 { color: #0f3460; font-size: 22px; margin: 0 0 5px; }
    .header p { color: #64748b; margin: 0; font-size: 13px; }
    .badge { display: inline-block; background: #22c55e; color: #fff; padding: 4px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; margin-top: 10px; }
    .details-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
    .details-table td { padding: 8px 12px; border-bottom: 1px solid #f1f5f9; }
    .details-table td:first-child { font-weight: bold; color: #475569; width: 40%; }
    .amount-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; text-align: center; margin: 20px 0; }
    .amount-box h3 { margin: 0 0 5px; font-size: 14px; color: #64748b; }
    .amount-box p { margin: 0; font-size: 26px; font-weight: bold; color: #0f3460; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; font-size: 12px; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 15px; }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="header">
      <h1>C.K. Pithawala College of Engineering & Technology</h1>
      <p>Dumas Road, Opposite Surat Airport, Surat – 395007, Gujarat</p>
      <p>Affiliated with Gujarat Technological University (GTU Code: 009)</p>
      <div class="badge">OFFICIAL FEE PAYMENT RECEIPT</div>
    </div>

    <table class="details-table">
      <tr><td>Receipt Number</td><td><strong>${feeDetails.receiptNo}</strong></td></tr>
      <tr><td>Payment Date</td><td>${feeDetails.date}</td></tr>
      <tr><td>Student Name</td><td><strong>${feeDetails.studentName}</strong></td></tr>
      <tr><td>Enrollment Number</td><td><code>${feeDetails.enrollment}</code></td></tr>
      <tr><td>Branch / Department</td><td>${feeDetails.department}</td></tr>
      <tr><td>Academic Term</td><td>${feeDetails.semester}</td></tr>
      <tr><td>Payment Mode</td><td>${feeDetails.paymentMode}</td></tr>
      <tr><td>Transaction Reference</td><td><code>${feeDetails.transactionId}</code></td></tr>
      <tr><td>Tuition & Campus Fee</td><td>₹42,000.00</td></tr>
      <tr><td>GTU Exam & Library Deposit</td><td>₹4,200.00</td></tr>
    </table>

    <div class="amount-box">
      <h3>TOTAL AMOUNT PAID (INR)</h3>
      <p>${feeDetails.amount}</p>
      <small style="color: #16a34a; font-weight: bold;">STATUS: SUCCESSFUL / PAID IN FULL</small>
    </div>

    <div class="footer">
      <div>
        <p>Computer Generated Receipt · No Signature Required</p>
        <p>CKPCET Accounts & Finance Office</p>
      </div>
      <div style="text-align: right;">
        <p>Authorized Cashier Seal</p>
        <strong>[Accounts Department, CKPCET]</strong>
      </div>
    </div>
  </div>
</body>
</html>`;

  downloadBlob(`CKPCET_Fee_Receipt_${feeDetails.enrollment}_${feeDetails.semester.replace(/\s+/g, '_')}.html`, htmlContent);
}

export function downloadStudentIDCard(student = {
  name: "Dharmesh Patel",
  enrollment: "240090116038",
  department: "Information Technology",
  semester: "Semester 5 (Div A)",
  admissionYear: "2024",
  bloodGroup: "O+",
  mobile: "+91 87807 15904",
}) {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Student ID Card - ${student.enrollment}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 90vh; background: #f1f5f9; padding: 20px; }
    .id-card { width: 380px; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.15); border: 2px solid #0f3460; }
    .card-header { background: #0f3460; color: #fff; padding: 20px 15px; text-align: center; border-bottom: 4px solid #e94560; }
    .card-header h2 { font-size: 16px; margin: 0; text-transform: uppercase; letter-spacing: 0.5px; }
    .card-header p { font-size: 11px; margin: 3px 0 0; opacity: 0.85; }
    .card-body { padding: 20px; text-align: center; }
    .avatar-box { width: 90px; height: 90px; border-radius: 50%; background: #e2e8f0; margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; font-size: 38px; border: 3px solid #0f3460; }
    .student-name { font-size: 18px; font-weight: bold; color: #0f3460; margin: 0 0 4px; }
    .student-roll { font-size: 14px; font-family: monospace; color: #e94560; font-weight: bold; margin-bottom: 15px; }
    .info-list { text-align: left; font-size: 13px; background: #f8fafc; padding: 12px 16px; border-radius: 8px; margin-bottom: 15px; }
    .info-row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; }
    .info-row:last-child { border-bottom: none; }
    .info-row span:first-child { color: #64748b; font-weight: 500; }
    .card-footer { background: #0f3460; color: #fff; text-align: center; padding: 10px; font-size: 11px; }
  </style>
</head>
<body>
  <div class="id-card">
    <div class="card-header">
      <h2>C.K. Pithawala College of Engineering & Technology</h2>
      <p>Surat, Gujarat · Affiliated with GTU (Code: 009)</p>
    </div>
    <div class="card-body">
      <div class="avatar-box">👨‍🎓</div>
      <div class="student-name">${student.name}</div>
      <div class="student-roll">ENROLLMENT: ${student.enrollment}</div>
      
      <div class="info-list">
        <div class="info-row"><span>Branch</span><strong>${student.department}</strong></div>
        <div class="info-row"><span>Semester</span><strong>${student.semester}</strong></div>
        <div class="info-row"><span>Batch</span><strong>${student.admissionYear} - 2028</strong></div>
        <div class="info-row"><span>Blood Group</span><strong>${student.bloodGroup}</strong></div>
        <div class="info-row"><span>Contact</span><strong>${student.mobile}</strong></div>
      </div>
    </div>
    <div class="card-footer">
      VALID UPTO JUNE 2028 · PRINCIPAL SIGNATURE
    </div>
  </div>
</body>
</html>`;

  downloadBlob(`CKPCET_Student_ID_${student.enrollment}.html`, htmlContent);
}

export function downloadTimetableSheet(day = "Monday to Saturday") {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Semester 5 Timetable - CKPCET IT</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color: #1e293b; }
    .header { text-align: center; border-bottom: 2px solid #0f3460; padding-bottom: 15px; margin-bottom: 20px; }
    .header h1 { margin: 0; color: #0f3460; font-size: 22px; }
    .header p { margin: 5px 0 0; color: #64748b; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
    th { background: #0f3460; color: #fff; padding: 10px; text-align: center; }
    td { padding: 10px; border: 1px solid #cbd5e1; text-align: center; }
    tr:nth-child(even) { background: #f8fafc; }
    .lab { background: #e0f2fe; font-weight: bold; color: #0369a1; }
  </style>
</head>
<body>
  <div class="header">
    <h1>C.K. Pithawala College of Engineering & Technology, Surat</h1>
    <p>Department of Information Technology · Class Timetable (Semester 5 - Div A) · 2026-27</p>
  </div>

  <table>
    <thead>
      <tr>
        <th>Day / Time</th>
        <th>09:00 - 10:00 AM</th>
        <th>10:00 - 11:00 AM</th>
        <th>11:15 - 12:15 PM</th>
        <th>12:15 - 01:15 PM</th>
        <th>01:45 - 03:45 PM (Practical Labs)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Monday</strong></td>
        <td>Advanced DBMS (Room 301)</td>
        <td>Web App Dev (Room 301)</td>
        <td>Computer Graphics</td>
        <td>Algorithm Design</td>
        <td class="lab">ADBMS Lab (Lab 402 - Prof. Rajesh)</td>
      </tr>
      <tr>
        <td><strong>Tuesday</strong></td>
        <td>Algorithm Design (Room 301)</td>
        <td>Data Science (Room 301)</td>
        <td>Advanced DBMS</td>
        <td>Library / Mentoring</td>
        <td class="lab">WAD React Lab (Lab 201 - Prof. Sneha)</td>
      </tr>
      <tr>
        <td><strong>Wednesday</strong></td>
        <td>Web App Dev (Room 301)</td>
        <td>Computer Graphics</td>
        <td>Data Science</td>
        <td>Advanced DBMS</td>
        <td class="lab">Computer Graphics Lab (Lab 305)</td>
      </tr>
      <tr>
        <td><strong>Thursday</strong></td>
        <td>Algorithm Design</td>
        <td>Advanced DBMS</td>
        <td>Web App Dev</td>
        <td>Open Elective</td>
        <td class="lab">Project Guidance & Innovation Lab</td>
      </tr>
      <tr>
        <td><strong>Friday</strong></td>
        <td>Data Science</td>
        <td>Computer Graphics</td>
        <td>Web App Dev</td>
        <td>Algorithm Design</td>
        <td class="lab">AI / ML Seminar & Coding Practice</td>
      </tr>
      <tr>
        <td><strong>Saturday</strong></td>
        <td>Remedial / Doubt Session</td>
        <td>Placement Prep (Aptitude)</td>
        <td>Sports / Extra-Curricular</td>
        <td>-</td>
        <td>-</td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;

  downloadBlob(`CKPCET_IT_Sem5_Class_Timetable.html`, htmlContent);
}

export function downloadNoticeFile(title, category = "General", content = "") {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
    .header { text-align: center; border-bottom: 2px solid #0f3460; padding-bottom: 15px; margin-bottom: 20px; }
    .header h1 { margin: 0; color: #0f3460; font-size: 20px; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 13px; color: #64748b; background: #f8fafc; padding: 10px 15px; border-radius: 6px; }
    .title { color: #e94560; font-size: 18px; margin-bottom: 15px; }
    .content { font-size: 15px; margin-bottom: 30px; }
    .footer { border-top: 1px solid #cbd5e1; padding-top: 15px; text-align: right; font-weight: bold; color: #0f3460; font-size: 13px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>C.K. Pithawala College of Engineering & Technology, Surat</h1>
    <p>Official Institutional Circular / Bulletin Notice</p>
  </div>
  <div class="meta">
    <div><strong>Category:</strong> ${category}</div>
    <div><strong>Date:</strong> ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    <div><strong>Ref No:</strong> CKPCET/NOT/${Math.floor(1000 + Math.random() * 9000)}</div>
  </div>
  <h2 class="title">${title}</h2>
  <div class="content">
    <p>${content || "This is an official notice released by the College Administration / Gujarat Technological University for all students and faculty members. Please take note of the deadlines, schedules, and compliance requirements as described."}</p>
    <p>For inquiries, kindly contact the Departmental Head or the Principal Office during working hours (8:30 AM – 4:10 PM).</p>
  </div>
  <div class="footer">
    By Order,<br>Principal & Administrative Officer,<br>CKPCET Surat
  </div>
</body>
</html>`;

  downloadBlob(`Circular_${title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30)}.html`, htmlContent);
}
