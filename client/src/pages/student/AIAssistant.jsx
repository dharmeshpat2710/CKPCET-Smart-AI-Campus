import { useState, useRef, useEffect } from "react";
import "./AIAssistant.css";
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
} from "lucide-react";

const SUGGESTED_QUERIES = [
  {
    id: "attendance",
    label: "Explain my attendance & GTU 75% status",
    icon: ClipboardCheck,
    prompt: "Explain my attendance and check my GTU 75% rule standing.",
  },
  {
    id: "study-plan",
    label: "Create a GTU Sem 5 Study Plan",
    icon: CalendarDays,
    prompt: "Create a detailed GTU study plan for me.",
  },
  {
    id: "assignments",
    label: "What assignments are due?",
    icon: FileText,
    prompt: "What assignments are due?",
  },
  {
    id: "notices",
    label: "Summarize today's campus notices",
    icon: Megaphone,
    prompt: "Summarize today's notices and circulars.",
  },
  {
    id: "interview",
    label: "Placement & Technical Interview Prep",
    icon: Briefcase,
    prompt: "Help me prepare for technical campus placement interviews.",
  },
  {
    id: "resume",
    label: "Review my Engineering Resume",
    icon: UserCheck,
    prompt: "Review my engineering resume for ATS optimization.",
  },
];

function getLocalAiFallback(queryText, userObj = null) {
  const studentName = typeof userObj === "string" ? userObj : userObj?.name || "Student";
  const attendance = typeof userObj === "object" && userObj?.attendance ? userObj.attendance : "86.4%";
  const q = queryText.toLowerCase();

  if (q.includes("attendance") || q.includes("75") || q.includes("present")) {
    return `📊 **GTU Attendance Intelligence Report**\n**Student**: ${studentName} (Information Technology, Sem 5)\n\n• **Overall Term Attendance**: **${attendance}**\n• **GTU 75% Regulation Standing**: 🟢 **SAFE & COMPLIANT** (Exceeds minimum by GTU 75% rule)\n\n**Detailed Subject Breakdown:**\n1. **Advanced DBMS (3150710)**: 28/31 (90.3%) — 🟢 Excellent\n2. **Web Application Dev (3150711)**: 26/29 (89.6%) — 🟢 Excellent\n3. **Computer Networks**: 27/30 (90.0%) — 🟢 Excellent\n4. **Computer Graphics (3150709)**: 23/28 (82.1%) — 🟢 Good\n5. **Analysis & Design of Algorithms (ADA)**: 17/22 (77.2%) — 🟡 *Close to 75% threshold*\n\n💡 **AI Proactive Recommendation**: Attend consecutive upcoming lectures to elevate your standing and eliminate any end-semester GTU detention risk.`;
  }

  if (q.includes("study plan") || q.includes("planner") || q.includes("schedule")) {
    return `📅 **Personalized GTU Semester 5 AI Study Planner**\n\n**Target**: Mid-Semester Assessment & GTU End-Sem Prep\n\n• **Monday & Wednesday (2.5 hrs/day)**:\n  - *Algorithm Analysis & Design*: Dynamic Programming, Greedy Methods, Graph Algorithms.\n• **Tuesday & Thursday (2 hrs/day)**:\n  - *Advanced DBMS*: Normalization (BCNF, 4NF), Transaction ACID Properties, Concurrency Control.\n• **Friday (2 hrs/day)**:\n  - *Web Application Development*: React Hooks, State Management, REST API integration.\n• **Saturday (3 hrs/day)**:\n  - *Computer Graphics & Data Science*: 2D Transformations, Pandas, NumPy matrix operations.\n• **Sunday (1.5 hrs)**:\n  - *Practical Revision & Lab Journal Submissions*.\n\n✨ *Tip: Spend 20 minutes daily reviewing GTU previous year question papers in the Library tab.*`;
  }

  if (q.includes("assignment") || q.includes("due") || q.includes("task")) {
    return `📝 **Active Assignments Summary (Information Technology)**\n\n1. **Advanced DBMS — Mini Project Documentation & Schema**\n   • **Faculty**: Prof. Suhani Chauhan\n   • **Deadline**: Due in **2 Days** (Friday, 5:00 PM)\n   • **Status**: ⚠️ Pending Submission\n\n2. **WAD — Full Stack React & Node Dashboard**\n   • **Faculty**: Prof. Suhani Chauhan\n   • **Deadline**: Due in **4 Days** (Sunday, 11:59 PM)\n   • **Status**: ⏳ In Progress (Draft saved)\n\n3. **Computer Graphics — OpenGL 2D Transformation File**\n   • **Faculty**: Dr. Amit Verma\n   • **Deadline**: Due in **6 Days**\n   • **Status**: ⚠️ Pending Submission\n\n👉 *You can submit assignments directly through the **Student Assignments** page.*`;
  }

  return `🤖 **CKPCET Smart AI Campus Assistant**\n\nHello ${studentName}! I am your AI academic mentor for **Information Technology (Semester 5)**.\n\nAsk me about attendance calculations, study schedules, interview prep, assignments, or code debugging!`;
}

