import fs from "fs";
import path from "path";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { campusStore } from "../data/store.js";
import { Notice } from "../db/mongoSchemas.js";
import { xBase } from "../config/xbase.js";
import { NOTICES_UPLOAD_DIR } from "../middleware/upload.js";

export const VALID_NOTICE_AUDIENCES = ["Students", "Faculty", "All", "Final Year"];

export function normalizeNoticeAudience(rawValue) {
  const val = String(rawValue ?? "").trim().toLowerCase();
  if (!val || val === "all" || val === "all campus") return "All";
  if (val === "student" || val === "students" || val === "students only") return "Students";
  if (val === "faculty" || val === "faculty only") return "Faculty";
  if (val === "final year" || val === "final_year" || val === "finalyear") return "Final Year";
  return null;
}

function formatSizeKb(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

async function resolveOptionalViewer(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "ckpcet_super_secret_jwt_key_gtu_009_2026"
    );
    const user = campusStore.findUserById(decoded.id);
    if (!user) return null;

    let semesterNum = parseInt(String(user.semester || "").replace(/\D/g, ""), 10) || 5;
    if (user.role === "student" && user.enrollment && xBase.isPostgresConnected) {
      try {
        const sRes = await xBase.sql(
          "SELECT semester FROM students WHERE enrollment = $1 LIMIT 1;",
          [String(user.enrollment)]
        );
        if (sRes?.rows?.[0]?.semester) {
          semesterNum = parseInt(sRes.rows[0].semester, 10) || semesterNum;
        }
      } catch {
        // use default
      }
    }
    return { ...user, semesterNum };
  } catch {
    return "INVALID_TOKEN";
  }
}

export function doesNoticeMatchViewer(notice, viewer) {
  const audience =
    normalizeNoticeAudience(notice?.audience || notice?.target) || "All";
  const isArchived = Boolean(notice?.isArchived);

  if (viewer?.role === "admin") {
    return true;
  }

  if (isArchived) {
    return false;
  }

  if (!viewer) {
    return audience === "All";
  }

  if (viewer.role === "faculty") {
    return audience === "All" || audience === "Faculty";
  }

  if (viewer.role === "student") {
    if (audience === "All" || audience === "Students") return true;
    if (audience === "Final Year") {
      return Number(viewer.semesterNum) >= 7;
    }
    return false;
  }

  return audience === "All";
}

