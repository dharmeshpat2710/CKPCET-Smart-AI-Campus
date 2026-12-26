import multer from "multer";
import path from "path";
import fs from "fs";

const BASE_DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : null;

export const UPLOADS_DIR = BASE_DATA_DIR
  ? path.join(BASE_DATA_DIR, "uploads")
  : path.join(process.cwd(), "uploads");
const uploadDir = UPLOADS_DIR;
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`
    );
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const allowed = /pdf|doc|docx|zip|jpg|jpeg|png|txt/;
    const extname = allowed.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowed.test(file.mimetype);

    if (extname || mimetype) {
      return cb(null, true);
    }
    cb(
      new Error(
        "File format not supported. Only PDF, DOCX, ZIP, and Images allowed."
      )
    );
  },
});

const ALLOWED_ASSIGNMENT_EXTS = new Set([".pdf", ".docx", ".zip", ".rar"]);
const ALLOWED_ASSIGNMENT_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/x-zip-compressed",
  "multipart/x-zip",
  "application/vnd.rar",
  "application/x-rar-compressed",
  "application/x-rar",
  "application/octet-stream",
]);

const assignmentMulter = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();

    if (!ALLOWED_ASSIGNMENT_EXTS.has(ext)) {
      return cb(
        new Error(
          "Unsupported file format. Only PDF, DOCX, ZIP, or RAR files are allowed."
        )
      );
    }

    if (mime && !ALLOWED_ASSIGNMENT_MIMES.has(mime)) {
      return cb(
        new Error(
          "Invalid file MIME type. Only PDF, DOCX, ZIP, or RAR files are allowed."
        )
      );
    }

    return cb(null, true);
  },
});

export function handleAssignmentUpload(req, res, next) {
  assignmentMulter.single("submissionFile")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File is too large. Maximum allowed size is 10 MB.",
      });
    }

    return res.status(400).json({
      success: false,
      message: err.message || "Invalid submission file.",
    });
  });
}

export const PRIVATE_MATERIALS_DIR = BASE_DATA_DIR
  ? path.join(BASE_DATA_DIR, "private_materials")
  : path.join(process.cwd(), "private_materials");
if (!fs.existsSync(PRIVATE_MATERIALS_DIR)) {
  fs.mkdirSync(PRIVATE_MATERIALS_DIR, { recursive: true });
}

const materialStorage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, PRIVATE_MATERIALS_DIR);
  },
  filename(req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const safeExt = path.extname(file.originalname || "").toLowerCase();
    cb(null, `material-${uniqueSuffix}${safeExt}`);
  },
});

const ALLOWED_MATERIAL_EXTS = new Set([".pdf", ".ppt", ".pptx", ".docx", ".xlsx", ".zip"]);
const ALLOWED_MATERIAL_MIMES = new Set([
  "application/pdf",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/zip",
  "application/x-zip-compressed",
  "multipart/x-zip",
  "application/octet-stream",
]);

const courseMaterialMulter = multer({
  storage: materialStorage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB max
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();

    if (!ALLOWED_MATERIAL_EXTS.has(ext)) {
      return cb(
        new Error(
          "Unsupported file format. Only PDF, PPT, PPTX, DOCX, XLSX, or ZIP files are allowed."
        )
      );
    }

    if (mime && !ALLOWED_MATERIAL_MIMES.has(mime)) {
      return cb(
        new Error(
          "Invalid file MIME type. Only PDF, PPT, PPTX, DOCX, XLSX, or ZIP files are allowed."
        )
      );
    }

    return cb(null, true);
  },
});

export function handleCourseMaterialUpload(req, res, next) {
  courseMaterialMulter.single("materialFile")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File is too large. Maximum allowed size is 20 MB.",
      });
    }

    return res.status(400).json({
      success: false,
      message: err.message || "Invalid study material file.",
    });
  });
}

export const NOTICES_UPLOAD_DIR = path.join(uploadDir, "notices");
if (!fs.existsSync(NOTICES_UPLOAD_DIR)) {
  fs.mkdirSync(NOTICES_UPLOAD_DIR, { recursive: true });
}

const noticePdfStorage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, NOTICES_UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `notice-${uniqueSuffix}.pdf`);
  },
});

const noticePdfMulter = multer({
  storage: noticePdfStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();
    if (ext !== ".pdf") {
      return cb(new Error("Only PDF attachments (.pdf) are allowed for circulars."));
    }
    if (mime && mime !== "application/pdf" && mime !== "application/octet-stream") {
      return cb(new Error("Invalid attachment MIME type. Only PDF files are allowed."));
    }
    return cb(null, true);
  },
});

export function handleNoticePdfUpload(req, res, next) {
  const ct = String(req.headers["content-type"] || "").toLowerCase();
  if (!ct.includes("multipart/form-data")) {
    return next();
  }
  noticePdfMulter.single("attachment")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "PDF attachment is too large. Maximum allowed size is 10 MB.",
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message || "Invalid notice PDF attachment.",
    });
  });
}
