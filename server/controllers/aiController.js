import { campusStore } from "../data/store.js";
import { xBase } from "../config/xbase.js";
import { Assignment, Notice } from "../db/mongoSchemas.js";
import {
  getWeeklyTimetableForStudent,
  checkAndRecordAiRateLimit,
} from "../db/studentPortalSqlite.js";
import {
  buildAuthenticatedStudentProfile,
  buildStudentCoursesList,
} from "./studentController.js";
import {
  buildAuthenticatedFacultyProfile,
  buildAnonymizedFacultyAiContext,
} from "./facultyController.js";
import { buildAdminAnalyticsSummary } from "./adminController.js";

export const MAX_AI_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_TURNS = 10;
const GEMINI_TIMEOUT_MS = 25000;

export function buildSanitizedStudentAiContext({
  profile,
  courses = [],
  weeklyTimetable = [],
  assignments = [],
  notices = [],
}) {
  const totalLectures = courses.reduce((s, c) => s + (Number(c.totalLectures) || 0), 0);
  const totalAttended = courses.reduce((s, c) => s + (Number(c.present) || 0), 0);
  const overallPercentage =
    totalLectures > 0 ? Math.round((totalAttended / totalLectures) * 100) : 0;

  // Deliberately exclude student PII: name, enrollment, email, mobile, address.
  return {
    academicProgram: {
      department: profile?.department || "Engineering",
      semester: profile?.semester || "",
      division: profile?.division || "",
    },
    attendance: {
      overallPercentage,
      totalAttended,
      totalLectures,
      minimumRequiredPercentage: 75,
      meetsMinimumRequirement: overallPercentage >= 75,
      subjects: courses.map((c) => ({
        code: c.code,
        title: c.title,
        credits: Number(c.credits) || 0,
        attended: Number(c.present) || 0,
        totalLectures: Number(c.totalLectures) || 0,
        percentage: Number(c.attendancePercentage) || 0,
        faculty: c.faculty || "",
      })),
    },
    timetable: (weeklyTimetable || []).map((dayEntry) => ({
      day: dayEntry.day,
      classes: (dayEntry.classes || []).map((cls) => ({
        time: cls.time,
        subject: cls.subject,
        faculty: cls.faculty,
        room: cls.room,
      })),
    })),
    assignments: (assignments || []).map((a) => ({
      title: a.title,
      course: a.course || a.subject || "Course",
      dueDate: a.dueDate || "TBD",
      maxMarks: Number(a.maxMarks) || 30,
      status: a.status || "Pending",
      marksObtained:
        a.marksObtained !== undefined && a.marksObtained !== null
          ? a.marksObtained
          : null,
      feedback: a.feedback || "",
    })),
    notices: (notices || []).map((n) => ({
      title: n.title,
      category: n.category || "General",
      department: n.department || "All",
      date: n.date || "",
      priority: n.priority || "Normal",
      summary: n.description || "",
    })),
  };
}

