import mongoose from "mongoose";

// 1. Notices & Circulars Collection Schema
export const NoticeSchema = new mongoose.Schema(
  {
    noticeId: { type: Number, required: true, unique: true },
    refNo: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: {
      type: String,
      required: true,
      default: "General",
    },
    department: { type: String, default: "General Administration" },
    date: { type: String, required: true },
    priority: { type: String, enum: ["High", "Medium", "Low"], default: "Medium" },
    audience: {
      type: String,
      enum: ["Students", "Faculty", "All", "Final Year"],
      default: "All",
    },
    target: {
      type: String,
      enum: ["Students", "Faculty", "All", "Final Year", "all", "student", "faculty"],
      default: "All",
    },
    isUrgent: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
    archivedBy: { type: String, default: "" },
    description: { type: String, required: true },
    tags: [{ type: String }],
    attachments: [
      {
        fileName: String,
        fileUrl: String,
        fileSize: String,
      },
    ],
    viewCount: { type: Number, default: 0 },
    publishedBy: { type: String, default: "Office of the Principal" },
  },
  { timestamps: true }
);

// 2. Assignments & Submissions Collection Schema
export const AssignmentSchema = new mongoose.Schema(
  {
    assignmentId: { type: String, required: true, unique: true },
    courseCode: { type: String, default: "3150710" },
    subject: { type: String, default: "Advanced DBMS" },
    course: { type: String, default: "Advanced DBMS" },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    bloomTaxonomy: {
      type: String,
      enum: ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"],
      default: "Apply",
    },
    dueDate: { type: String, required: true },
    maxMarks: { type: Number, default: 30 },
    marks: { type: String, default: "30 Marks" },
    status: { type: String, default: "Active" },
    totalStudents: { type: Number, default: 68 },
    instructions: { type: String },
    rubrics: [{ criterion: String, weight: Number }],
    submissions: [
      {
        studentEnrollment: String,
        studentName: String,
        submittedAt: Date,
        fileUrl: String,
        file: String,
        grade: String,
        marksObtained: Number,
        feedback: String,
        status: { type: String, enum: ["Pending", "Submitted", "Graded"], default: "Pending" },
        gradedBy: String,
      },
    ],
  },
  { timestamps: true }
);

// 3. Study Materials & GTU Papers Collection Schema
export const StudyMaterialSchema = new mongoose.Schema(
  {
    materialId: { type: String, required: true, unique: true },
    courseCode: { type: String, default: "3150710" },
    subject: { type: String, default: "General Engineering" },
    course: { type: String, default: "General Engineering" },
    unitNumber: { type: Number, default: 1 },
    unitTitle: { type: String, default: "Course Resource" },
    resourceType: {
      type: String,
      default: "Lecture Notes",
    },
    type: { type: String, default: "Lecture Notes" },
    format: { type: String, default: "PDF" },
    title: { type: String, required: true },
    fileUrl: { type: String, default: "/materials/notes.pdf" },
    fileSize: { type: String, default: "3.4 MB" },
    size: { type: String, default: "3.4 MB" },
    uploaded: { type: String },
    downloadCount: { type: Number, default: 0 },
    uploadedBy: { type: String, default: "Prof. Suhani Chauhan" },
  },
  { timestamps: true }
);

// 4. AI Chat History & Diagnostic Logs Collection Schema
export const AIConversationSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true },
    userIdentifier: { type: String, required: true },
    role: { type: String, enum: ["student", "faculty", "admin"], required: true },
    topic: { type: String, default: "Campus Sahayak Query" },
    messages: [
      {
        sender: { type: String, enum: ["user", "model", "system"] },
        content: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    tokensUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// 5. Public Admissions & Visitor Inquiries Collection Schema
export const InquirySchema = new mongoose.Schema(
  {
    inquiryId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    programOfInterest: { type: String, required: true },
    department: { type: String, default: "Information Technology" },
    subject: { type: String, default: "General Admission Inquiry" },
    message: { type: String, required: true },
    status: { type: String, enum: ["New", "In Review", "Contacted", "Closed"], default: "New" },
    responseNote: { type: String },
  },
  { timestamps: true }
);

// Export Mongoose Models
export const Notice = mongoose.model("Notice", NoticeSchema);
export const Assignment = mongoose.model("Assignment", AssignmentSchema);
export const StudyMaterial = mongoose.model("StudyMaterial", StudyMaterialSchema);
export const AIConversation = mongoose.model("AIConversation", AIConversationSchema);
export const Inquiry = mongoose.model("Inquiry", InquirySchema);
