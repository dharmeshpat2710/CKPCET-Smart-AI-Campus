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

export function downloadMarksheet(activeResult, student = { name: "", enrollment: "", dept: "" }) {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Unofficial Marksheet - ${student.enrollment}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
    .header { text-align: center; border-bottom: 2px solid #0b3c7a; padding-bottom: 20px; margin-bottom: 20px; }
    .header h3 { color: #64748b; margin: 0; text-transform: uppercase; font-size: 13px; letter-spacing: 1px; }
    .header h1 { color: #0b3c7a; margin: 5px 0; font-size: 22px; }
    .header h2 { color: #1d4ed8; margin: 0; font-size: 15px; font-weight: 600; }
    .unofficial-pill { display: inline-block; margin-top: 8px; padding: 4px 12px; background: #fffbeb; color: #b45309; border: 1px solid #fde68a; border-radius: 999px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
    .student-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px 20px; margin-bottom: 25px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 14px; }
    th { background: #0b3c7a; color: #fff; padding: 10px; text-align: center; }
    th.left, td.left { text-align: left; }
    td { padding: 10px; border: 1px solid #cbd5e1; text-align: center; }
    tr:nth-child(even) { background: #f8fafc; }
    .summary-grid { display: flex; justify-content: space-around; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; margin-bottom: 30px; text-align: center; }
    .summary-item h4 { margin: 0 0 5px; color: #64748b; font-size: 12px; }
    .summary-item p { margin: 0; font-size: 20px; font-weight: bold; color: #0b3c7a; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 15px; }
    .stamp { border: 2px solid #b45309; color: #b45309; background: #fffbeb; padding: 8px 16px; border-radius: 4px; font-weight: bold; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="header">
    <h3>Gujarat Technological University (GTU) — Student Portal Reference</h3>
    <h1>C.K. Pithawala College of Engineering &amp; Technology, Surat</h1>
    <h2>Unofficial Copy — Bachelor of Engineering (${activeResult.semester})</h2>
    <div class="unofficial-pill">Unofficial Copy · For Academic Reference Only</div>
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
          <td><span style="font-weight:bold; color:#0b3c7a;">${s.grade}</span></td>
          <td>${s.gradePoint}</td>
          <td>${s.credits}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="summary-grid">
    <div class="summary-item">
      <h4>SEMESTER SPI</h4>
      <p style="color:#0b3c7a;">${activeResult.spi}</p>
    </div>
    <div class="summary-item">
      <h4>CUMULATIVE CPI</h4>
      <p style="color:#0b3c7a;">${activeResult.cpi}</p>
    </div>
    <div class="summary-item">
      <h4>EARNED CREDITS</h4>
      <p>${activeResult.earnedCredits} / ${activeResult.totalCredits}</p>
    </div>
    <div class="summary-item">
      <h4>RESULT STATUS</h4>
      <p style="color:#16a34a;">${activeResult.result}</p>
    </div>
  </div>

  <div class="footer">
    <div>
      <p>Generated on: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <p>Student Portal Unofficial Copy — Not valid as an official university transcript.</p>
    </div>
    <div class="stamp">
      Unofficial Copy
    </div>
  </div>
</body>
</html>`;

  downloadBlob(`Unofficial_Marksheet_${activeResult.semester.replace(/\s+/g, '_')}_${student.enrollment}.html`, htmlContent);
}

export function downloadFeeReceipt(feeDetails = {}) {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Fee Receipt - ${feeDetails.receiptNo || "Receipt"}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
    .receipt-container { max-width: 700px; margin: 0 auto; border: 2px solid #0b3c7a; padding: 30px; border-radius: 12px; }
    .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 20px; margin-bottom: 20px; }
    .header h1 { color: #0b3c7a; font-size: 22px; margin: 0 0 5px; }
    .header p { color: #64748b; margin: 0; font-size: 13px; }
    .badge { display: inline-block; background: #15803d; color: #fff; padding: 4px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; margin-top: 10px; }
    .details-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
    .details-table td { padding: 8px 12px; border-bottom: 1px solid #f1f5f9; }
    .details-table td:first-child { font-weight: bold; color: #475569; width: 40%; }
    .amount-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; text-align: center; margin: 20px 0; }
    .amount-box h3 { margin: 0 0 5px; font-size: 14px; color: #64748b; }
    .amount-box p { margin: 0; font-size: 26px; font-weight: bold; color: #0b3c7a; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; font-size: 12px; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 15px; }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="header">
      <h1>C.K. Pithawala College of Engineering &amp; Technology</h1>
      <p>Dumas Road, Opposite Surat Airport, Surat – 395007, Gujarat</p>
      <p>Affiliated with Gujarat Technological University (GTU Code: 009)</p>
      <div class="badge">FEE PAYMENT RECEIPT</div>
    </div>

    <table class="details-table">
      <tr><td>Receipt Number</td><td><strong>${feeDetails.receiptNo || "-"}</strong></td></tr>
      <tr><td>Payment Date</td><td>${feeDetails.date || "-"}</td></tr>
      <tr><td>Student Name</td><td><strong>${feeDetails.studentName || "-"}</strong></td></tr>
      <tr><td>Enrollment Number</td><td><code>${feeDetails.enrollment || "-"}</code></td></tr>
      <tr><td>Branch / Department</td><td>${feeDetails.department || "-"}</td></tr>
      <tr><td>Academic Term</td><td>${feeDetails.semester || "-"}</td></tr>
      <tr><td>Payment Mode</td><td>${feeDetails.paymentMode || "-"}</td></tr>
      <tr><td>Transaction Reference</td><td><code>${feeDetails.transactionId || "-"}</code></td></tr>
    </table>

    <div class="amount-box">
      <h3>TOTAL AMOUNT PAID (INR)</h3>
      <p>${feeDetails.amount || "-"}</p>
      <small style="color: #15803d; font-weight: bold;">STATUS: PAID</small>
    </div>

    <div class="footer">
      <div>
        <p>Portal Generated Fee Receipt</p>
        <p>CKPCET Accounts &amp; Finance Office</p>
      </div>
      <div style="text-align: right;">
        <p>Record Reference</p>
        <strong>${feeDetails.receiptNo || "-"}</strong>
      </div>
    </div>
  </div>
</body>
</html>`;

  downloadBlob(`CKPCET_Fee_Receipt_${feeDetails.enrollment || "student"}_${String(feeDetails.semester || "term").replace(/\s+/g, '_')}.html`, htmlContent);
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

export function downloadTimetableSheet({
  day = "All",
  department = "Information Technology",
  semester = "Semester 5",
  schedule = [],
} = {}) {
  const daysToRender = Array.isArray(schedule) ? schedule : [];
  const rowsHtml = daysToRender
    .map((d) => {
      if (!d.classes || d.classes.length === 0) {
        return `<tr><td><strong>${d.day}</strong></td><td colspan="4">No scheduled classes</td></tr>`;
      }
      return d.classes
        .map(
          (c, idx) => `
          <tr>
            ${idx === 0 ? `<td rowspan="${d.classes.length}"><strong>${d.day}</strong></td>` : ""}
            <td>${c.time}</td>
            <td><strong>${c.subject}</strong></td>
            <td>${c.faculty}</td>
            <td>${c.room}</td>
          </tr>`
        )
        .join("");
    })
    .join("");

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${semester} Timetable - ${department}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color: #1e293b; }
    .header { text-align: center; border-bottom: 2px solid #0b3c7a; padding-bottom: 15px; margin-bottom: 20px; }
    .header h1 { margin: 0; color: #0b3c7a; font-size: 20px; }
    .header p { margin: 5px 0 0; color: #64748b; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
    th { background: #0b3c7a; color: #fff; padding: 10px; text-align: left; }
    td { padding: 10px; border: 1px solid #cbd5e1; vertical-align: top; }
    tr:nth-child(even) { background: #f8fafc; }
  </style>
</head>
<body>
  <div class="header">
    <h1>C.K. Pithawala College of Engineering &amp; Technology, Surat</h1>
    <p>${department} · Class Timetable (${semester} — Filter: ${day})</p>
  </div>

  <table>
    <thead>
      <tr>
        <th>Day</th>
        <th>Time Slot</th>
        <th>Subject</th>
        <th>Faculty</th>
        <th>Room / Lab</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="5">No schedule available</td></tr>'}
    </tbody>
  </table>
</body>
</html>`;

  downloadBlob(`CKPCET_Class_Timetable_${String(day).replace(/\s+/g, "_")}.html`, htmlContent);
}

export function downloadNoticeFile(title, category = "General", content = "", refNo = "", dateLabel = "") {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
    .header { text-align: center; border-bottom: 2px solid #0b3c7a; padding-bottom: 15px; margin-bottom: 20px; }
    .header h1 { margin: 0; color: #0b3c7a; font-size: 20px; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 13px; color: #64748b; background: #f8fafc; padding: 10px 15px; border-radius: 6px; flex-wrap: wrap; gap: 8px; }
    .title { color: #0b3c7a; font-size: 18px; margin-bottom: 15px; }
    .content { font-size: 15px; margin-bottom: 30px; white-space: pre-line; }
    .footer { border-top: 1px solid #cbd5e1; padding-top: 15px; text-align: right; font-weight: bold; color: #0b3c7a; font-size: 13px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>C.K. Pithawala College of Engineering &amp; Technology, Surat</h1>
    <p>Student Portal Notice Bulletin</p>
  </div>
  <div class="meta">
    <div><strong>Category:</strong> ${category}</div>
    <div><strong>Date:</strong> ${dateLabel || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    ${refNo ? `<div><strong>Ref No:</strong> ${refNo}</div>` : ""}
  </div>
  <h2 class="title">${title}</h2>
  <div class="content">
    <p>${content || ""}</p>
  </div>
  <div class="footer">
    CKPCET Notice Archive
  </div>
</body>
</html>`;

  downloadBlob(`Circular_${title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30)}.html`, htmlContent);
}
