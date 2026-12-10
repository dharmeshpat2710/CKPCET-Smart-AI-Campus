import { Building2, GraduationCap, UsersRound, CalendarDays } from "lucide-react";

function Statistics() {
  const stats = [
    { icon: <CalendarDays size={25} />, value: "1998", label: "Established" },
    { icon: <GraduationCap size={25} />, value: "1500+", label: "Students" },
    { icon: <UsersRound size={25} />, value: "60+", label: "Core Faculty" },
    { icon: <Building2 size={25} />, value: "7", label: "Departments" },
  ];

  return (
    <section className="about-statistics">
      <div className="container">
        <div className="row g-4">
          {stats.map((stat) => (
            <div className="col-6 col-lg-3" key={stat.label}>
              <article className="about-stat-card">
                <div className="about-stat-icon">{stat.icon}</div>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Statistics;