function AIAssistant() {
  let initialName = "Dharmesh Patel";
  let storedUser = null;
  try {
    storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name) initialName = storedUser.name;
  } catch (e) {}

  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: `👋 Hello ${initialName}! I'm your CKPCET Smart AI Academic Assistant. How can I help you today with your courses, GTU 75% attendance rule, mid-semester exam plans, assignments, or placement prep?`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async (textToSend = null) => {
    const messageText = typeof textToSend === "string" ? textToSend : input;
    if (!messageText.trim()) return;

    const userMessage = {
      sender: "user",
      text: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInput("");
    setIsTyping(true);

    try {
      const response = await fetch("http://localhost:5000/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "student",
          message: messageText,
          context: {
            name: storedUser?.name || initialName,
            enrollment: storedUser?.enrollment || "240090116038",
            department: storedUser?.department || "Information Technology",
            semester: storedUser?.semester || "Semester 5",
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
        const fallback = getLocalAiFallback(messageText, storedUser || initialName);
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
      const fallback = getLocalAiFallback(messageText, storedUser || initialName);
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

  const handleResetChat = () => {
    setMessages([
      {
        sender: "ai",
        text: `👋 Chat reset. Ask me anything about your CKPCET academics, attendance, GTU syllabus, or placements!`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  return (
    <div className="ai-page">
      <div className="ai-header">
        <div className="ai-header-left">
          <div className="ai-avatar-badge">
            <Bot size={30} />
          </div>
          <div>
            <h1>Smart AI Campus Assistant</h1>
            <p>Empowering CKPCET Students with Real-Time Academic Intelligence</p>
          </div>
        </div>

        <button className="reset-chat-btn" onClick={handleResetChat} title="Reset Conversation">
          <RotateCcw size={16} />
          <span>Reset Chat</span>
        </button>
      </div>

      {/* Suggested Prompt Chips */}
      <div className="ai-suggestions-section">
        <span className="suggestions-label">
          <Sparkles size={16} aria-hidden="true" /> Quick AI Prompts:
        </span>
        <div className="suggestions-chips-grid">
          {SUGGESTED_QUERIES.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className="query-chip"
                onClick={() => handleSend(item.prompt)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Messages Container */}
      <div className="ai-chat-box">
        <div className="messages-area">
          {messages.map((msg, index) => (
            <div key={index} className={`message-bubble-wrapper ${msg.sender}`}>
              <div className="bubble-avatar">
                {msg.sender === "ai" ? <Bot size={18} /> : (storedUser?.name ? storedUser.name.charAt(0) : "S")}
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
                      aria-label="Copy message text"
                    >
                      {copiedIndex === index ? (
                        <>
                          <Check size={14} className="text-success" aria-hidden="true" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} aria-hidden="true" /> Copy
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
            placeholder="Ask AI anything about your CKPCET courses, attendance, GTU exams..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
            autoFocus
          />
          <button type="submit" className="send-btn" disabled={!input.trim() || isTyping}>
            <Send size={18} />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default AIAssistant;
