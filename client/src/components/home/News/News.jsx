import "./News.css";
import { Link } from "react-router-dom";
import { Newspaper, Bell } from "lucide-react";
const news = [
  {
    id:1,
    date:"18 Jul 2026",
    title:"AI Workshop on Generative AI",
  },
  {
    id:2,
    date:"15 Jul 2026",
    title:"Smart India Hackathon Registration Open",
  },
  {
    id:3,
    date:"10 Jul 2026",
    title:"Admission Open for First Year 2026",
  },
];

const notices = [
  {
    id: 1,
    date: "17 Jul 2026",
    title: "Semester 5 Fee Circular",
  },
  {
    id: 2,
    date: "14 Jul 2026",
    title: "GTU Mid-Sem Exam Timetable",
  },
  {
    id: 3,
    date: "12 Jul 2026",
    title: "Library Membership Renewal",
  },
];

function News() {
  return (
    <section className="news-section">
      <div className="container">

        <h2 className="section-title">
          Latest Updates
        </h2>

        <div className="news-grid">

          <div className="news-column">
            <h3 className="d-flex align-items-center gap-2">
              <Newspaper size={24} className="text-primary" />
              <span>Latest News</span>
            </h3>

            {news.map((item, index) => (
              <div className="news-card" key={index}>
                <span>{item.date}</span>
                <h4>{item.title}</h4>
                <Link to={`/news/${item.id}`}>
                Read More →
                </Link>
              </div>
            ))}

          </div>

          <div className="news-column">

            <h3 className="d-flex align-items-center gap-2">
              <Bell size={24} className="text-warning" />
              <span>Student Notice Board</span>
            </h3>

            {notices.map((item, index) => (
              <div className="news-card" key={index}>
                <span>{item.date}</span>
                <h4>{item.title}</h4>
                <Link to={`/notice/${item.id}`}>
                View Notice →
                </Link>
              </div>
            ))}

          </div>

        </div>

      </div>
    </section>
  );
}

export default News;