import { useState } from "react";
import "./Timetable.css";
import { CalendarDays, Clock, MapPin, User, Download, Sparkles } from "lucide-react";
import { downloadTimetableSheet } from "../../utils/downloadHelper";
import timetableData from "../../data/timetableData";

function Timetable() {
  const [selectedDay, setSelectedDay] = useState("All");

  const daysList = ["All", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const displayedDays =
    selectedDay === "All"
      ? timetableData.timetable
      : timetableData.timetable.filter((d) => d.day.toLowerCase() === selectedDay.toLowerCase());

  return (
    <div className="timetable-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <h1>Class Timetable</h1>
          <p>
            {timetableData.semester} · {timetableData.department} (Academic Year 2026-27)
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary rounded-pill px-4"
          onClick={() => downloadTimetableSheet(selectedDay)}
        >
          <Download size={16} className="me-2 d-inline" /> Export Timetable PDF
        </button>
      </div>

      {/* Day Filter Pills */}
      <div className="d-flex gap-2 flex-wrap mb-4 bg-white p-3 rounded-4 shadow-sm border">
        {daysList.map((day) => (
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

      <div className="timetable-card">
        <div className="card-title">
          <CalendarDays size={28} />
          <h2>Weekly Schedule Grid</h2>
        </div>

        {displayedDays.map((day) => (
          <div className="day-section" key={day.day}>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h3 className="m-0 text-primary fw-bold">{day.day}</h3>
              <span className="badge bg-light text-dark border">{day.classes.length} Lectures / Labs</span>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Time Slot</th>
                    <th>Subject & Type</th>
                    <th>Faculty In-Charge</th>
                    <th>Lecture Hall / Lab</th>
                  </tr>
                </thead>

                <tbody>
                  {day.classes.map((item, index) => (
                    <tr key={index}>
                      <td className="fw-semibold text-navy">
                        <Clock size={16} className="me-1 d-inline text-muted" /> {item.time}
                      </td>

                      <td>
                        <strong>{item.subject}</strong>
                      </td>

                      <td>
                        <User size={16} className="me-1 d-inline text-muted" /> {item.faculty}
                      </td>

                      <td>
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                          <MapPin size={13} className="me-1 d-inline" /> {item.room}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Timetable;