import express from "express";
import { verifyToken, isAdmin } from "../middleware/auth.js";
import { handleNoticePdfUpload } from "../middleware/upload.js";
import {
  getNotices,
  createNotice,
  updateNotice,
  deleteNotice,
  downloadNoticeAttachment,
} from "../controllers/noticeController.js";

const router = express.Router();

router.get("/attachment/:filename", downloadNoticeAttachment);
router.get("/", getNotices);
router.post("/", verifyToken, isAdmin, handleNoticePdfUpload, createNotice);
router.put("/:id*", verifyToken, isAdmin, handleNoticePdfUpload, updateNotice);
router.patch("/:id*/archive", verifyToken, isAdmin, deleteNotice);
router.delete("/:id*", verifyToken, isAdmin, deleteNotice);

export default router;
