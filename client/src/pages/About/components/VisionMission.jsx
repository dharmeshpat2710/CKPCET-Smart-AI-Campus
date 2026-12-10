import { Lightbulb, Target } from "lucide-react";

function VisionMission() {
  const missionPoints = [
    "Provide a state-of-the-art teaching and learning process.",
    "Create a conducive environment and infrastructure for academics and research.",
    "Strengthen interaction with industries, institutes, and government organisations.",
    "Develop employability, entrepreneurship, and co-curricular skills.",
    "Enhance the teaching skills and technical knowledge of faculty members.",
  ];

  return (
    <section className="vision-mission-section">
      <div className="container">
        <div className="about-section-intro">
          <p className="about-eyebrow">OUR DIRECTION</p>
          <h2 className="about-heading">Vision & Mission</h2>
          <p>
            The academic foundation that guides CKPCET toward excellence in
            engineering education.
          </p>
        </div>

        <div className="row g-4">
          <div className="col-lg-5">
            <article className="vision-card">
              <div className="vision-icon">
                <Lightbulb size={34} />
              </div>

              <p className="card-kicker">OUR VISION</p>

              <h3>Preparing engineers for local and global challenges.</h3>

              <p>
                To prepare engineering graduates with sound fundamental
                knowledge and professional competence to meet the requirements
                of the engineering profession locally as well as globally.
              </p>
            </article>
          </div>

          <div className="col-lg-7">
            <article className="mission-card">
              <div className="mission-header">
                <div className="mission-icon">
                  <Target size={32} />
                </div>

                <div>
                  <p className="card-kicker">OUR MISSION</p>
                  <h3>Creating a complete environment for professional growth.</h3>
                </div>
              </div>

              <ul className="mission-list">
                {missionPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

export default VisionMission;