import "./FacultyTimetable.css";
import {
  CalendarDays,
  Clock3,
  MapPin,
  BookOpen,
  PlusCircle,
  Download,
  CheckCircle2,
  X,
  Users,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { downloadBlob } from "../../utils/downloadHelper";

const initialTimetable = [
  {
    id: 1,
    day: "Monday",
    code: "3150710",
    subject: "Advanced DBMS",
    type: "Theory Lecture",
    batch: "Div A (All)",
    time: "09:00 AM - 10:00 AM",
    room: "LH-302 (Academic Block A)",
  },
  {
    id: 2,
    day: "Monday",
    code: "3150710",
    subject: "ADBMS Practical Lab",
    type: "Practical Laboratory",
    batch: "Batch A1 (34 Students)",
    time: "10:15 AM - 12:15 PM",
    room: "Lab 402 (Database Sandbox)",
  },
  {
    id: 3,
    day: "Tuesday",
    code: "3150711",
    subject: "Web Application Development",
    type: "Theory Lecture",
    batch: "Div A (All)",
    time: "11:00 AM - 12:00 PM",
    room: "LH-304",
  },
  {
    id: 4,
    day: "Wednesday",
    code: "3150710",
    subject: "Advanced DBMS",
    type: "Theory Lecture",
    batch: "Div A (All)",
    time: "09:00 AM - 10:00 AM",
    room: "LH-302",
  },
  {
    id: 5,
    day: "Thursday",
    code: "3170701",
    subject: "Information & Network Security",
    type: "Theory Lecture",
    batch: "Sem 7 IT",
    time: "02:00 PM - 03:00 PM",
    room: "LH-301",
  },
  {
    id: 6,
    day: "Friday",
    code: "3150711",
    subject: "WAD Practical Lab",
    type: "Practical Laboratory",
    batch: "Batch A2 (34 Students)",
    time: "10:15 AM - 12:15 PM",
    room: "Lab 404 (Full Stack Lab)",
  },
  {
    id: 7,
    day: "Friday",
    code: "3150799",
    subject: "Final Year Capstone Project Guidance",
    type: "Project Mentorship",
    batch: "Group 12 & 14",
    time: "03:00 PM - 04:00 PM",
    room: "Seminar Hall & Room 302",
  },
];

function FacultyTimetable() {
  const [timetableList, setTimetableList] = useState(initialTimetable);
  const [selectedDay, setSelectedDay] = useState("All Days");
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [newDay, setNewDay] = useState("Monday");
  const [newSubject, setNewSubject] = useState("Advanced DBMS");
  const [newCode, setNewCode] = useState("3150710");
  const [newType, setNewType] = useState("Theory Lecture");
  const [newBatch, setNewBatch] = useState("Div A");
  const [newTime, setNewTime] = useState("09:00 AM - 10:00 AM");
  const [newRoom, setNewRoom] = useState("LH-302");

  const days = ["All Days", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const filteredTimetable =
    selectedDay === "All Days"
      ? timetableList
      : timetableList.filter((item) => item.day === selectedDay);

  const handleAddSlot = (e) => {
    e.preventDefault();
    const newSlot = {
      id: Date.now(),
      day: newDay,
      code: newCode,
      subject: newSubject,
      type: newType,
      batch: newBatch,
      time: newTime,
      room: newRoom,
    };

    setTimetableList([...timetableList, newSlot]);
    setShowAddModal(false);
    alert("New lecture slot added to your faculty teaching schedule!");
  };

  const handleExportTimetable = () => {
    const html = `<!DOCTYPE html><html><head><title>Faculty Teaching Timetable - Prof. Suhani Chauhan</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-top:15px;}th,td{border:1px solid #ccc;padding:8px;text-align:left;}th{background:#0f3460;color:#fff;}h2,h3{color:#0f3460;margin:4px 0;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><h3>Weekly Faculty Teaching Schedule</h3><p><strong>Faculty:</strong> Prof. Suhani Chauhan (Assistant Professor, Information Technology)</p><p><strong>GTU Institute Code:</strong> 009 | <strong>Academic Term:</strong> 2026-27</p><table><thead><tr><th>Day</th><th>Time Slot</th><th>Subject Code & Name</th><th>Session Type</th><th>Target Batch</th><th>Room / Lab</th></tr></thead><tbody>${timetableList.map(t => `<tr><td><strong>${t.day}</strong></td><td>${t.time}</td><td>${t.code} - ${t.subject}</td><td>${t.type}</td><td>${t.batch}</td><td>${t.room}</td></tr>`).join('')}</tbody></table></body></html>`;
    downloadBlob("CKPCET_Faculty_Timetable_Prof_Suhani_Chauhan.html", html);
  };

  return (
    <div className="faculty-timetable">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Faculty Teaching Schedule & Timetable</h1>
          <span>Weekly theory lectures, laboratory allocations, and research mentorship slots.</span>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-success rounded-pill px-3 fw-bold"
            onClick={handleExportTimetable}
          >
            <Download size={16} className="me-1 d-inline" /> Export Timetable PDF
          </button>

          <button
            type="button"
            className="btn btn-primary rounded-pill px-4 fw-bold"
            onClick={() => setShowAddModal(true)}
          >
            <PlusCircle size={16} className="me-1 d-inline" /> Add Lecture Slot
          </button>
        </div>
      </div>

      {/* DAY SELECTOR PILLS */}
      <div className="d-flex gap-2 flex-wrap mb-4 bg-white p-3 rounded-4 border shadow-sm">
        {days.map((day) => (
          <button
            key={day}
            type="button"
            className={`btn btn-sm px-3 rounded-pill fw-semibold ${
              selectedDay === day ? "btn-primary" : "btn-outline-secondary"
            }`}
            onClick={() => setSelectedDay(day)}
          >
            {day}
          </button>
        ))}
      </div>

      {/* TIMETABLE GRID */}
      <div className="timetable-grid">
        {filteredTimetable.map((lecture) => (
          <div className="lecture-card" key={lecture.id}>
            <div className="lecture-top">
              <CalendarDays size={24} />
              <div>
                <h2>{lecture.day}</h2>
                <span className="badge bg-light text-dark border small mt-1">{lecture.type}</span>
              </div>
            </div>

            <span className="small text-muted font-monospace d-block mb-1">GTU {lecture.code}</span>
            <h3>{lecture.subject}</h3>

            <div className="lecture-info">
              <div>
                <Clock3 size={18} />
                <span>{lecture.time}</span>
              </div>

              <div>
                <MapPin size={18} />
                <span>{lecture.room}</span>
              </div>

              <div>
                <Users size={18} />
                <span>Batch: <strong>{lecture.batch}</strong></span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ADD LECTURE MODAL */}
      {showAddModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 540 }}>
            <div className="profile-modal-header">
              <h2>Add Timetable Session Slot</h2>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSlot} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Day of Week</label>
                  <select
                    className="form-select"
                    value={newDay}
                    onChange={(e) => setNewDay(e.target.value)}
                  >
                    <option>Monday</option>
                    <option>Tuesday</option>
                    <option>Wednesday</option>
                    <option>Thursday</option>
                    <option>Friday</option>
                    <option>Saturday</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Session Type</label>
                  <select
                    className="form-select"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                  >
                    <option>Theory Lecture</option>
                    <option>Practical Laboratory</option>
                    <option>Project Mentorship</option>
                    <option>Tutorial Session</option>
                  </select>
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Subject Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">GTU Course Code</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Time Slot</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold small">Room / Lab</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newRoom}
                    onChange={(e) => setNewRoom(e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold small">Target Batch</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newBatch}
                    onChange={(e) => setNewBatch(e.target.value)}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  Save Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyTimetable;
