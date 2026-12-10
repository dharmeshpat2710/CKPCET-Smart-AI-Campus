import "./Gallery.css";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import gallery1 from "../../../assets/images/gallery/campus1.webp";
import gallery2 from "../../../assets/images/gallery/classroom.jpg";
import gallery3 from "../../../assets/images/gallery/Lab.jpg";
import gallery4 from "../../../assets/images/gallery/cricket.jpg";
import gallery5 from "../../../assets/images/gallery/seminar.jpg";

const galleryImages = [
  gallery1,
  gallery2,
  gallery3,
  gallery4,
  gallery5,
];

function Gallery() {
  return (
    <section className="gallery-section">
      <div className="container">

        <h2 className="section-title">
          Campus Gallery
        </h2>

        <p className="section-subtitle">
          Experience Life at CKPCET
        </p>

        <div className="gallery-grid">

          {galleryImages.map((image, index) => (
            <div
              className={`gallery-item ${
                index === 0 ? "gallery-large" : ""
              }`}
              key={index}
            >
              <img src={image} alt={`Campus ${index + 1}`} />
            </div>
          ))}

        </div>

      <div className="gallery-btn-wrapper">
    <Link to="/gallery" className="gallery-btn">
        View Full Gallery
        <ArrowRight size={20}/>
    </Link>
</div>

      </div>
    </section>
  );
}

export default Gallery;