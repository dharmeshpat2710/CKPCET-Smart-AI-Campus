import { API_BASE_URL } from "../services/api";

export const PUBLIC_API_BASE = API_BASE_URL;

const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const MONTHS_INDEX = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export const FALLBACK_NEWS = [
  {
    id: 1,
    slug: "news-1",
    type: "news",
    date: "18 Jul 2026",
    publishedAt: "2026-07-18",
    title: "AI Workshop on Generative AI",
    category: "Workshop",
    isImportant: false,
    eventTime: "10:00 AM",
    venue: "Seminar Hall",
    topics: [
      "Introduction to Artificial Intelligence",
      "Prompt Engineering",
      "ChatGPT & Gemini",
      "AI Tools for Students",
      "Hands-on Practical Session",
    ],
    content: `C. K. Pithawala College of Engineering & Technology is organizing an AI Workshop on Generative AI for all students.

All students are encouraged to participate.`,
  },
  {
    id: 2,
    slug: "news-2",
    type: "news",
    date: "15 Jul 2026",
    publishedAt: "2026-07-15",
    title: "Smart India Hackathon Registration Open",
    category: "Hackathon",
    isImportant: false,
    eventTime: null,
    venue: null,
    topics: [],
    content: `Registration for Smart India Hackathon 2026 has started.

Students from all departments can participate.

Last Date:
25 July 2026

Interested students should register through the Innovation Cell.`,
  },
  {
    id: 3,
    slug: "news-3",
    type: "news",
    date: "10 Jul 2026",
    publishedAt: "2026-07-10",
    title: "Admission Open for First Year 2026",
    category: "Admission",
    isImportant: false,
    eventTime: null,
    venue: null,
    topics: [],
    content: `Admissions for the Academic Year 2026-27 have started.

Programs Offered:

• Information Technology
• Computer Engineering
• Civil Engineering
• Mechanical Engineering
• Electrical Engineering
• Electronics & Communication
• Artificial Intelligence & Machine Learning

Visit the Admission Cell for more details.`,
  },
];

export const FALLBACK_NOTICES = [
  {
    id: 1,
    slug: "notice-1",
    type: "notice",
    date: "17 Jul 2026",
    publishedAt: "2026-07-17",
    title: "Semester 5 Fee Circular",
    category: "Fees",
    isImportant: true,
    number: "CKPCET/ACAD/2026/101",
    department: "Accounts Department",
    content: `All Semester 5 students are informed to pay their tuition fees on or before 31 July 2026.

Students can pay fees through the college ERP portal or at the Accounts Office during working hours.

Late fee will be applicable after the due date.

For any queries, contact the Accounts Department.`,
  },
  {
    id: 2,
    slug: "notice-2",
    type: "notice",
    date: "14 Jul 2026",
    publishedAt: "2026-07-14",
    title: "GTU Mid-Sem Exam Timetable",
    category: "Exam",
    isImportant: true,
    number: "CKPCET/EXAM/2026/102",
    department: "Examination Cell",
    content: `GTU has released the Mid-Sem Examination timetable for all Semester 5 students.

Students are advised to download the timetable and prepare accordingly.

Reporting time is 20 minutes before the examination.`,
  },
  {
    id: 3,
    slug: "notice-3",
    type: "notice",
    date: "12 Jul 2026",
    publishedAt: "2026-07-12",
    title: "Library Membership Renewal",
    category: "Library",
    isImportant: false,
    number: "CKPCET/LIB/2026/103",
    department: "Central Library",
    content: `Students whose library membership has expired should renew it before 25 July 2026.

Carry your ID card while visiting the library.`,
  },
];

