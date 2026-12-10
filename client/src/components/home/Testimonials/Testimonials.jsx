import "./Testimonials.css";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Rahul Patel",
    role: "Software Engineer, TCS",
    review:
      "CKPCET provided me with excellent technical knowledge and placement opportunities.",
  },
  {
    name: "Priya Shah",
    role: "System Engineer, Infosys",
    review:
      "The faculty and campus environment helped me grow both academically and personally.",
  },
  {
    name: "Meet Desai",
    role: "Final Year IT Student",
    review:
      "The AI-powered portal makes accessing academic resources much easier.",
  },
];

function Testimonials() {
  return (
    <section className="testimonials">
      <div className="container">

        <h2 className="section-title">
          What Our Students Say
        </h2>

        <p className="section-subtitle">
          Experiences shared by our students and alumni.
        </p>

        <div className="testimonial-grid">

          {testimonials.map((item, index) => (
            <div className="testimonial-card" key={index}>

              <div className="stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={18} fill="#F4B400" color="#F4B400" />
                ))}
              </div>

              <p className="review">
                "{item.review}"
              </p>

              <h3>{item.name}</h3>

              <span>{item.role}</span>

            </div>
          ))}

        </div>

      </div>
    </section>
  );
}

export default Testimonials;