import express from "express";
import { campusStore } from "../data/store.js";
import { Inquiry } from "../db/mongoSchemas.js";
import { xBase } from "../config/xbase.js";
import { sendContactNotificationEmail } from "../services/emailService.js";
import { checkAndRecordContactRateLimit } from "../db/studentPortalSqlite.js";
import {
  getPublicUpdates,
  getPublicListByType,
  getPublicItemById,
} from "../db/updatesSqlite.js";

const router = express.Router();

// =========================================================================
// PUBLIC UPDATES (News & Notices backed by built-in node:sqlite)
// =========================================================================
router.get("/updates", (req, res) => {
  try {
    const data = getPublicUpdates();
    res.json({ success: true, ...data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/news", (req, res) => {
  try {
    const { category } = req.query;
    const news = getPublicListByType("news", category || "");
    res.json({ success: true, count: news.length, news });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/news/:id", (req, res) => {
  try {
    const result = getPublicItemById("news", req.params.id);
    if (!result) {
      return res.status(404).json({ success: false, message: "News article not found" });
    }
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/notices", (req, res) => {
  try {
    const { category } = req.query;
    const notices = getPublicListByType("notice", category || "");
    res.json({ success: true, count: notices.length, notices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/notices/:id", (req, res) => {
  try {
    const result = getPublicItemById("notice", req.params.id);
    if (!result) {
      return res.status(404).json({ success: false, message: "Notice not found" });
    }
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// =========================================================================
// PUBLIC CONTACT SUBMISSION (Validated + Rate Limited; Admin manages inbox)
// =========================================================================
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+0-9\s()-]{7,20}$/;

router.post("/contact", async (req, res) => {
  try {
    const cleanName = String(req.body?.name ?? "").trim();
    const cleanEmail = String(req.body?.email ?? "").trim().toLowerCase();
    const cleanPhone = String(req.body?.phone ?? "").trim();
    const cleanSubject = String(req.body?.subject ?? "").trim() || "General Enquiry";
    const cleanMessage = String(req.body?.message ?? "").trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid name (2 to 100 characters).",
      });
    }

    if (!cleanEmail || cleanEmail.length > 150 || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number (7 to 20 characters).",
      });
    }

    if (cleanSubject.length > 160) {
      return res.status(400).json({
        success: false,
        message: "Subject must be 160 characters or fewer.",
      });
    }

    if (cleanMessage.length < 10 || cleanMessage.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message must be between 10 and 2000 characters.",
      });
    }

    const clientIp =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      "unknown";

    const rateCheck = checkAndRecordContactRateLimit({
      ip: clientIp,
      email: cleanEmail,
    });
    if (!rateCheck.allowed) {
      res.set("Retry-After", String(rateCheck.retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message: rateCheck.message,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const inquiryId = `INQ_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const receivedAt = new Date().toISOString();
    const inquiryPayload = {
      id: inquiryId,
      inquiryId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone || "Not provided",
      programOfInterest: cleanSubject,
      subject: cleanSubject,
      message: cleanMessage,
      receivedAt,
      status: "Unread",
    };

    if (xBase.isMongoConnected) {
      await Inquiry.create({
        inquiryId: inquiryPayload.inquiryId,
        name: inquiryPayload.name,
        email: inquiryPayload.email,
        phone: inquiryPayload.phone,
        programOfInterest: inquiryPayload.programOfInterest,
        subject: inquiryPayload.subject,
        message: inquiryPayload.message,
        status: "New",
      });
    } else {
      campusStore.addInquiry(inquiryPayload);
    }

    const emailResult = await sendContactNotificationEmail(inquiryPayload).catch(
      (err) => ({ success: false, error: err.message })
    );

    return res.status(201).json({
      success: true,
      message:
        "Your message has been received by the C.K. Pithawala College of Engineering & Technology desk.",
      inquiryId,
      emailDelivery: emailResult,
      inquiry: inquiryPayload,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to submit your inquiry right now. Please try again.",
    });
  }
});

export default router;