export function parseUpdateDate(dateStr, publishedAt) {
  let year = 2026;
  let monthIdx = 0;
  let day = 1;

  if (publishedAt && /^\d{4}-\d{2}-\d{2}/.test(publishedAt)) {
    const [y, m, d] = publishedAt.slice(0, 10).split("-").map(Number);
    if (y && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      year = y;
      monthIdx = m - 1;
      day = d;
    }
  } else if (dateStr) {
    const match = String(dateStr)
      .trim()
      .match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if (match) {
      day = Number(match[1]);
      const parsedMonth = MONTHS_INDEX[match[2].toLowerCase()];
      if (parsedMonth !== undefined) monthIdx = parsedMonth;
      year = Number(match[3]);
    }
  }

  const dateObj = new Date(year, monthIdx, day);
  const pad = (n) => String(n).padStart(2, "0");

  return {
    day: String(day).padStart(2, "0"),
    monthShort: MONTHS_SHORT[monthIdx] || "JAN",
    year: String(year),
    iso: `${year}-${pad(monthIdx + 1)}-${pad(day)}`,
    dateObj,
  };
}

export function isWithinLast7Days(dateStr, publishedAt) {
  const { dateObj } = parseUpdateDate(dateStr, publishedAt);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const itemMidnight = new Date(
    dateObj.getFullYear(),
    dateObj.getMonth(),
    dateObj.getDate()
  );

  const diffDays = (todayMidnight.getTime() - itemMidnight.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 7;
}

export function isImportantNotice(item) {
  if (!item) return false;
  if (item.isImportant) return true;
  const cat = String(item.category || "").toLowerCase();
  return cat === "fees" || cat === "exam";
}

export function normalizeCategory(category) {
  const raw = String(category || "General").trim();
  if (raw.toLowerCase() === "admissions") return "Admission";
  return raw;
}

export function getCategoryClass(category) {
  const cat = normalizeCategory(category).toLowerCase();
  switch (cat) {
    case "workshop":
      return "tag-workshop";
    case "hackathon":
      return "tag-hackathon";
    case "admission":
      return "tag-admission";
    case "exam":
      return "tag-exam";
    case "fees":
      return "tag-fees";
    case "library":
      return "tag-library";
    default:
      return "tag-default";
  }
}

function escapeIcsText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function parseClockTime(timeStr) {
  if (!timeStr) return null;
  const match = String(timeStr)
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return { hours, minutes };
}

export function downloadIcsEvent(item) {
  if (!item) return;
  const { dateObj } = parseUpdateDate(item.date, item.publishedAt);
  const pad = (n) => String(n).padStart(2, "0");
  const y = dateObj.getFullYear();
  const m = pad(dateObj.getMonth() + 1);
  const d = pad(dateObj.getDate());

  const parsedTime = parseClockTime(item.eventTime);
  let dtStartLine = "";
  let dtEndLine = "";

  if (parsedTime) {
    const startH = pad(parsedTime.hours);
    const startM = pad(parsedTime.minutes);
    const endHour = Math.min(parsedTime.hours + 2, 23);
    dtStartLine = `DTSTART:${y}${m}${d}T${startH}${startM}00`;
    dtEndLine = `DTEND:${y}${m}${d}T${pad(endHour)}${startM}00`;
  } else {
    const nextDay = new Date(dateObj);
    nextDay.setDate(nextDay.getDate() + 1);
    const ny = nextDay.getFullYear();
    const nm = pad(nextDay.getMonth() + 1);
    const nd = pad(nextDay.getDate());
    dtStartLine = `DTSTART;VALUE=DATE:${y}${m}${d}`;
    dtEndLine = `DTEND;VALUE=DATE:${ny}${nm}${nd}`;
  }

  const nowStamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const icsLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CKPCET//Latest Updates//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${item.slug || `update-${item.id}`}@ckpcet.ac.in`,
    `DTSTAMP:${nowStamp}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(item.title)}`,
    ...(item.venue ? [`LOCATION:${escapeIcsText(item.venue + ", CKPCET Surat")}`] : ["LOCATION:CKPCET Surat"]),
    `DESCRIPTION:${escapeIcsText(item.content)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([icsLines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${(item.title || "ckpcet-event").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getWhatsAppShareUrl(item, pageUrl) {
  const url = pageUrl || (typeof window !== "undefined" ? window.location.href : "");
  const parts = [`*${item?.title || "CKPCET Update"}*`];
  if (item?.date) parts.push(`Date: ${item.date}`);
  if (item?.venue) parts.push(`Venue: ${item.venue}`);
  if (url) parts.push(url);
  return `https://wa.me/?text=${encodeURIComponent(parts.join("\n"))}`;
}
