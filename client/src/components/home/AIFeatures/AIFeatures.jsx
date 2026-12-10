import React from "react";
import "./AIFeatures.css";
import { Link } from "react-router-dom";
import {
  Bot,
  FileText,
  TrendingUp,
  CalendarCheck,
  FileCheck2,
  MessagesSquare,
  Sparkles,
  ArrowRight,
  BrainCircuit,
  Compass,
} from "lucide-react";

const aiFeatures = [
  {
    id: "chatbot",
    title: "AI Academic Chatbot",
    description:
      "Instant answers on GTU syllabus, ADBMS queries, coding help, and campus guidelines available 24/7.",
    icon: <Bot size={36} />,
    badge: "Core AI",
    color: "blue",
  },
  {
    id: "notice-summary",
    title: "AI Notice Summarizer",
    description:
      "Automatically extracts key dates, deadlines, and action items from lengthy circulars and exam notices.",
    icon: <FileText size={36} />,
    badge: "Smart Summaries",
    color: "indigo",
  },
  {
    id: "attendance-prediction",
    title: "AI Attendance Prediction",
    description:
      "Predicts lecture requirements and alerts students early to safely maintain the GTU 75% minimum threshold.",
    icon: <TrendingUp size={36} />,
    badge: "Predictive",
    color: "green",
  },
  {
    id: "study-planner",
    title: "AI Study Planner",
    description:
      "Generates adaptive study schedules for mid-semester and GTU final exams based on credit difficulty.",
    icon: <CalendarCheck size={36} />,
    badge: "Adaptive",
    color: "amber",
  },
  {
    id: "resume-review",
    title: "AI Resume Review",
    description:
      "Provides ATS scoring, technical keyword recommendations, and formatting feedback for engineering roles.",
    icon: <FileCheck2 size={36} />,
    badge: "Career AI",
    color: "purple",
  },
  {
    id: "interview-practice",
    title: "AI Interview Practice",
    description:
      "Interactive mock interview simulation for software, core engineering, and HR rounds with feedback.",
    icon: <MessagesSquare size={36} />,
    badge: "Interactive",
    color: "teal",
  },
  {
    id: "placement-guidance",
    title: "AI Placement Guidance",
    description:
      "Company-specific question banks, placement preparation tracks, and eligibility matching for top recruiters.",
    icon: <Compass size={36} />,
    badge: "Recruitment",
    color: "rose",
  },
];

function AIFeatures() {
  return (
    <section id="ai-features" className="ai-features-section">
      <div className="container">
        <div className="ai-section-header">
          <div className="ai-pill">
            <Sparkles size={16} />
            <span>Next-Gen Campus Intelligence</span>
          </div>
          <h2 className="section-title">Smart AI Campus Features</h2>
          <p className="section-subtitle">
            Harnessing cutting-edge Artificial Intelligence to empower students, faculty, and administration with automated workflows and real-time academic intelligence.
          </p>
        </div>

        <div className="ai-features-grid">
          {aiFeatures.map((feature) => (
            <div className={`ai-feature-card card-${feature.color}`} key={feature.id}>
              <div className="ai-card-top">
                <div className="ai-feature-icon">{feature.icon}</div>
                <span className="ai-card-badge">{feature.badge}</span>
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}

          <div className="ai-cta-card">
            <div className="ai-cta-content">
              <div className="ai-card-top">
                <div className="ai-feature-icon cta-feature-icon">
                  <BrainCircuit size={32} />
                </div>
                <span className="ai-card-badge cta-badge">Live Campus AI</span>
              </div>
              <h3>Experience CKPCET Smart AI</h3>
              <p>Sign in to your student or faculty account to interact with the live AI Assistant and tools.</p>
              <Link to="/login" className="ai-explore-btn">
                Launch Portal AI <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AIFeatures;
