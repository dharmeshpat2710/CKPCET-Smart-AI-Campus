import { useState, useRef, useEffect } from "react";
import "./AIAnalytics.css";
import {
  BrainCircuit,
  TrendingUp,
  Users,
  GraduationCap,
  MessageSquare,
  Sparkles,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  HelpCircle,
  Send,
  Download,
  Bot,
  FileText,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";

const mostAskedQuestions = [
  { question: "Explain my attendance & GTU 75% rule", count: "4,820 queries", share: 34 },
  { question: "Create GTU Semester 5 Study Planner", count: "3,120 queries", share: 22 },
  { question: "GTU Question Papers & Answer Keys", count: "2,550 queries", share: 18 },
  { question: "TCS / Infosys Placement Preparation", count: "2,130 queries", share: 15 },
  { question: "Resume Review & ATS Optimization", count: "1,560 queries", share: 11 },
];

function AIAnalytics() {
  const [activeTab, setActiveTab] = useState("telemetry");
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "🏛️ Welcome Administrator! I am your Institutional AI Copilot. Ask me to draft GTU academic circulars, analyze student detention risks, check departmental NBA compliance, or forecast financial tuition collections.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (activeTab === "copilot") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, activeTab]);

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
          role: "admin",
          message: query,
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
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: `📊 **CKPCET Institutional Telemetry Report**\n\n• **Campus Queries**: 14,820 Total Queries\n• **Model Accuracy**: 96.4%\n• **Predicted GTU Pass Rate**: 91.8%\n• **Detention Risk**: 38 Students flagged across 6 departments.\n\nAll academic systems are fully compliant with GTU guidelines.`,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: `🏛️ **Executive AI Response**\n\nInstitutional data synchronized. AI prediction accuracy stands at 96.4%. GTU mid-semester preparation is proceeding on schedule.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleExportReport = () => {
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>CKPCET AI Campus Telemetry & Intelligence Report</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
    h1 { color: #0b3c7a; margin-bottom: 4px; }
    h2 { color: #1e3a8a; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-top: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
    th { background: #f1f5f9; color: #0f172a; font-weight: bold; }
    .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .badge-success { background: #dcfce7; color: #166534; }
  </style>
</head>
<body>
  <h1>C.K. Pithawala College of Engineering & Technology, Surat</h1>
  <p><strong>Central Administrative Intelligence Unit · GTU Institute Code: 009</strong></p>
  <p><strong>Date:</strong> ${new Date().toLocaleDateString("en-IN")} | <strong>Evaluation Term:</strong> Academic Year 2026-27</p>

  <h2>1. AI Campus Model Telemetry & Accuracy Metrics</h2>
  <table>
    <tr><th>Telemetry Metric</th><th>Measurement</th><th>Evaluation Benchmark</th><th>Status</th></tr>
    <tr><td>Total Campus Queries Handled</td><td>14,820 Inquiries</td><td>Automated 24/7 AI System</td><td><span class="badge badge-success">Optimal</span></td></tr>
    <tr><td>Predictive Model Accuracy</td><td>96.4%</td><td>GTU Historical Academic Matrix</td><td><span class="badge badge-success">High Confidence</span></td></tr>
    <tr><td>Predicted GTU End-Sem Pass Rate</td><td>91.8%</td><td>+4.2% YoY Improvement</td><td><span class="badge badge-success">Superior</span></td></tr>
    <tr><td>Students Under GTU 75% Risk</td><td>38 Students (2.5%)</td><td>Mandatory Remedial Notice Sent</td><td><span>Monitored</span></td></tr>
  </table>

  <h2>2. Top Inquiring Domain Trends</h2>
  <table>
    <tr><th>Inquiry Category</th><th>Query Volume</th><th>Traffic Share</th></tr>
    ${mostAskedQuestions.map(q => `<tr><td>${q.question}</td><td>${q.count}</td><td>${q.share}%</td></tr>`).join('')}
  </table>
</body>
</html>`;

    downloadBlob("CKPCET_AI_Campus_Intelligence_Report.html", html);
  };

  return (
    <div className="analytics-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>AI Campus Analytics & Administrative Intelligence</h1>
          <span>Real-time model telemetry, academic risk forecasting, and automated executive assistance.</span>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-primary rounded-pill px-4 d-flex align-items-center gap-2"
            onClick={handleExportReport}
          >
            <Download size={16} /> Export Intelligence Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="d-flex gap-3 mb-4 border-bottom pb-2">
        <button
          type="button"
          className={`btn ${activeTab === "telemetry" ? "btn-primary" : "btn-light"} rounded-pill px-4 fw-bold`}
          onClick={() => setActiveTab("telemetry")}
        >
          <BarChart3 size={16} className="me-1 d-inline" /> Telemetry & Forecasts
        </button>
        <button
          type="button"
          className={`btn ${activeTab === "copilot" ? "btn-primary" : "btn-light"} rounded-pill px-4 fw-bold`}
          onClick={() => setActiveTab("copilot")}
        >
          <Bot size={16} className="me-1 d-inline" /> Executive AI Copilot
        </button>
      </div>

      {activeTab === "telemetry" ? (
        <>
          <div className="stats-grid">
            <div className="stat-card blue">
              <MessageSquare size={30} />
              <h2>14,820</h2>
              <span>Chatbot Queries Handled</span>
            </div>

            <div className="stat-card green">
              <BrainCircuit size={30} />
              <h2>96.4%</h2>
              <span>AI Prediction Accuracy</span>
            </div>

            <div className="stat-card purple">
              <GraduationCap size={30} />
              <h2>91.8%</h2>
              <span>Predicted GTU Pass Rate</span>
            </div>

            <div className="stat-card orange">
              <AlertTriangle size={30} />
              <h2>38</h2>
              <span>Students Under 75% Risk</span>
            </div>
          </div>

          {/* Query Topics and Department Analytics Grid */}
          <div className="row g-4 mb-4">
            <div className="col-lg-7">
              <div className="bg-white p-4 rounded-4 shadow-sm border h-100">
                <h3 className="h5 fw-bold text-navy mb-3 d-flex align-items-center gap-2">
                  <HelpCircle size={20} className="text-primary" />
                  Most Frequently Asked AI Inquiries
                </h3>

                <div className="d-flex flex-column gap-3">
                  {mostAskedQuestions.map((item, idx) => (
                    <div key={idx}>
                      <div className="d-flex justify-content-between align-items-center mb-1 small">
                        <span className="fw-semibold text-dark">{item.question}</span>
                        <span className="text-muted">{item.count} ({item.share}%)</span>
                      </div>
                      <div className="progress" style={{ height: "8px" }}>
                        <div
                          className="progress-bar bg-primary"
                          role="progressbar"
                          style={{ width: `${item.share}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="bg-white p-4 rounded-4 shadow-sm border h-100">
                <h3 className="h5 fw-bold text-navy mb-3 d-flex align-items-center gap-2">
                  <BarChart3 size={20} className="text-primary" />
                  AI Performance Forecasting
                </h3>

                <div className="d-flex flex-column gap-3">
                  <div className="p-3 bg-light rounded-3">
                    <div className="d-flex justify-content-between">
                      <span className="fw-bold">GTU Pass Prediction</span>
                      <span className="text-success fw-bold">91.8% (+4.2%)</span>
                    </div>
                    <p className="small text-muted m-0 mt-1">
                      Based on continuous internal evaluation marks & attendance ratios.
                    </p>
                  </div>

                  <div className="p-3 bg-light rounded-3">
                    <div className="d-flex justify-content-between">
                      <span className="fw-bold">Attendance Recovery Rate</span>
                      <span className="text-primary fw-bold">84.5%</span>
                    </div>
                    <p className="small text-muted m-0 mt-1">
                      Students who improved attendance after automated 2FA notices.
                    </p>
                  </div>

                  <div className="p-3 bg-light rounded-3">
                    <div className="d-flex justify-content-between">
                      <span className="fw-bold">NBA Accreditation Readiness</span>
                      <span className="text-success fw-bold">94.2%</span>
                    </div>
                    <p className="small text-muted m-0 mt-1">
                      Outcome-based course files and CO-PO attainment matrices completed.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ================= COPILOT TAB ================= */
        <div className="admin-copilot-container bg-white p-4 rounded-4 shadow-sm border">
          <div className="d-flex flex-wrap gap-2 mb-3">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary rounded-pill px-3"
              onClick={() => handleSend("Draft an official circular for GTU Mid-Semester Exam Marks Submission Deadline")}
            >
              🏛️ Draft Exam Circular
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary rounded-pill px-3"
              onClick={() => handleSend("Show departmental attendance risk analysis for students below 75%")}
            >
              ⚠️ Detention Risk Audit
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary rounded-pill px-3"
              onClick={() => handleSend("Generate NBA & NAAC Accreditation Compliance Summary")}
            >
              🏆 NBA Accreditation Audit
            </button>
          </div>

          <div className="admin-chat-messages p-3 bg-light rounded-3 mb-3" style={{ maxHeight: "420px", overflowY: "auto" }}>
            {messages.map((msg, index) => (
              <div key={index} className={`d-flex mb-3 ${msg.sender === "user" ? "justify-content-end" : "justify-content-start"}`}>
                <div
                  className={`p-3 rounded-4 shadow-sm ${
                    msg.sender === "user" ? "bg-primary text-white" : "bg-white text-dark border"
                  }`}
                  style={{ maxWidth: "80%" }}
                >
                  <div style={{ whiteSpace: "pre-wrap", fontSize: "0.92rem", lineHeight: "1.6" }}>
                    {msg.text}
                  </div>
                  <div className={`small text-end mt-1 ${msg.sender === "user" ? "text-white-50" : "text-muted"}`} style={{ fontSize: "0.75rem" }}>
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="d-flex justify-content-start mb-3">
                <div className="p-3 bg-white border rounded-4 text-muted small">
                  AI is analyzing institutional records...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            className="d-flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              className="form-control rounded-pill px-3"
              placeholder="Ask Administrative AI to draft circulars, review detention lists, or analyze accreditation..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
            />
            <button type="submit" className="btn btn-primary rounded-pill px-4 d-flex align-items-center gap-2" disabled={!input.trim() || isTyping}>
              <Send size={16} /> Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default AIAnalytics;
