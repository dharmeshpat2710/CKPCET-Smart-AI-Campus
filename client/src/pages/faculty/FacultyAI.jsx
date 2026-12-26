import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  Send,
  Sparkles,
  BookOpen,
  FileText,
  Copy,
  Check,
  RotateCcw,
  Download,
  X,
  Award,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./FacultyAI.css";

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 10;

const EXAM_SCHEMES = [
  "70 Marks (GTU End-Sem - 2 hr 30 min)",
  "30 Marks (Mid-Semester - 1 hr 15 min)",
  "20 Marks (Continuous Internal Test - 45 min)",
];

const BLOOM_LEVELS = [
  "Balanced (Understand, Analyze, Apply)",
  "Higher Order Thinking (Evaluate, Create)",
  "Foundational (Remember, Understand)",
];

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function renderInlineBold(text, keyPrefix) {
  const str = String(text ?? "");
  const parts = str.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${keyPrefix}-b-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function renderFormattedReply(text) {
  const lines = String(text ?? "").split(/\r?\n/);
  const blocks = [];
  let listType = null;
  let listItems = [];

  const flushList = (keySeed) => {
    if (listItems.length === 0) return;
    if (listType === "ol") {
      blocks.push(
        <ol key={`ol-${keySeed}`} className="fai-list fai-list--ordered">
          {listItems.map((item, idx) => (
            <li key={`oli-${keySeed}-${idx}`}>
              {renderInlineBold(item, `oli-${keySeed}-${idx}`)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`ul-${keySeed}`} className="fai-list">
          {listItems.map((item, idx) => (
            <li key={`uli-${keySeed}-${idx}`}>
              {renderInlineBold(item, `uli-${keySeed}-${idx}`)}
            </li>
          ))}
        </ul>
      );
    }
    listType = null;
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      blocks.push(<div key={`sp-${idx}`} className="fai-line-spacer" />);
      return;
    }

    const bulletMatch = line.match(/^(?:[-*•])\s+(.*)$/);
    if (bulletMatch) {
      if (listType && listType !== "ul") flushList(idx);
      listType = "ul";
      listItems.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+[.)]\s+(.*)$/);
    if (orderedMatch) {
      if (listType && listType !== "ol") flushList(idx);
      listType = "ol";
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`}>{renderInlineBold(line, `p-${idx}`)}</p>
    );
  });

  flushList("end");
  return blocks;
}

function FacultyAI() {
  const navigate = useNavigate();

  const [facultyName, setFacultyName] = useState("Faculty Member");
  const [assignedCourses, setAssignedCourses] = useState([]);
  const [initLoading, setInitLoading] = useState(true);
  const [initError, setInitError] = useState("");

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [chatError, setChatError] = useState("");
  const [lastFailedRequest, setLastFailedRequest] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);

  // Question Paper Builder Modal State
  const [showPaperModal, setShowPaperModal] = useState(false);
  const [qpSubjectOption, setQpSubjectOption] = useState("");
  const [qpCustomSubject, setQpCustomSubject] = useState("");
  const [qpMarks, setQpMarks] = useState(EXAM_SCHEMES[0]);
  const [qpBloom, setQpBloom] = useState(BLOOM_LEVELS[0]);
  const [qpTopics, setQpTopics] = useState("");
  const [isGeneratingPaper, setIsGeneratingPaper] = useState(false);
  const [paperError, setPaperError] = useState("");
  const [lastPaperDownloadMode, setLastPaperDownloadMode] = useState(true);

  const messagesEndRef = useRef(null);

  const initAssistant = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }
    const role = storedUser?.role || localStorage.getItem("userRole");
    if (!token || (role && role !== "faculty")) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setInitLoading(true);
    setInitError("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/options`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to initialize Faculty AI.");
      }

      const resolvedName = data.faculty?.name || "Faculty Member";
      const courses = Array.isArray(data.courses) ? data.courses : [];
      setFacultyName(resolvedName);
      setAssignedCourses(courses);

      if (courses.length > 0) {
        setQpSubjectOption(`${courses[0].name} (${courses[0].code})`);
      } else {
        setQpSubjectOption("__custom__");
      }

      setMessages([
        {
          sender: "ai",
          isGreeting: true,
          text: `Welcome ${resolvedName}! Ask me in English, Hindi, or Gujarati to draft GTU question papers, 14-week lesson plans, NBA CO-PO matrices, or attendance warning notices based on your assigned courses.`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (err) {
      setInitError(err.message || "Unable to connect to campus AI service.");
    } finally {
      setInitLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    initAssistant();
  }, [initAssistant]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, chatError]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && showPaperModal && !isGeneratingPaper) {
        setShowPaperModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showPaperModal, isGeneratingPaper]);

  const buildRecentHistory = (sourceMessages) =>
    sourceMessages
      .filter((m) => !m.isGreeting && m.text && m.text.trim())
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => ({
        role: m.sender === "ai" ? "model" : "user",
        text: m.text,
      }));

  const handleSend = async (
    textToSend = null,
    { appendUser = true, overrideHistory = null } = {}
  ) => {
    const query = String(
      typeof textToSend === "string" ? textToSend : input
    ).trim();
    if (!query || isTyping) return;

    if (query.length > MAX_MESSAGE_LENGTH) {
      setChatError(
        `Message is too long (${query.length}/${MAX_MESSAGE_LENGTH} characters).`
      );
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    const historyToSend = overrideHistory || buildRecentHistory(messages);

    if (appendUser) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "user",
          text: query,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
      if (typeof textToSend !== "string") setInput("");
    }

    setChatError("");
    setLastFailedRequest(null);
    setIsTyping(true);

    try {
      const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: query,
          history: historyToSend,
        }),
      });

      if (response.status === 401 || response.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await response.json();
      if (!response.ok || !data?.success || !data?.reply) {
        throw new Error(data?.message || "Failed to generate AI response.");
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: data.reply,
          timestamp:
            data.timestamp ||
            new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
        },
      ]);
    } catch (err) {
      setLastFailedRequest({ query, history: historyToSend });
      setChatError(err.message || "Unable to connect to Gemini AI service.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopy = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      // Clipboard write unavailable
    }
  };

  const openPaperModal = () => {
    setPaperError("");
    if (!qpSubjectOption && assignedCourses.length > 0) {
      setQpSubjectOption(`${assignedCourses[0].name} (${assignedCourses[0].code})`);
    }
    setShowPaperModal(true);
  };

  const resolvedPaperSubject =
    qpSubjectOption === "__custom__" ? qpCustomSubject.trim() : qpSubjectOption.trim();

  const handleGeneratePaper = async (shouldDownload = true) => {
    if (isGeneratingPaper) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!resolvedPaperSubject) {
      setPaperError("Please select an assigned course or enter a subject name.");
      return;
    }

    if (!qpTopics.trim()) {
      setPaperError("Please enter syllabus topics or modules to cover.");
      return;
    }

    setLastPaperDownloadMode(shouldDownload);
    setPaperError("");
    setIsGeneratingPaper(true);

    try {
      const response = await fetch(`${API_BASE_URL}/ai/generate-question-paper`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: resolvedPaperSubject,
          marks: qpMarks,
          bloomLevel: qpBloom,
          topics: qpTopics.trim(),
        }),
      });

      if (response.status === 401 || response.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await response.json();
      if (!response.ok || !data?.success || !data?.questionPaper) {
        throw new Error(
          data?.message || "Failed to generate GTU question paper draft."
        );
      }

      if (shouldDownload && data.html) {
        const safeName = resolvedPaperSubject
          .slice(0, 20)
          .replace(/[^a-zA-Z0-9]/g, "_");
        downloadBlob(
          `GTU_AI_Draft_${safeName}_${data.questionPaper.totalMarks}M.html`,
          data.html
        );
      }

      setShowPaperModal(false);
      setPaperError("");

      setMessages((prev) => [
        ...prev,
        {
          sender: "user",
          text: `Generate Question Paper Draft: ${resolvedPaperSubject} (${qpMarks})\nSyllabus Topics: ${qpTopics.trim()}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
        {
          sender: "ai",
          text: data.markdown || data.questionPaper.markdownText,
          draftBadge: data.draftNotice || "AI Draft - Faculty Review Required",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (err) {
      setPaperError(
        err.message || "Unable to reach the Gemini question paper service."
      );
    } finally {
      setIsGeneratingPaper(false);
    }
  };

  if (initLoading) {
    return (
      <div className="fai-page">
        <div className="fai-state" role="status">
          <div className="fai-spinner" aria-hidden="true" />
          <p>Initializing Faculty AI Teaching Assistant...</p>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="fai-page">
        <div className="fai-state fai-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load Faculty AI</h2>
          <p>{initError}</p>
          <button
            type="button"
            className="fai-btn fai-btn--primary"
            onClick={initAssistant}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fai-page">
      {/* HEADER */}
      <header className="fai-header">
        <div className="fai-header-left">
          <div className="fai-avatar-badge" aria-hidden="true">
            <Bot size={22} />
          </div>
          <div>
            <h1>Faculty AI Teaching Assistant</h1>
            <p>
              Gemini-powered Question Paper Drafts, Lesson Plans, Rubrics &amp; Course Attendance Warnings
            </p>
          </div>
        </div>

        <div className="fai-header-actions">
          <button
            type="button"
            className="fai-header-btn fai-header-btn--primary"
            onClick={openPaperModal}
          >
            <FileText size={16} />
            GTU Paper Builder
          </button>
          <button
            type="button"
            className="fai-header-btn fai-header-btn--ghost"
            onClick={() => {
              setChatError("");
              setLastFailedRequest(null);
              setMessages([
                {
                  sender: "ai",
                  isGreeting: true,
                  text: `Chat cleared, ${facultyName}. Ask me about lesson plans, CO-PO mapping, or attendance warnings for your assigned courses.`,
                  timestamp: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                },
              ]);
            }}
            aria-label="Reset chat"
            title="Reset Chat"
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
        </div>
      </header>

      {/* QUICK ACTION PILLS */}
      <div className="fai-prompts-bar">
        <span className="fai-prompts-label">
          <Sparkles size={14} aria-hidden="true" /> Prompts:
        </span>
        <div className="fai-prompts-row">
          <button
            type="button"
            className="fai-prompt-chip"
            onClick={() =>
              handleSend(
                "Generate a 14-week outcome-based lesson plan for one of my assigned courses."
              )
            }
            disabled={isTyping}
          >
            <BookOpen size={15} />
            14-Week Lesson Plan
          </button>
          <button
            type="button"
            className="fai-prompt-chip"
            onClick={() =>
              handleSend(
                "Create an NBA CO-PO mapping table and continuous evaluation rubric."
              )
            }
            disabled={isTyping}
          >
            <Award size={15} />
            NBA CO-PO Matrix &amp; Rubrics
          </button>
          <button
            type="button"
            className="fai-prompt-chip"
            onClick={() =>
              handleSend(
                "Draft an attendance warning circular listing students below 75% attendance from my assigned courses."
              )
            }
            disabled={isTyping}
          >
            <AlertCircle size={15} />
            Attendance Warning Notice
          </button>
        </div>
      </div>

      {/* CHAT CONTAINER */}
      <div className="fai-chat-box">
        <div className="fai-messages-area">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`fai-bubble-wrapper ${
                msg.sender === "user"
                  ? "fai-bubble-wrapper--user"
                  : "fai-bubble-wrapper--ai"
              }`}
            >
              <div className="fai-bubble-avatar" aria-hidden="true">
                {msg.sender === "ai" ? <Bot size={17} /> : "F"}
              </div>

              <div className="fai-message-card">
                {msg.draftBadge && (
                  <div className="fai-draft-pill">{msg.draftBadge}</div>
                )}

                <div className="fai-message-text">
                  {renderFormattedReply(msg.text)}
                </div>

                <div className="fai-message-footer">
                  <span>{msg.timestamp}</span>
                  {msg.sender === "ai" && (
                    <button
                      type="button"
                      className="fai-copy-btn"
                      onClick={() => handleCopy(msg.text, index)}
                    >
                      {copiedIndex === index ? (
                        <>
                          <Check size={13} /> Copied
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
            <div className="fai-bubble-wrapper fai-bubble-wrapper--ai">
              <div className="fai-bubble-avatar" aria-hidden="true">
                <Bot size={17} />
              </div>
              <div className="fai-typing-box" aria-label="AI is generating reply">
                <span className="fai-dot" />
                <span className="fai-dot" />
                <span className="fai-dot" />
              </div>
            </div>
          )}

          {chatError && (
            <div className="fai-error-banner" role="alert">
              <div className="fai-error-text">
                <AlertCircle size={16} />
                <span>{chatError}</span>
              </div>
              {lastFailedRequest && (
                <button
                  type="button"
                  className="fai-btn fai-btn--danger-outline"
                  onClick={() =>
                    handleSend(lastFailedRequest.query, {
                      appendUser: false,
                      overrideHistory: lastFailedRequest.history,
                    })
                  }
                  disabled={isTyping}
                >
                  <RefreshCw size={14} />
                  Retry
                </button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <form
          className="fai-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Ask Gemini to draft lesson plans, evaluation rubrics, or course attendance warnings..."
            aria-label="Prompt input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
          />
          <span className="fai-char-count">
            {input.length}/{MAX_MESSAGE_LENGTH}
          </span>
          <button
            type="submit"
            className="fai-btn fai-btn--primary"
            disabled={!input.trim() || isTyping}
          >
            <Send size={16} />
            <span>Generate</span>
          </button>
        </form>

        <p className="fai-disclaimer">
          AI can make mistakes. Always verify generated question paper drafts and attendance warnings before publishing.
        </p>
      </div>

      {/* QUESTION PAPER BUILDER MODAL */}
      {showPaperModal && (
        <div
          className="fai-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fai-paper-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isGeneratingPaper) {
              setShowPaperModal(false);
            }
          }}
        >
          <div className="fai-modal">
            <div className="fai-modal-header">
              <div>
                <h2 id="fai-paper-modal-title">GTU Question Paper Generator</h2>
                <p>
                  AI Draft - Faculty Review Required · Marks automatically verified against scheme total
                </p>
              </div>
              <button
                type="button"
                className="fai-close-btn"
                onClick={() => !isGeneratingPaper && setShowPaperModal(false)}
                aria-label="Close paper builder dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="fai-modal-body">
              {paperError && (
                <div className="fai-error-banner" role="alert">
                  <div className="fai-error-text">
                    <AlertCircle size={16} />
                    <span>{paperError}</span>
                  </div>
                  <button
                    type="button"
                    className="fai-btn fai-btn--danger-outline"
                    onClick={() => handleGeneratePaper(lastPaperDownloadMode)}
                    disabled={isGeneratingPaper}
                  >
                    <RefreshCw size={14} />
                    Retry
                  </button>
                </div>
              )}

              <div className="fai-field">
                <label htmlFor="fai-qp-course">Subject / Assigned Course</label>
                <select
                  id="fai-qp-course"
                  value={qpSubjectOption}
                  onChange={(e) => setQpSubjectOption(e.target.value)}
                  disabled={isGeneratingPaper}
                >
                  {assignedCourses.map((c) => {
                    const label = `${c.name} (${c.code})`;
                    return (
                      <option key={c.code} value={label}>
                        {label}
                      </option>
                    );
                  })}
                  <option value="__custom__">Other / Custom Subject...</option>
                </select>
              </div>

              {qpSubjectOption === "__custom__" && (
                <div className="fai-field">
                  <label htmlFor="fai-qp-custom">Custom Subject Name &amp; Code</label>
                  <input
                    id="fai-qp-custom"
                    type="text"
                    placeholder="e.g. Computer Networks (3150710)"
                    value={qpCustomSubject}
                    onChange={(e) => setQpCustomSubject(e.target.value)}
                    disabled={isGeneratingPaper}
                  />
                </div>
              )}

              <div className="fai-field-row">
                <div className="fai-field">
                  <label htmlFor="fai-qp-marks">Exam Scheme &amp; Total Marks</label>
                  <select
                    id="fai-qp-marks"
                    value={qpMarks}
                    onChange={(e) => setQpMarks(e.target.value)}
                    disabled={isGeneratingPaper}
                  >
                    {EXAM_SCHEMES.map((scheme) => (
                      <option key={scheme} value={scheme}>
                        {scheme}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fai-field">
                  <label htmlFor="fai-qp-bloom">Bloom&apos;s Taxonomy Focus</label>
                  <select
                    id="fai-qp-bloom"
                    value={qpBloom}
                    onChange={(e) => setQpBloom(e.target.value)}
                    disabled={isGeneratingPaper}
                  >
                    {BLOOM_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="fai-field">
                <label htmlFor="fai-qp-topics">Syllabus Topics to Include</label>
                <textarea
                  id="fai-qp-topics"
                  rows={3}
                  placeholder="e.g. B+ Trees, Two-Phase Locking (2PL), Normalization (BCNF), Query Optimization"
                  value={qpTopics}
                  onChange={(e) => setQpTopics(e.target.value)}
                  disabled={isGeneratingPaper}
                />
              </div>
            </div>

            <div className="fai-modal-footer">
              <button
                type="button"
                className="fai-btn fai-btn--secondary"
                onClick={() => setShowPaperModal(false)}
                disabled={isGeneratingPaper}
              >
                Close
              </button>
              <button
                type="button"
                className="fai-btn fai-btn--outline"
                onClick={() => handleGeneratePaper(false)}
                disabled={isGeneratingPaper}
              >
                <FileText size={15} />
                {isGeneratingPaper ? "Generating..." : "View in Chat"}
              </button>
              <button
                type="button"
                className="fai-btn fai-btn--primary"
                onClick={() => handleGeneratePaper(true)}
                disabled={isGeneratingPaper}
              >
                <Download size={15} />
                {isGeneratingPaper ? "Generating..." : "Generate & Download HTML"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyAI;
