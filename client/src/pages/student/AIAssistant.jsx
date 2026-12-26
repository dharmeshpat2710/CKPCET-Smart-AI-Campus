import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  Send,
  Sparkles,
  ClipboardCheck,
  CalendarDays,
  FileText,
  Megaphone,
  Briefcase,
  UserCheck,
  RotateCcw,
  Copy,
  Check,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./AIAssistant.css";

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 10;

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
        <ol key={`ol-${keySeed}`} className="sai-list sai-list--ordered">
          {listItems.map((item, idx) => (
            <li key={`oli-${keySeed}-${idx}`}>
              {renderInlineBold(item, `oli-${keySeed}-${idx}`)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`ul-${keySeed}`} className="sai-list">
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
      blocks.push(<div key={`sp-${idx}`} className="sai-line-spacer" />);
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

const SUGGESTED_QUERIES = [
  {
    id: "attendance",
    label: "Attendance & 75% Status",
    icon: ClipboardCheck,
    prompt: "Explain my attendance and check my GTU 75% rule standing.",
  },
  {
    id: "study-plan",
    label: "Study Plan",
    icon: CalendarDays,
    prompt: "Create a detailed GTU study plan for me.",
  },
  {
    id: "assignments",
    label: "Pending Assignments",
    icon: FileText,
    prompt: "What assignments are due?",
  },
  {
    id: "notices",
    label: "Latest Notices",
    icon: Megaphone,
    prompt: "Summarize today's notices and circulars.",
  },
  {
    id: "interview",
    label: "Interview Prep",
    icon: Briefcase,
    prompt: "Help me prepare for technical campus placement interviews.",
  },
  {
    id: "resume",
    label: "Resume Checklist",
    icon: UserCheck,
    prompt: "Review my engineering resume for ATS optimization.",
  },
];

function AIAssistant() {
  const navigate = useNavigate();
  const [studentName, setStudentName] = useState("");
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [initError, setInitError] = useState("");

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [chatError, setChatError] = useState("");
  const [lastFailedRequest, setLastFailedRequest] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesEndRef = useRef(null);

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const initAssistant = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "student") {
      handleUnauthorized();
      return;
    }

    setLoadingProfile(true);
    setInitError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || "Failed to initialize AI assistant.");
      }

      const name = data.profile.name || "Student";
      setStudentName(name);
      setMessages([
        {
          sender: "ai",
          isGreeting: true,
          text: `Hello ${name}! Ask me in English, Hindi, or Gujarati about your attendance, timetable, assignments, or notices.`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (err) {
      setInitError(err.message || "Unable to connect to campus server.");
    } finally {
      setLoadingProfile(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    initAssistant();
  }, [initAssistant]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, chatError]);

  const buildRecentHistory = (sourceMessages) =>
    sourceMessages
      .filter((m) => !m.isGreeting && m.text && m.text.trim())
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => ({
        role: m.sender === "ai" ? "model" : "user",
        text: m.text,
      }));

  const sendMessageToServer = async (
    promptText,
    { appendUserBubble = true, overrideHistory = null } = {}
  ) => {
    const cleanText = String(promptText || "").trim();
    if (!cleanText || isTyping) return;

    if (cleanText.length > MAX_MESSAGE_LENGTH) {
      setChatError(
        `Message is too long (${cleanText.length}/${MAX_MESSAGE_LENGTH} characters).`
      );
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const historyPayload =
      Array.isArray(overrideHistory) ? overrideHistory : buildRecentHistory(messages);

    if (appendUserBubble) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "user",
          text: cleanText,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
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
          message: cleanText,
          history: historyPayload,
        }),
      });

      if (response.status === 401 || response.status === 403) {
        handleUnauthorized();
        return;
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from AI server.");
      }

      const data = await response.json();
      if (!response.ok || !data?.success || !data?.reply) {
        throw new Error(data?.message || "Failed to get AI response.");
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
      setLastFailedRequest({
        prompt: cleanText,
        history: historyPayload,
      });
      setChatError(err.message || "Unable to reach the AI assistant right now.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    if (text.length > MAX_MESSAGE_LENGTH) {
      setChatError(
        `Please shorten your message to ${MAX_MESSAGE_LENGTH} characters or fewer.`
      );
      return;
    }
    setInput("");
    sendMessageToServer(text, { appendUserBubble: true });
  };

  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleResetChat = () => {
    setChatError("");
    setLastFailedRequest(null);
    setMessages([
      {
        sender: "ai",
        isGreeting: true,
        text: `Chat cleared. Ask me anything about your courses, attendance, timetable, assignments, or notices.`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
  };

  if (loadingProfile) {
    return (
      <div className="sp-page sai-page">
        <div className="sp-state" role="status" aria-live="polite">
          <div className="sp-spinner" aria-hidden="true" />
          <h2>Loading AI Assistant</h2>
          <p>Connecting your verified academic session...</p>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="sp-page sai-page">
        <div className="sp-state sp-state--error" role="alert">
          <AlertCircle size={32} className="sp-state-icon--error" />
          <h2>Could not start AI Assistant</h2>
          <p>{initError}</p>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={initAssistant}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sp-page sai-page">
      <header className="sai-header">
        <div className="sai-header-left">
          <div className="sai-avatar-badge" aria-hidden="true">
            <Bot size={22} />
          </div>
          <div>
            <h1>Smart AI Campus Assistant</h1>
            <p>Live academic assistance for {studentName}</p>
          </div>
        </div>

        <button
          type="button"
          className="sai-reset-btn"
          onClick={handleResetChat}
        >
          <RotateCcw size={15} />
          <span>Reset Chat</span>
        </button>
      </header>

      {/* Single Scrollable Row of Prompts */}
      <div className="sai-prompts-bar">
        <span className="sai-prompts-label">
          <Sparkles size={14} aria-hidden="true" />
          Prompts:
        </span>
        <div className="sai-prompts-row">
          {SUGGESTED_QUERIES.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className="sai-prompt-chip"
                onClick={() =>
                  sendMessageToServer(item.prompt, { appendUserBubble: true })
                }
                disabled={isTyping}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Messages Container */}
      <div className="sai-chat-box">
        <div className="sai-messages-area">
          {messages.length === 0 ? (
            <div className="sai-empty-chat">
              Send a message or tap a prompt above to start.
            </div>
          ) : (
            messages.map((msg, index) => (
              <div
                key={index}
                className={`sai-bubble-wrapper sai-bubble-wrapper--${msg.sender}`}
              >
                <div className="sai-bubble-avatar" aria-hidden="true">
                  {msg.sender === "ai"
                    ? <Bot size={17} />
                    : studentName.charAt(0).toUpperCase() || "S"}
                </div>

                <div className="sai-message-card">
                  <div className="sai-message-text">
                    {renderFormattedReply(msg.text)}
                  </div>

                  <div className="sai-message-footer">
                    <span>{msg.timestamp}</span>
                    {msg.sender === "ai" && (
                      <button
                        type="button"
                        className="sai-copy-btn"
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
            ))
          )}

          {isTyping && (
            <div className="sai-bubble-wrapper sai-bubble-wrapper--ai">
              <div className="sai-bubble-avatar" aria-hidden="true">
                <Bot size={17} />
              </div>
              <div className="sai-typing-box" role="status" aria-label="AI is typing">
                <span className="sai-dot" />
                <span className="sai-dot" />
                <span className="sai-dot" />
              </div>
            </div>
          )}

          {chatError && (
            <div className="sai-error-banner" role="alert">
              <div className="sai-error-text">
                <AlertCircle size={18} />
                <span>{chatError}</span>
              </div>
              {lastFailedRequest && (
                <button
                  type="button"
                  className="sp-btn sp-btn--secondary sp-btn--sm"
                  onClick={() =>
                    sendMessageToServer(lastFailedRequest.prompt, {
                      appendUserBubble: false,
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

        <form className="sai-input-bar" onSubmit={handleFormSubmit}>
          <input
            type="text"
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Ask in English, Hindi, or Gujarati about attendance, timetable, assignments, or notices..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
            aria-label="Ask AI Assistant"
          />
          {input.length > 800 && (
            <span className="sai-char-count" aria-live="polite">
              {input.length}/{MAX_MESSAGE_LENGTH}
            </span>
          )}
          <button
            type="submit"
            className="sp-btn sp-btn--primary"
            disabled={!input.trim() || input.trim().length > MAX_MESSAGE_LENGTH || isTyping}
          >
            <Send size={16} />
            <span>Send</span>
          </button>
        </form>
        <p className="sai-disclaimer">
          AI can make mistakes. Check important information with the college.
        </p>
      </div>
    </div>
  );
}

export default AIAssistant;
