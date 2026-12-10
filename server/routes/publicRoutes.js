import express from "express";
import { campusStore } from "../data/store.js";
import { Inquiry } from "../db/mongoSchemas.js";
import { xBase } from "../config/xbase.js";
import { sendContactNotificationEmail } from "../services/emailService.js";

const router = express.Router();

// Public contact form submission endpoint (MongoDB + Store)
router.post("/contact", async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: "Please provide your Name, Email, and Message.",
      });
    }

    const inquiryId = "INQ_" + Date.now();
    const inquiry = {
      id: inquiryId,
      inquiryId,
      name: name.trim(),
      email: email.trim(),
      phone: phone ? phone.trim() : "Not provided",
      programOfInterest: subject || "Engineering Admissions",
      subject: subject || "General Enquiry",
      message: message.trim(),
      receivedAt: new Date().toISOString(),
      status: "Unread",
    };

    if (xBase.isMongoConnected) {
      try {
        await Inquiry.create({
          inquiryId: inquiry.inquiryId,
          name: inquiry.name,
          email: inquiry.email,
          phone: inquiry.phone,
          programOfInterest: inquiry.programOfInterest,
          subject: inquiry.subject,
          message: inquiry.message,
          status: "New",
        });
      } catch (mErr) {
        console.warn("MongoDB inquiry create warning:", mErr.message);
      }
    }

    campusStore.addInquiry(inquiry);

    console.log("=================================================");
    console.log("📩 NEW CONTACT MESSAGE RECEIVED AT CKPCET DESK:");
    console.log(`👤 From: ${inquiry.name} (${inquiry.email})`);
    console.log(`📞 Phone: ${inquiry.phone}`);
    console.log(`📌 Subject: ${inquiry.subject}`);
    console.log(`💬 Message: "${inquiry.message}"`);
    console.log(`🕒 Time: ${inquiry.receivedAt}`);
    console.log("=================================================");

    // Dispatch live email notification
    const emailResult = await sendContactNotificationEmail(inquiry);

    res.json({
      success: true,
      message: "Your message has been received by C.K. Pithawala College of Engg & Tech administration desk and dispatched to official email.",
      inquiryId: inquiry.id,
      emailDelivery: emailResult,
      inquiry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin / Desk view inquiries (MongoDB + Store fallback)
router.get("/inquiries", async (req, res) => {
  try {
    let inquiries = null;

    if (xBase.isMongoConnected) {
      try {
        const dbInqs = await Inquiry.find().lean().sort({ createdAt: -1 });
        if (dbInqs && dbInqs.length > 0) {
          inquiries = dbInqs.map((i) => ({
            id: i.inquiryId || String(i._id),
            inquiryId: i.inquiryId,
            name: i.name,
            email: i.email,
            phone: i.phone || "Not provided",
            subject: i.subject || i.programOfInterest || "Admissions",
            message: i.message,
            receivedAt: i.createdAt || new Date().toISOString(),
            status: i.status === "Closed" || i.status === "Contacted" ? "Responded" : "Unread",
          }));
        }
      } catch (mErr) {
        console.warn("MongoDB inquiries query fallback:", mErr.message);
      }
    }

    if (!inquiries || inquiries.length === 0) {
      inquiries = campusStore.getInquiries();
    }

    res.json({
      success: true,
      count: inquiries.length,
      inquiries,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update inquiry status (MongoDB + Store)
router.put("/inquiries/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const mongoStatus = status === "Responded" ? "Contacted" : "New";

    // Update in store
    const idx = campusStore.inquiries.findIndex(
      (i) => String(i.id) === String(id) || String(i.inquiryId) === String(id)
    );
    if (idx !== -1) {
      campusStore.inquiries[idx].status = status || "Responded";
    }

    // Update in MongoDB
    if (xBase.isMongoConnected) {
      try {
        await Inquiry.findOneAndUpdate(
          { $or: [{ inquiryId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : undefined }] },
          { $set: { status: mongoStatus } }
        );
      } catch (mErr) {
        console.warn("MongoDB inquiry update warning:", mErr.message);
      }
    }

    res.json({
      success: true,
      message: `Inquiry ${id} status marked as ${status}.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete inquiry (MongoDB + Store)
router.delete("/inquiries/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const idx = campusStore.inquiries.findIndex(
      (i) => String(i.id) === String(id) || String(i.inquiryId) === String(id)
    );
    if (idx !== -1) {
      campusStore.inquiries.splice(idx, 1);
    }

    if (xBase.isMongoConnected) {
      try {
        await Inquiry.deleteOne({
          $or: [{ inquiryId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : undefined }],
        });
      } catch (mErr) {
        console.warn("MongoDB inquiry delete warning:", mErr.message);
      }
    }

    res.json({
      success: true,
      message: `Inquiry ${id} permanently deleted.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
