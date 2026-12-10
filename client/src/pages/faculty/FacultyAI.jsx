import { useState, useRef, useEffect } from "react";
import "./FacultyAI.css";
import {
  Bot,
  Send,
  Sparkles,
  BookOpen,
  FileText,
  GraduationCap,
  Copy,
  Check,
  RotateCcw,
  Download,
  Sliders,
  X,
  Award,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";
import { GTU_SUBJECT_LIST, buildClientGtuPaper } from "../../utils/gtuPaperClient";

function getLocalFacultyAiFallback(queryText, facultyName = "Prof. Suhani Chauhan") {
  const q = queryText.toLowerCase();

  if (q.includes("question paper") || q.includes("exam") || q.includes("paper")) {
    let m = "30 Marks";
    if (q.includes("70") || q.includes("end-sem") || q.includes("final") || q.includes("university")) {
      m = "70 Marks";
    } else if (q.includes("20") || q.includes("quiz") || q.includes("internal") || q.includes("cie")) {
      m = "20 Marks";
    }

    const paper = buildClientGtuPaper({
      subject: q,
      marks: m,
      facultyName,
      department: "Information Technology"
    });

    return `${paper.markdown}\n\n*(💡 Generated dynamically for ${paper.displaySubject} · ${paper.totalMarks} Marks. Export official printable HTML via **GTU Paper Builder**!)*`;
  }

  if (q.includes("lesson plan") || q.includes("syllabus")) {
    return `📚 **14-Week GTU Academic Lesson Plan (WAD - 3150711)**\n**Program**: B.E. Information Technology · Semester 5\n**Instructor**: ${facultyName}\n\n• **Weeks 1–3 (Module 1 — Modern Frontend Fundamentals)**:\n  - ES6+ syntax, Promises, Async/Await.\n  - React 19 Architecture: Virtual DOM, JSX, Component Lifecycle.\n  - *Lab*: Building responsive Single Page Applications.\n\n• **Weeks 4–6 (Module 2 — State & Hooks Architecture)**:\n  - useState, useEffect, useRef, useMemo, custom hooks.\n  - Component composition & Tailwind/Bootstrap styling.\n  - *Lab*: State management & API consumption.\n\n• **Weeks 7–8 (Mid-Semester Exams & Project Milestones)**:\n  - Internal assessment evaluations & Code Review 1.\n\n• **Weeks 9–11 (Module 3 — Backend API & Database Connectivity)**:\n  - Node.js runtime, Express routing, REST APIs, MongoDB Mongoose models.\n  - *Lab*: Full-stack CRUD with JWT Authentication.\n\n• **Weeks 12–14 (Module 4 — Security, Cloud Deployment & GTU Final Prep)**:\n  - Role-based access control, Docker containerization.\n  - GTU Remedial & Final Question Paper Solving sessions.`;
  }

  if (q.includes("co-po") || q.includes("bloom") || q.includes("rubric") || q.includes("nba")) {
    return `🎯 **NBA Outcome-Based Education (OBE) CO-PO Mapping & Rubrics**\n**Course**: Computer Networks & Web Tech · Information Technology\n\n**Course Outcomes (COs)**:\n• **CO1**: Understand principles of network layers, protocols & TCP/IP handshake. (PO1, PO2 — Weight: 3)\n• **CO2**: Analyze routing algorithms and subnet IP addressing. (PO2, PO3 — Weight: 3)\n• **CO3**: Design responsive full-stack web applications using modern JavaScript & React. (PO3, PO5 — Weight: 3)\n• **CO4**: Implement secure backend APIs with JWT 2FA authentication. (PO3, PO4, PO5 — Weight: 3)\n• **CO5**: Evaluate cloud hosting, load balancing & cybersecurity compliance. (PO5, PO12 — Weight: 2)\n\n**Continuous Evaluation Rubrics (30 Marks)**:\n- Practical Coding & Queries: 12 Marks\n- Problem Solving & Documentation: 8 Marks\n- Viva Voce & Conceptual Defense: 10 Marks`;
  }

  return `🤖 **CKPCET Faculty Teaching AI Copilot**\n\nWelcome ${facultyName}! I can assist you with:\n• 📝 **Automated GTU Question Paper Generation** with Bloom's Taxonomy.\n• 📚 **14-Week Outcome-Based Lesson Plans** with CO-PO mappings.\n• 🎯 **NBA CO-PO Attainment Matrices & Evaluation Rubrics**.\n• ⚠️ **Attendance Warning Circulars & Remedial Tutorial Schedules**.`;
}

function FacultyAI() {
  let facultyName = "Prof. Suhani Chauhan";
  let storedUser = null;
  try {
    storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name) {
      facultyName = storedUser.name === "Dr. Suhani Chauhan" ? "Prof. Suhani Chauhan" : storedUser.name;
    }
  } catch (e) {}

  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: `👋 Welcome ${facultyName}! I'm your CKPCET AI Teaching Assistant. How can I assist you with GTU question papers, 14-week lesson plans, NBA CO-PO mapping, or attendance warning circulars today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [showQuestionPaperBuilder, setShowQuestionPaperBuilder] = useState(false);

  // Question paper builder form
  const [qpSubject, setQpSubject] = useState(GTU_SUBJECT_LIST[0].name);
  const [qpMarks, setQpMarks] = useState("70 Marks (GTU End-Sem - 2 hr 30 min)");
  const [qpBloom, setQpBloom] = useState("Balanced (Understand, Analyze, Apply)");
  const [qpTopics, setQpTopics] = useState(GTU_SUBJECT_LIST[0].defaultTopics);
  const [isGeneratingPaper, setIsGeneratingPaper] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = async (textToSend = null) => {
    const query = typeof textToSend === "string" ? textToSend : input;
    if (!query.trim()) return;

    const userMsg = {
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput("");
    setIsTyping(true);

    try {
      const response = await fetch("http://localhost:5000/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "faculty",
          message: query,
          context: {
            name: facultyName,
            facultyId: storedUser?.facultyId || "CKP2022",
            department: "Information Technology",
          },
        }),
      });

      const data = await response.json();

      if (data.success && data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: data.reply,
            timestamp: data.timestamp || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      } else {
        const fallback = getLocalFacultyAiFallback(query, facultyName);
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: fallback,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }
    } catch {
      const fallback = getLocalFacultyAiFallback(query, facultyName);
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: fallback,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleSubjectChange = (newSubject) => {
    setQpSubject(newSubject);
    const found = GTU_SUBJECT_LIST.find((s) => s.name === newSubject);
    if (found) {
      setQpTopics(found.defaultTopics);
    }
  };

  const handleGeneratePaper = async (shouldDownload = true) => {
    setIsGeneratingPaper(true);
    let paperData = null;

    try {
      const response = await fetch("http://localhost:5000/api/ai/generate-question-paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: qpSubject,
          marks: qpMarks,
          bloomLevel: qpBloom,
          topics: qpTopics,
          facultyName,
          department: "Information Technology",
        }),
      });

      const data = await response.json();
      if (data.success && data.questionPaper) {
        paperData = {
          questionPaper: data.questionPaper,
          html: data.html,
          markdown: data.markdown,
        };
      }
    } catch (e) {
      console.warn("Backend paper API unavailable, using client generator:", e);
    } finally {
      setIsGeneratingPaper(false);
    }

    if (!paperData) {
      const fallback = buildClientGtuPaper({
        subject: qpSubject,
        marks: qpMarks,
        bloomLevel: qpBloom,
        topics: qpTopics,
        facultyName,
        department: "Information Technology",
      });
      paperData = {
        questionPaper: fallback,
        html: fallback.html,
        markdown: fallback.markdown,
      };
    }

    if (shouldDownload && paperData.html) {
      const safeName = qpSubject.slice(0, 15).replace(/[^a-zA-Z0-9]/g, "_");
      downloadBlob(`GTU_Question_Paper_${safeName}_${paperData.questionPaper.totalMarks}M.html`, paperData.html);
    }

    setShowQuestionPaperBuilder(false);
    setMessages((prev) => [
      ...prev,
      {
        sender: "user",
        text: `📋 Request: GTU Question Paper for ${qpSubject} (${qpMarks}).\nSyllabus Focus: ${qpTopics}`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      {
        sender: "ai",
        text: paperData.markdown,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  return (
    <div className="faculty-ai-page">
      <div className="ai-header">
        <div className="ai-header-left">
          <div className="ai-avatar-badge">
            <Bot size={28} />
          </div>
          <div>
            <h1>Faculty AI Teaching Copilot</h1>
            <p>Automated GTU Question Papers, 14-Week Lesson Plans, NBA CO-PO Matrices & Rubrics</p>
          </div>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-primary rounded-pill px-3 d-flex align-items-center gap-1"
            onClick={() => setShowQuestionPaperBuilder(true)}
          >
            <FileText size={16} /> GTU Paper Builder
          </button>
          <button
            type="button"
            className="reset-chat-btn"
            onClick={() => {
              setMessages([
                {
                  sender: "ai",
                  text: `👋 Chat reset. Ask me anything about GTU question papers, syllabus planning, or attendance notices!`,
                  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                },
              ]);
            }}
            title="Reset Chat"
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="quick-actions-bar">
        <button
          type="button"
          className="action-pill"
          onClick={() => handleSend("Generate a 70 Marks GTU End-Semester Question Paper with Bloom's taxonomy")}
        >
          <Sparkles size={16} /> GTU End-Sem Paper (70M)
        </button>
        <button
          type="button"
          className="action-pill"
          onClick={() => handleSend("Generate a 30 Marks GTU Mid-Semester Question Paper with Bloom's taxonomy")}
        >
          <FileText size={16} /> GTU Mid-Sem Paper (30M)
        </button>
        <button
          type="button"
          className="action-pill"
          onClick={() => handleSend("Generate 14-Week Outcome-Based Lesson Plan for Web Application Development")}
        >
          <BookOpen size={16} /> 14-Week Lesson Plan
        </button>
        <button
          type="button"
          className="action-pill"
          onClick={() => handleSend("Create NBA CO-PO Mapping & Continuous Evaluation Rubrics")}
        >
          <Award size={16} /> NBA CO-PO Matrix & Rubrics
        </button>
        <button
          type="button"
          className="action-pill"
          onClick={() => handleSend("Draft GTU Attendance Detention Warning Notice for Defaulter Students")}
        >
          <AlertCircle size={16} /> Attendance Warning Notice
        </button>
      </div>

      {/* Chat Container */}
      <div className="faculty-chat-container">
        <div className="messages-area">
          {messages.map((msg, index) => (
            <div key={index} className={`message-bubble-wrapper ${msg.sender}`}>
              <div className="bubble-avatar">
                {msg.sender === "ai" ? <Bot size={18} /> : "F"}
              </div>

              <div className="message-content-box">
                <div className="message-text">
                  {msg.text.split("\n").map((line, lIdx) => {
                    if (line.startsWith("• ") || line.startsWith("- ")) {
                      return (
                        <div key={lIdx} className="bullet-point">
                          {line}
                        </div>
                      );
                    }
                    if (line.startsWith("1. ") || line.startsWith("2. ") || line.startsWith("3. ") || line.startsWith("4. ") || line.startsWith("5. ")) {
                      return (
                        <div key={lIdx} className="numbered-point fw-medium">
                          {line}
                        </div>
                      );
                    }
                    return line ? <p key={lIdx} className="mb-1">{line}</p> : <div key={lIdx} className="my-1" />;
                  })}
                </div>

                <div className="message-footer">
                  <span className="message-time">{msg.timestamp}</span>
                  {msg.sender === "ai" && (
                    <button
                      className="copy-btn"
                      onClick={() => handleCopy(msg.text, index)}
                      title="Copy message text"
                    >
                      {copiedIndex === index ? (
                        <>
                          <Check size={13} className="text-success" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={13} /> Copy
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="message-bubble-wrapper ai">
              <div className="bubble-avatar">
                <Bot size={18} />
              </div>
              <div className="typing-indicator-box">
                <span className="dot"></span>
                <span className="dot"></span>
                <span className="dot"></span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          className="ai-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            placeholder="Ask AI to draft question papers, lesson plans, lab viva rubrics, or circulars..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
          />
          <button type="submit" className="send-btn" disabled={!input.trim() || isTyping}>
            <Send size={18} />
            <span>Generate</span>
          </button>
        </form>
      </div>

      {/* QUESTION PAPER BUILDER MODAL */}
      {showQuestionPaperBuilder && (
        <div className="modal-backdrop-custom">
          <div className="modal-card-custom" style={{ maxWidth: "600px" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 className="h5 fw-bold text-navy m-0 d-flex align-items-center gap-2">
                <FileText size={20} className="text-primary" /> GTU Question Paper Generator
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-light rounded-circle"
                onClick={() => setShowQuestionPaperBuilder(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-3">
              <label className="form-label small fw-bold">Subject & GTU Code</label>
              <select
                className="form-select"
                value={qpSubject}
                onChange={(e) => handleSubjectChange(e.target.value)}
              >
                {GTU_SUBJECT_LIST.map((subj) => (
                  <option key={subj.name} value={subj.name}>
                    {subj.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label className="form-label small fw-bold">Exam Scheme & Duration</label>
                <select
                  className="form-select"
                  value={qpMarks}
                  onChange={(e) => setQpMarks(e.target.value)}
                >
                  <option value="70 Marks (GTU End-Sem - 2 hr 30 min)">70 Marks (GTU End-Sem - 2 hr 30 min)</option>
                  <option value="30 Marks (Mid-Semester - 1 hr 15 min)">30 Marks (Mid-Semester - 1 hr 15 min)</option>
                  <option value="20 Marks (Continuous Internal Test - 45 min)">20 Marks (Continuous Internal Test - 45 min)</option>
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-bold">Bloom's Taxonomy Focus</label>
                <select
                  className="form-select"
                  value={qpBloom}
                  onChange={(e) => setQpBloom(e.target.value)}
                >
                  <option value="Balanced (Understand, Analyze, Apply)">Balanced (Understand, Analyze, Apply)</option>
                  <option value="Higher Order Thinking (Evaluate, Create)">Higher Order Thinking (Evaluate, Create)</option>
                  <option value="Foundational (Remember, Understand)">Foundational (Remember, Understand)</option>
                </select>
              </div>
            </div>

            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label small fw-bold m-0">Specific Topic Modules to Include</label>
                <span className="badge bg-light text-muted border" style={{ fontSize: "11px" }}>
                  Auto-updates with subject
                </span>
              </div>
              <textarea
                rows={2}
                className="form-control"
                value={qpTopics}
                onChange={(e) => setQpTopics(e.target.value)}
                placeholder="e.g. TCP/IP, Routing Protocols, Subnetting, Socket Programming"
              />
              <small className="text-muted d-block mt-1" style={{ fontSize: "11.5px" }}>
                💡 Automatically loads standard GTU syllabus topics. You can add or edit specific modules.
              </small>
            </div>

            <div className="d-flex justify-content-end gap-2 pt-3 border-top">
              <button
                type="button"
                className="btn btn-secondary rounded-pill px-3"
                onClick={() => setShowQuestionPaperBuilder(false)}
                disabled={isGeneratingPaper}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-outline-primary rounded-pill px-3 d-flex align-items-center gap-1"
                onClick={() => handleGeneratePaper(false)}
                disabled={isGeneratingPaper}
              >
                <FileText size={16} /> View in Chat
              </button>
              <button
                type="button"
                className="btn btn-primary rounded-pill px-4 d-flex align-items-center gap-2"
                onClick={() => handleGeneratePaper(true)}
                disabled={isGeneratingPaper}
              >
                <Download size={16} /> {isGeneratingPaper ? "Generating..." : "Generate & Download HTML"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyAI;