function formatNoticePayload(n, idx = 0) {
  const audience = normalizeNoticeAudience(n.audience || n.target) || "All";
  const firstAtt =
    Array.isArray(n.attachments) && n.attachments.length > 0 ? n.attachments[0] : null;
  const attachmentUrl = firstAtt?.fileUrl || "";
  const attachmentName = firstAtt?.fileName || "";

  return {
    id: n.refNo || String(n.noticeId) || String(n._id || idx + 1),
    noticeId: n.noticeId,
    refNo: n.refNo || `CIRC-${idx + 1}`,
    title: n.title,
    category: n.category || "General",
    department: n.department || "General Administration",
    date:
      n.date ||
      (n.createdAt
        ? new Date(n.createdAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : ""),
    priority: n.priority || (n.isUrgent ? "High" : "Medium"),
    audience,
    target: audience,
    isUrgent: Boolean(n.isUrgent || n.priority === "High"),
    isArchived: Boolean(n.isArchived),
    archivedAt: n.archivedAt || null,
    archivedBy: n.archivedBy || "",
    description: n.description || "",
    message: n.description || "",
    attachments: Array.isArray(n.attachments) ? n.attachments : [],
    attachmentUrl,
    attachmentName,
    publishedBy: n.publishedBy || "Office of the Principal",
  };
}

// READ: Get Notices (strictly scoped by authenticated viewer role & audience)
export const getNotices = async (req, res) => {
  try {
    const viewer = await resolveOptionalViewer(req);
    if (viewer === "INVALID_TOKEN") {
      return res.status(401).json({ success: false, message: "Invalid or expired JWT token." });
    }

    const requestedRole = String(req.query.role || "").trim().toLowerCase();
    if (requestedRole === "faculty" && (!viewer || !["faculty", "admin"].includes(viewer.role))) {
      return res.status(401).json({ success: false, message: "Faculty or admin token required." });
    }

    let rawNotices = [];
    if (xBase.isMongoConnected) {
      rawNotices = await Notice.find({}).lean().sort({ createdAt: -1, noticeId: -1 });
    } else {
      rawNotices = campusStore.getNotices();
    }

    const visible = rawNotices
      .filter((n) => doesNoticeMatchViewer(n, viewer))
      .map((n, idx) => formatNoticePayload(n, idx));

    res.json({ success: true, count: visible.length, notices: visible });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// CREATE: Publish New Notice (Admin-only, optional PDF attachment, single Audience standard)
export const createNotice = async (req, res) => {
  try {
    const {
      title,
      category,
      department,
      priority,
      audience,
      target,
      description,
      message,
      isUrgent,
    } = req.body;

    const cleanTitle = String(title || "").trim();
    const cleanMessage = String(message ?? description ?? "").trim();

    if (!cleanTitle) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: "Notice title is required." });
    }
    if (!cleanMessage) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: "Notice message/content is required." });
    }

    const normalizedAudience = normalizeNoticeAudience(audience ?? target ?? "All");
    if (!normalizedAudience) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: "Audience must be one of: Students, Faculty, All, Final Year.",
      });
    }

    const noticeId = Date.now();
    const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
    const refNo = `CKPCET/CIRC/2026/${suffix}-${String(noticeId).slice(-4)}`;

    const attachments = req.file
      ? [
          {
            fileName: req.file.originalname,
            fileUrl: `/api/notices/attachment/${encodeURIComponent(req.file.filename)}`,
            fileSize: formatSizeKb(req.file.size),
          },
        ]
      : [];

    const doc = {
      noticeId,
      refNo,
      title: cleanTitle,
      category: String(category || "General").trim() || "General",
      department: String(department || "Principal Office").trim() || "Principal Office",
      date: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      priority: ["High", "Medium", "Low"].includes(priority) ? priority : "Medium",
      audience: normalizedAudience,
      target: normalizedAudience,
      isUrgent: Boolean(isUrgent === true || isUrgent === "true" || priority === "High"),
      isArchived: false,
      archivedAt: null,
      archivedBy: "",
      description: cleanMessage,
      tags: ["CKPCET", String(category || "Circular").trim()],
      attachments,
      viewCount: 0,
      publishedBy: req.user?.name || "Administrator",
    };

    if (xBase.isMongoConnected) {
      await Notice.create(doc);
    } else {
      campusStore.addNotice({ id: refNo, ...doc });
    }

    res.status(201).json({
      success: true,
      message: `Circular "${cleanTitle}" published to ${normalizedAudience}.`,
      notice: formatNoticePayload(doc),
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE: Edit Circular Details (Admin-only, supports unarchiving & optional new PDF)
export const updateNotice = async (req, res) => {
  try {
    let id = req.params.id || "";
    if (req.params[0]) id += req.params[0];
    id = decodeURIComponent(id);

    const {
      title,
      category,
      department,
      priority,
      audience,
      target,
      description,
      message,
      isUrgent,
      isArchived,
      date,
    } = req.body;

    const cleanTitle = title !== undefined ? String(title).trim() : undefined;
    const rawMsg = message !== undefined ? message : description;
    const cleanMessage = rawMsg !== undefined ? String(rawMsg).trim() : undefined;

    if (cleanTitle !== undefined && !cleanTitle) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: "Notice title cannot be empty." });
    }
    if (cleanMessage !== undefined && !cleanMessage) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: "Notice message cannot be empty." });
    }

    let normalizedAudience;
    if (audience !== undefined || target !== undefined) {
      normalizedAudience = normalizeNoticeAudience(audience ?? target);
      if (!normalizedAudience) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(400).json({
          success: false,
          message: "Audience must be one of: Students, Faculty, All, Final Year.",
        });
      }
    }

    const updateSet = {
      ...(cleanTitle !== undefined && { title: cleanTitle }),
      ...(category !== undefined && { category: String(category).trim() || "General" }),
      ...(department !== undefined && { department: String(department).trim() || "Administration" }),
      ...(priority !== undefined && ["High", "Medium", "Low"].includes(priority) && { priority }),
      ...(normalizedAudience !== undefined && {
        audience: normalizedAudience,
        target: normalizedAudience,
      }),
      ...(cleanMessage !== undefined && { description: cleanMessage }),
      ...(isUrgent !== undefined && {
        isUrgent: isUrgent === true || isUrgent === "true",
      }),
      ...(date && { date }),
    };

    if (isArchived !== undefined) {
      const archiveFlag = isArchived === true || isArchived === "true";
      updateSet.isArchived = archiveFlag;
      updateSet.archivedAt = archiveFlag ? new Date() : null;
      updateSet.archivedBy = archiveFlag ? req.user?.name || "Administrator" : "";
    }

    if (req.file) {
      updateSet.attachments = [
        {
          fileName: req.file.originalname,
          fileUrl: `/api/notices/attachment/${encodeURIComponent(req.file.filename)}`,
          fileSize: formatSizeKb(req.file.size),
        },
      ];
    }

    let updatedDoc = null;
    if (xBase.isMongoConnected) {
      updatedDoc = await Notice.findOneAndUpdate(
        { $or: [{ refNo: id }, { noticeId: Number(id) || -1 }] },
        { $set: updateSet },
        { new: true }
      ).lean();
    } else {
      const idx = campusStore.notices.findIndex(
        (n) => String(n.id) === String(id) || String(n.refNo) === String(id) || String(n.noticeId) === String(id)
      );
      if (idx !== -1) {
        campusStore.notices[idx] = { ...campusStore.notices[idx], ...updateSet };
        updatedDoc = campusStore.notices[idx];
      }
    }

    if (!updatedDoc) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: `Notice "${id}" not found.` });
    }

    res.json({
      success: true,
      message: `Circular "${updatedDoc.title}" updated successfully.`,
      notice: formatNoticePayload(updatedDoc),
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ARCHIVE: Archive Notice instead of permanent delete (Admin-only)
export const deleteNotice = async (req, res) => {
  try {
    let id = req.params.id || "";
    if (req.params[0]) id += req.params[0];
    id = decodeURIComponent(id);

    const adminName = req.user?.name || req.user?.email || "Administrator";
    const archiveSet = {
      isArchived: true,
      archivedAt: new Date(),
      archivedBy: adminName,
    };

    let archivedDoc = null;
    if (xBase.isMongoConnected) {
      archivedDoc = await Notice.findOneAndUpdate(
        { $or: [{ refNo: id }, { noticeId: Number(id) || -1 }] },
        { $set: archiveSet },
        { new: true }
      ).lean();
    } else {
      const idx = campusStore.notices.findIndex(
        (n) => String(n.id) === String(id) || String(n.refNo) === String(id) || String(n.noticeId) === String(id)
      );
      if (idx !== -1) {
        campusStore.notices[idx] = { ...campusStore.notices[idx], ...archiveSet };
        archivedDoc = campusStore.notices[idx];
      }
    }

    if (!archivedDoc) {
      return res.status(404).json({ success: false, message: `Notice "${id}" not found.` });
    }

    res.json({
      success: true,
      message: `Circular "${archivedDoc.title}" archived cleanly.`,
      notice: formatNoticePayload(archivedDoc),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const downloadNoticeAttachment = (req, res) => {
  try {
    const safeName = path.basename(String(req.params.filename || "").trim());
    if (!safeName || !safeName.toLowerCase().endsWith(".pdf")) {
      return res.status(400).json({ success: false, message: "Invalid PDF attachment." });
    }
    const fullPath = path.join(NOTICES_UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: "Attachment file not found." });
    }
    res.setHeader("Content-Type", "application/pdf");
    return res.sendFile(fullPath);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