export function buildStudentSystemInstruction(studentContext) {
  return [
    "You are a helpful college study assistant for students at C. K. Pithawala College of Engineering & Technology (CKPCET).",
    "Language rule: Reply in the same language as the student's message (English, Hindi, or Gujarati).",
    "Grounding rule: For any question about the student's attendance, timetable, classes, assignments, deadlines, marks, or college notices, use ONLY the supplied college data JSON below.",
    "Honesty rule: Do not invent or guess missing college data. If the requested college information is not present in the supplied data or you do not know, clearly state that you do not have that information and suggest verifying with the college portal or department.",
    "Privacy rule: Never ask for or output personal identifiers such as full name, enrollment number, email, phone number, or home address.",
    "Formatting rule: Respond cleanly using plain text, short paragraphs, `- ` bullet lists, and `**bold**` emphasis where helpful. Never output raw HTML tags.",
    "",
    "Supplied College Data (JSON):",
    JSON.stringify(studentContext),
  ].join("\n");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildFacultySystemInstruction(facultyContext) {
  return [
    "You are a helpful AI teaching assistant for engineering faculty at C. K. Pithawala College of Engineering & Technology (CKPCET).",
    "Language rule: Reply in the same language as the faculty member's message (English, Hindi, or Gujarati).",
    "Capabilities: Assist with GTU outcome-based lesson plans, CO-PO mapping matrices, evaluation rubrics, exam question design, and attendance warning circulars.",
    "Real Attendance & Privacy rule:",
    "- The anonymized JSON below contains real attendance summaries for this faculty member's own assigned courses.",
    "- Every below-75% student is represented strictly by an opaque token such as [[STUDENT_1]], [[STUDENT_2]].",
    "- When drafting attendance warnings, defaulter notices, or referencing low-attendance students, use ONLY those exact [[STUDENT_N]] placeholder tokens verbatim along with the supplied course code and percentage.",
    "- NEVER invent student names, enrollment numbers, or fabricated attendance figures. If defaultersBelow75 is empty or no records exist, state that honestly.",
    "Formatting rule: Respond cleanly using plain text, short paragraphs, `- ` bullet lists, and `**bold**` emphasis. Never output raw HTML tags.",
    "",
    "Anonymized Faculty Courses & Attendance Summary (JSON):",
    JSON.stringify(facultyContext || {}),
  ].join("\n");
}

export function hydrateStudentPlaceholders(text, studentPlaceholderMap) {
  const source = String(text ?? "");
  if (!studentPlaceholderMap || studentPlaceholderMap.size === 0) {
    return { text: source, matchedCount: 0 };
  }

  let matchedCount = 0;
  const replaced = source.replace(/\[\[\s*(STUDENT_\d+)\s*\]\]/gi, (full, key) => {
    const normalizedKey = `[[${key.toUpperCase()}]]`;
    const record = studentPlaceholderMap.get(normalizedKey);
    if (!record) return full;
    matchedCount += 1;
    const statsLabel =
      record.held > 0
        ? `${record.attendancePercentage}% (${record.attended}/${record.held} lectures)`
        : `${record.attendancePercentage}%`;
    return `${record.name} (${record.enrollment}) — Course ${record.courseCode}: ${statsLabel}`;
  });

  return { text: replaced, matchedCount };
}

function buildAdminSystemInstruction(adminSummary) {
  return [
    "You are the Executive AI Administrative Copilot for C. K. Pithawala College of Engineering & Technology (CKPCET, GTU Code 009).",
    "Language rule: Reply in the administrator's language (English, Hindi, or Gujarati).",
    "Grounding & Missing Data rules:",
    "- Use ONLY the anonymized aggregate database summary JSON provided below when stating institutional metrics.",
    "- If requested metrics or categories are null, zero, or not present in the supplied summary JSON, state honestly that those records are currently missing or not available in the database.",
    "- NEVER invent predictions, accuracy percentages, student counts, or financial figures.",
    "Privacy rule:",
    "- NEVER output or ask for student names, enrollment numbers, emails, phone numbers, or addresses. Only aggregate department and campus statistics are available.",
    "Draft Labeling rule:",
    "- Whenever drafting a circular, notice, email template, or policy memo, clearly begin with: **[AI Draft — Review before publishing]**.",
    "Formatting rule:",
    "- Format replies cleanly using plain text, short paragraphs, `**bold**` labels, and `- ` bullet lists. Never emit raw HTML tags.",
    "",
    "Aggregated Institutional Database Summary (JSON, zero PII):",
    JSON.stringify(adminSummary || {}),
  ].join("\n");
}

export function buildGeminiContents(history = [], currentMessage = "") {
  const safeHistory = Array.isArray(history) ? history : [];
  const normalized = [];

  for (const item of safeHistory) {
    if (!item || typeof item !== "object") continue;
    const rawRole = String(item.role || item.sender || "").toLowerCase();
    const role = rawRole === "model" || rawRole === "ai" ? "model" : "user";
    const text = String(item.text || "").trim();
    if (!text) continue;
    normalized.push({
      role,
      parts: [{ text: text.slice(0, 4000) }],
    });
  }

  // Keep at most 9 prior messages so adding the current user message stays within the last 10 messages.
  let windowed = normalized.slice(-(MAX_HISTORY_TURNS - 1));

  // Gemini conversations must begin with a user turn.
  while (windowed.length > 0 && windowed[0].role !== "user") {
    windowed.shift();
  }

  const cleanCurrent = String(currentMessage || "").trim();
  const lastTurn = windowed[windowed.length - 1];
  if (
    lastTurn &&
    lastTurn.role === "user" &&
    lastTurn.parts?.[0]?.text === cleanCurrent
  ) {
    return windowed;
  }

  return [
    ...windowed,
    {
      role: "user",
      parts: [{ text: cleanCurrent }],
    },
  ];
}

async function fetchStudentAcademicContext(user) {
  const profile = await buildAuthenticatedStudentProfile(user);
  const enrollment = String(profile.enrollment);
  const courses = await buildStudentCoursesList(profile);
  const weeklyTimetable = getWeeklyTimetableForStudent({
    department: profile.department,
    semester: profile.semester,
  });

  let rawAsgs = [];
  if (xBase.isMongoConnected) {
    try {
      rawAsgs = await Assignment.find({}).sort({ createdAt: -1 }).lean();
    } catch {
      rawAsgs = [];
    }
  }
  if (!rawAsgs || rawAsgs.length === 0) {
    rawAsgs = campusStore.getAssignments() || [];
  }

  const assignments = rawAsgs.map((a) => {
    const subs = Array.isArray(a.submissions)
      ? a.submissions
      : Array.isArray(a.submissionsList)
        ? a.submissionsList
        : [];
    const sub = subs.find(
      (s) => String(s.studentEnrollment || s.roll || "") === enrollment
    );
    return {
      title: a.title,
      course: a.course || a.subject || "Course",
      dueDate: a.dueDate || "TBD",
      maxMarks: Number(a.maxMarks) || 30,
      status: sub?.status || "Pending",
      marksObtained:
        sub?.marksObtained !== undefined ? sub.marksObtained : sub?.marks ?? null,
      feedback: sub?.feedback || "",
    };
  });

  let rawNotices = [];
  if (xBase.isMongoConnected) {
    try {
      rawNotices = await Notice.find({
        target: { $in: ["all", "student"] },
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
    } catch {
      rawNotices = [];
    }
  }
  if (!rawNotices || rawNotices.length === 0) {
    rawNotices = (campusStore.getNotices() || [])
      .filter((n) => !n.target || n.target === "all" || n.target === "student")
      .slice(0, 10);
  }

  return buildSanitizedStudentAiContext({
    profile,
    courses,
    weeklyTimetable,
    assignments,
    notices: rawNotices,
  });
}

async function callGeminiGenerateContent({
  systemInstructionText,
  contents,
  maxOutputTokens = 1024,
  responseMimeType = "",
  temperature,
}) {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  const model = String(process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();

  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      message: "Gemini API key is not configured on the server.",
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  const generationConfig = {
    maxOutputTokens,
    ...(responseMimeType ? { responseMimeType } : {}),
    ...(typeof temperature === "number" ? { temperature } : {}),
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstructionText }],
        },
        contents,
        generationConfig,
      }),
      signal: controller.signal,
    });

    const rawText = await response.text();
    let payload = null;
    try {
      payload = rawText ? JSON.parse(rawText) : null;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const upstreamMsg = payload?.error?.message || "";
      if (response.status === 429) {
        return {
          ok: false,
          status: 429,
          message:
            "AI service is currently busy due to API rate limits. Please wait a moment and click Retry.",
        };
      }
      if (response.status === 503) {
        return {
          ok: false,
          status: 503,
          message: upstreamMsg
            ? `AI service is temporarily unavailable: ${upstreamMsg}`
            : "AI service is temporarily experiencing high demand. Please click Retry.",
        };
      }
      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          status: 502,
          message: "AI service authentication failed on the server.",
        };
      }
      return {
        ok: false,
        status: 502,
        message: upstreamMsg
          ? `AI service error: ${upstreamMsg}`
          : "AI service could not generate a response right now.",
      };
    }

    const candidate = payload?.candidates?.[0];
    const replyText = (candidate?.content?.parts || [])
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("")
      .trim();

    if (!replyText) {
      const blockReason = payload?.promptFeedback?.blockReason || candidate?.finishReason;
      return {
        ok: false,
        status: 502,
        message: blockReason
          ? `AI could not answer this prompt (${blockReason}). Please rephrase and try again.`
          : "AI returned an empty response. Please click Retry.",
      };
    }

    return {
      ok: true,
      status: 200,
      reply: replyText,
      model,
    };
  } catch (err) {
    if (err?.name === "AbortError") {
      return {
        ok: false,
        status: 504,
        message: "AI service timed out while generating a reply. Please click Retry.",
      };
    }
    return {
      ok: false,
      status: 502,
      message: "Unable to reach the Gemini AI service. Please check your connection and Retry.",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Universal Authenticated Gemini AI Chat Endpoint
export const chatWithAI = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message for the AI assistant.",
      });
    }

    if (message.length > MAX_AI_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Message is too long (${message.length}/${MAX_AI_MESSAGE_LENGTH} characters). Please shorten your question.`,
      });
    }

    const rateLimit = checkAndRecordAiRateLimit(req.user.id);
    if (!rateLimit.allowed) {
      res.set("Retry-After", String(rateLimit.retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message: rateLimit.message,
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      });
    }

    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    const contents = buildGeminiContents(history, message);

    let systemInstructionText = "";
    let facultyPlaceholderMap = null;

    if (req.user.role === "student") {
      const studentContext = await fetchStudentAcademicContext(req.user);
      systemInstructionText = buildStudentSystemInstruction(studentContext);
    } else if (req.user.role === "faculty") {
      const { aiContext, studentPlaceholderMap } =
        await buildAnonymizedFacultyAiContext(req.user);
      facultyPlaceholderMap = studentPlaceholderMap;
      systemInstructionText = buildFacultySystemInstruction(aiContext);
    } else {
      const adminSummary = await buildAdminAnalyticsSummary();
      systemInstructionText = buildAdminSystemInstruction(adminSummary);
    }

    const geminiResult = await callGeminiGenerateContent({
      systemInstructionText,
      contents,
    });

    if (!geminiResult.ok) {
      return res.status(geminiResult.status).json({
        success: false,
        message: geminiResult.message,
      });
    }

    let finalReply = geminiResult.reply;
    if (req.user.role === "faculty" && facultyPlaceholderMap && facultyPlaceholderMap.size > 0) {
      const hydrated = hydrateStudentPlaceholders(finalReply, facultyPlaceholderMap);
      finalReply = hydrated.text;

      // If prompt was about attendance warnings/defaulters and the model didn't reference any placeholder tokens,
      // append the verified server-hydrated defaulter summary while keeping Gemini completely PII-free.
      if (
        hydrated.matchedCount === 0 &&
        /(attendance|warning|defaulter|shortage|detention|75%)/i.test(message)
      ) {
        const lines = Array.from(facultyPlaceholderMap.values()).map((rec) => {
          const lec = rec.held > 0 ? ` (${rec.attended}/${rec.held} lectures)` : "";
          return `- **${rec.name}** (${rec.enrollment}) — Course ${rec.courseCode}: ${rec.attendancePercentage}%${lec}`;
        });
        finalReply = `${finalReply}\n\n**Verified Below-75% Attendance Records (Your Courses):**\n${lines.join("\n")}`;
      }
    }

    return res.json({
      success: true,
      role: req.user.role,
      reply: finalReply,
      model: geminiResult.model,
      remainingRequests: rateLimit.remaining,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unexpected server error while processing your AI request.",
    });
  }
};

const DRAFT_REVIEW_LABEL = "AI Draft - Faculty Review Required";

function parseTargetMarksScheme(marksInput) {
  const str = String(marksInput || "").trim();
  const match = str.match(/\b(70|30|20)\b/);
  if (!match) return null;
  const totalMarks = Number(match[1]);
  if (totalMarks === 70) {
    return {
      totalMarks: 70,
      examType: "GTU End-Semester Examination Draft",
      duration: "2 Hours 30 Minutes",
      sectionGuide:
        "Create exactly 5 sections (Q.1 to Q.5), each worth 14 marks (sub-questions 3, 4, 7 marks; 3 + 4 + 7 = 14). Sum of all question marks MUST equal exactly 70.",
    };
  }
  if (totalMarks === 30) {
    return {
      totalMarks: 30,
      examType: "GTU Mid-Semester Examination Draft",
      duration: "1 Hour 15 Minutes",
      sectionGuide:
        "Create exactly 3 sections: Q.1 (10 marks: 3 + 3 + 4), Q.2 (10 marks: 5 + 5), Q.3 (10 marks: 5 + 5). Sum of all question marks MUST equal exactly 30.",
    };
  }
  return {
    totalMarks: 20,
    examType: "Continuous Internal Assessment (CIA) Draft",
    duration: "45 Minutes",
    sectionGuide:
      "Create exactly 2 sections: Q.1 (10 marks: 3 + 3 + 4) and Q.2 (10 marks: 5 + 5). Sum of all question marks MUST equal exactly 20.",
  };
}

export function validateAndNormalizePaperJson(rawText, expectedTotalMarks) {
  let cleaned = String(rawText || "").trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  }

  let parsed = null;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return { ok: false, reason: "Model response was not valid JSON." };
  }

  const rawSections = Array.isArray(parsed?.sections) ? parsed.sections : [];
  if (rawSections.length === 0) {
    return { ok: false, reason: "No question sections found in AI response." };
  }

  const sections = [];
  let grandTotal = 0;

  for (const sec of rawSections) {
    const sectionName = String(sec?.sectionName || "").trim();
    const instruction = String(sec?.instruction || "").trim();
    const rawQuestions = Array.isArray(sec?.questions) ? sec.questions : [];
    if (!sectionName || rawQuestions.length === 0) {
      return { ok: false, reason: "Section missing title or questions." };
    }

    const questions = [];
    let sectionSum = 0;
    for (let i = 0; i < rawQuestions.length; i++) {
      const q = rawQuestions[i];
      const text = String(q?.text || "").trim();
      const marks = Number(q?.marks);
      if (!text || !Number.isInteger(marks) || marks <= 0) {
        return {
          ok: false,
          reason: `Invalid question text or marks in ${sectionName}.`,
        };
      }
      sectionSum += marks;
      questions.push({
        qNo: String(q?.qNo || `${i + 1}`).trim(),
        text,
        marks,
        co: String(q?.co || "CO1").trim(),
        bloom: String(q?.bloom || "Understand").trim(),
      });
    }

    if (
      sec?.sectionMarks !== undefined &&
      Number(sec.sectionMarks) !== sectionSum
    ) {
      return {
        ok: false,
        reason: `Section "${sectionName}" question marks sum to ${sectionSum}, expected ${sec.sectionMarks}.`,
      };
    }

    grandTotal += sectionSum;
    sections.push({
      sectionName,
      instruction,
      sectionMarks: sectionSum,
      questions,
    });
  }

  if (grandTotal !== expectedTotalMarks) {
    return {
      ok: false,
      reason: `Paper marks sum to ${grandTotal}, expected ${expectedTotalMarks}.`,
    };
  }

  return { ok: true, totalMarks: grandTotal, sections };
}

function buildQuestionPaperOutputs({
  subject,
  scheme,
  bloomLevel,
  topics,
  facultyName,
  department,
  sections,
}) {
  const generatedDate = new Date().toLocaleDateString("en-IN");

  const markdownSections = sections
    .map((sec) => {
      const qLines = sec.questions
        .map(
          (q) =>
            `- **${q.qNo}** (${q.marks} Marks | ${q.co} | ${q.bloom}): ${q.text}`
        )
        .join("\n");
      return `**${sec.sectionName} (${sec.sectionMarks} Marks)**\n${
        sec.instruction ? `${sec.instruction}\n` : ""
      }${qLines}`;
    })
    .join("\n\n");

  const markdownText = [
    `**${DRAFT_REVIEW_LABEL}**`,
    `**${scheme.examType} — ${subject}**`,
    `**Department:** ${department} | **Faculty Examiner:** ${facultyName}`,
    `**Total Marks:** ${scheme.totalMarks} Marks (Verified Sum) | **Duration:** ${scheme.duration}`,
    `**Bloom's Focus:** ${bloomLevel}`,
    `**Syllabus Topics:** ${topics}`,
    "",
    markdownSections,
    "",
    `**${DRAFT_REVIEW_LABEL} — Verify all questions, mark allocations, and GTU syllabus alignment before exam use.**`,
  ].join("\n");

  const sectionsHtml = sections
    .map((sec) => {
      const rows = sec.questions
        .map(
          (q) => `
        <tr>
          <td style="text-align:center;font-weight:bold;">${escapeHtml(q.qNo)}</td>
          <td>${escapeHtml(q.text)}</td>
          <td style="text-align:center;font-weight:bold;">${escapeHtml(q.marks)}</td>
          <td style="text-align:center;">${escapeHtml(q.co)}</td>
          <td style="text-align:center;">${escapeHtml(q.bloom)}</td>
        </tr>`
        )
        .join("");

      return `
      <div style="margin-top:20px;">
        <h4 style="margin:0 0 6px;font-size:15px;text-transform:uppercase;">${escapeHtml(sec.sectionName)} (${escapeHtml(sec.sectionMarks)} Marks)</h4>
        ${
          sec.instruction
            ? `<p style="margin:0 0 8px;font-size:13px;font-style:italic;">${escapeHtml(sec.instruction)}</p>`
            : ""
        }
        <table>
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="width:65px;">Q.No</th>
              <th>Question</th>
              <th style="width:70px;">Marks</th>
              <th style="width:65px;">CO</th>
              <th style="width:110px;">Bloom</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(subject)} — ${escapeHtml(DRAFT_REVIEW_LABEL)}</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body { font-family: 'Times New Roman', serif; color: #0f172a; margin: 28px auto; max-width: 880px; line-height: 1.45; }
    .draft-banner { border: 2px dashed #b45309; background: #fffbeb; color: #92400e; text-align: center; padding: 8px 12px; font-weight: bold; margin-bottom: 16px; font-family: Arial, sans-serif; font-size: 13px; }
    .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 14px; }
    .header h2 { margin: 0; font-size: 18px; text-transform: uppercase; }
    .header p { margin: 4px 0 0; font-size: 13px; }
    .meta { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 13px; }
    .meta td { border: none; padding: 4px 6px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #000; padding: 7px 8px; font-size: 13px; text-align: left; vertical-align: top; }
    .footer-note { margin-top: 22px; border-top: 1px solid #000; padding-top: 8px; text-align: center; font-size: 12.5px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="draft-banner">${escapeHtml(DRAFT_REVIEW_LABEL)}</div>
  <div class="header">
    <h2>C. K. Pithawala College of Engineering &amp; Technology, Surat</h2>
    <p>Department of ${escapeHtml(department)} · Gujarat Technological University (GTU Code: 009)</p>
    <p><strong>${escapeHtml(scheme.examType)}</strong></p>
  </div>
  <table class="meta">
    <tr>
      <td><strong>Subject:</strong> ${escapeHtml(subject)}</td>
      <td><strong>Date:</strong> ${escapeHtml(generatedDate)}</td>
    </tr>
    <tr>
      <td><strong>Faculty:</strong> ${escapeHtml(facultyName)}</td>
      <td><strong>Total Marks:</strong> ${escapeHtml(scheme.totalMarks)} Marks</td>
    </tr>
    <tr>
      <td><strong>Duration:</strong> ${escapeHtml(scheme.duration)}</td>
      <td><strong>Bloom's Level:</strong> ${escapeHtml(bloomLevel)}</td>
    </tr>
    <tr>
      <td colspan="2"><strong>Topics:</strong> ${escapeHtml(topics)}</td>
    </tr>
  </table>
  ${sectionsHtml}
  <div class="footer-note">${escapeHtml(DRAFT_REVIEW_LABEL)} — Total Marks Verified: ${escapeHtml(scheme.totalMarks)}</div>
</body>
</html>`;

  return { markdownText, html };
}

export const generateQuestionPaper = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "faculty") {
      return res.status(403).json({
        success: false,
        message: "Faculty authentication required.",
      });
    }

    const rateLimit = checkAndRecordAiRateLimit(req.user.id);
    if (!rateLimit.allowed) {
      res.set("Retry-After", String(rateLimit.retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message: rateLimit.message,
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      });
    }

    const cleanSubject = String(req.body?.subject || "").trim().slice(0, 160);
    const cleanTopics = String(req.body?.topics || "").trim().slice(0, 1000);
    const cleanBloom = String(
      req.body?.bloomLevel || "Balanced (Understand, Analyze, Apply)"
    )
      .trim()
      .slice(0, 120);
    const scheme = parseTargetMarksScheme(req.body?.marks);

    if (!cleanSubject) {
      return res.status(400).json({
        success: false,
        message: "Please select or enter a course subject.",
      });
    }
    if (!scheme) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid exam mark scheme (70, 30, or 20 marks).",
      });
    }
    if (!cleanTopics) {
      return res.status(400).json({
        success: false,
        message: "Please specify syllabus topics to include in the paper.",
      });
    }

    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const facultyName = profile.name || "Faculty Member";
    const department = profile.department || "Engineering";

    const systemInstructionText = [
      "You are an engineering university question paper author generating a structured GTU exam paper draft.",
      "Output ONLY valid JSON matching the exact schema below—no markdown fences, no commentary.",
      'Schema: {"sections":[{"sectionName":"string","instruction":"string","sectionMarks":number,"questions":[{"qNo":"string","text":"string","marks":integer,"co":"CO1..CO5","bloom":"Remember|Understand|Apply|Analyze|Evaluate|Create"}]}]}',
      scheme.sectionGuide,
      "Make sure every question is clear, original, technical, and mapped to realistic Course Outcomes (CO1-CO4) and Bloom taxonomy levels.",
    ].join("\n");

    const promptText = [
      `Course / Subject: ${cleanSubject}`,
      `Department: ${department}`,
      `Total Marks Required: ${scheme.totalMarks}`,
      `Exam Duration: ${scheme.duration}`,
      `Bloom's Taxonomy Focus: ${cleanBloom}`,
      `Syllabus Topics: ${cleanTopics}`,
      `Ensure the sum of every question's integer "marks" across all sections equals EXACTLY ${scheme.totalMarks}.`,
    ].join("\n");

    let contents = [{ role: "user", parts: [{ text: promptText }] }];
    let validated = null;
    let modelUsed = "";

    for (let attempt = 0; attempt < 2; attempt++) {
      const geminiResult = await callGeminiGenerateContent({
        systemInstructionText,
        contents,
        maxOutputTokens: 3200,
        responseMimeType: "application/json",
        temperature: 0.4,
      });

      if (!geminiResult.ok) {
        return res.status(geminiResult.status).json({
          success: false,
          message: geminiResult.message,
        });
      }

      modelUsed = geminiResult.model;
      const check = validateAndNormalizePaperJson(
        geminiResult.reply,
        scheme.totalMarks
      );
      if (check.ok) {
        validated = check;
        break;
      }

      contents = [
        ...contents,
        { role: "model", parts: [{ text: geminiResult.reply }] },
        {
          role: "user",
          parts: [
            {
              text: `Validation failed: ${check.reason}. Regenerate the complete JSON strictly so sectionMarks and all individual integer question marks sum to EXACTLY ${scheme.totalMarks}.`,
            },
          ],
        },
      ];
    }

    if (!validated) {
      return res.status(502).json({
        success: false,
        message: `AI-generated question paper marks did not add up to ${scheme.totalMarks} marks. Please click Retry.`,
      });
    }

    const { markdownText, html } = buildQuestionPaperOutputs({
      subject: cleanSubject,
      scheme,
      bloomLevel: cleanBloom,
      topics: cleanTopics,
      facultyName,
      department,
      sections: validated.sections,
    });

    return res.json({
      success: true,
      message: `${DRAFT_REVIEW_LABEL}: Generated ${scheme.totalMarks}-mark paper for ${cleanSubject}.`,
      draftNotice: DRAFT_REVIEW_LABEL,
      model: modelUsed,
      questionPaper: {
        draftNotice: DRAFT_REVIEW_LABEL,
        displaySubject: cleanSubject,
        department,
        facultyName,
        totalMarks: validated.totalMarks,
        duration: scheme.duration,
        examType: scheme.examType,
        displayTopics: cleanTopics,
        sections: validated.sections,
        markdownText,
        html,
      },
      html,
      markdown: markdownText,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unexpected error while generating question paper.",
    });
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
