import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Gallery.css";
import { X, ZoomIn, Eye, Sparkles, ArrowLeft, Home, ChevronRight } from "lucide-react";

import campus from "../../assets/images/gallery/campus1.webp";
import seminar from "../../assets/images/gallery/seminar.jpg";
import lab from "../../assets/images/gallery/lab.jpg";
import library from "../../assets/images/gallery/library.jpg";
import cricket from "../../assets/images/gallery/cricket.jpg";
import badminton from "../../assets/images/gallery/badminton.jpg";
import classroom from "../../assets/images/gallery/classroom.jpg";

const galleryImages = [
  {
    image: campus,
    title: "Campus Aerial & Main Academic Block",
    subtitle: "12 Acres Lush Green Campus, Dumas Road Surat",
    category: "Campus & Infrastructure",
    large: true,
  },
  {
    image: classroom,
    title: "Smart Multimedia Classrooms",
    subtitle: "Interactive Projectors & Ergonomic Seating",
    category: "Laboratories & Classrooms",
  },
  {
    image: lab,
    title: "Advanced Computer Laboratories",
    subtitle: "High Performance GPU Systems & Cloud Sandbox",
    category: "Laboratories & Classrooms",
  },
  {
    image: library,
    title: "Central Digital Library & Reading Room",
    subtitle: "25,000+ Volumes, IEEE Xplore & GTU E-Resource Hub",
    category: "Campus & Infrastructure",
  },
  {
    image: cricket,
    title: "Cricket & Athletics Ground",
    subtitle: "Full-Size Cricket Field & Floodlit Tournament Area",
    category: "Sports & Recreation",
  },
  {
    image: seminar,
    title: "Air-Conditioned Central Auditorium",
    subtitle: "Venue for AI Conferences, Hackathons & Cultural Fests",
    category: "Events & Seminars",
  },
  {
    image: badminton,
    title: "Indoor Badminton & Sports Arena",
    subtitle: "Wooden Flooring Courts & Table Tennis Zone",
    category: "Sports & Recreation",
  },
];

function Gallery() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [lightboxImg, setLightboxImg] = useState(null);

  const categories = [
    "All",
    "Campus & Infrastructure",
    "Laboratories & Classrooms",
    "Sports & Recreation",
    "Events & Seminars",
  ];

  const filteredImages =
    selectedCategory === "All"
      ? galleryImages
      : galleryImages.filter((img) => img.category === selectedCategory);

  return (
    <main className="gallery-page">
      <div className="container">
        {/* TOP NAVIGATION / BACK BUTTON BAR */}
        <div className="gallery-nav-bar mb-4 d-flex justify-content-between align-items-center flex-wrap gap-3">
          <button
            type="button"
            className="gallery-back-btn"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={18} /> Back
          </button>

          <nav className="gallery-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">
              <Home size={14} className="me-1 d-inline" /> Home
            </Link>
            <ChevronRight size={14} />
            <span>Campus Gallery</span>
          </nav>
        </div>

        <div className="text-center mb-4">
          <p className="gallery-kicker">CKPCET CAMPUS TOUR</p>
          <h1 className="gallery-title">Campus Life & Infrastructure Gallery</h1>
          <p className="gallery-subtitle">
            Explore the state-of-the-art engineering laboratories, smart lecture halls, sports complexes, and vibrant campus life at CKPCET Surat.
          </p>
        </div>

        {/* CATEGORY FILTER TABS */}
        <div className="d-flex justify-content-center flex-wrap gap-2 mb-5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`btn btn-sm px-4 py-2 rounded-pill fw-semibold ${
                selectedCategory === cat ? "btn-primary" : "btn-outline-secondary"
              }`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* GALLERY GRID */}
        <div className="full-gallery-grid">
          {filteredImages.map((item, index) => (
            <div
              key={index}
              className={`full-gallery-item ${item.large ? "gallery-large" : ""}`}
              onClick={() => setLightboxImg(item)}
              style={{ cursor: "pointer" }}
            >
              <img src={item.image} alt={item.title} />

              <div className="gallery-overlay">
                <h3>{item.title}</h3>
                <p>{item.subtitle}</p>
                <span className="badge bg-primary-subtle text-primary mt-2">
                  <Eye size={12} className="me-1 d-inline" /> Click to enlarge
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* LIGHTBOX MODAL */}
        {lightboxImg && (
          <div
            className="profile-modal-overlay"
            style={{ zIndex: 1070, background: "rgba(0,0,0,0.85)" }}
            onClick={() => setLightboxImg(null)}
          >
            <div
              className="p-3 bg-white rounded-4 shadow-lg text-center"
              style={{ maxWidth: 800, width: "90%" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <h5 className="m-0 text-navy fw-bold">{lightboxImg.title}</h5>
                <button
                  className="btn btn-close"
                  onClick={() => setLightboxImg(null)}
                />
              </div>

              <img
                src={lightboxImg.image}
                alt={lightboxImg.title}
                className="img-fluid rounded-3 mb-3"
                style={{ maxHeight: "65vh", objectFit: "cover", width: "100%" }}
              />

              <p className="text-secondary m-0">{lightboxImg.subtitle}</p>
              <small className="badge bg-light text-dark border mt-2">
                Category: {lightboxImg.category}
              </small>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default Gallery;
