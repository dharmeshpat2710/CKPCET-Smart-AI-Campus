import "./Footer.css";
import { Link } from "react-router-dom";

import {
  ArrowUp,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaYoutube,
} from "react-icons/fa";

function Footer() {

  const scrollTop = () => {

    window.scrollTo({

      top:0,

      behavior:"smooth",

    });

  };

  return (

<section className="footer">

<div className="container">

<div className="footer-grid">

<div>

<h2>CKPCET</h2>

<p>

Affiliated to Gujarat Technological University (GTU) · Approved by AICTE

</p>

<p>

Empowering Future Engineers Through Innovation and Academic Excellence.

</p>

</div>

<div className="footer-links">
    <h3>Quick Links</h3>
    <Link to="/">Home</Link>
    <Link to="/about">About</Link>
    <Link to="/departments">Departments</Link>
    <Link to="/admissions">Admissions</Link>
    <Link to="/placements">Placements</Link>
    <Link to="/contact">Contact & FAQ</Link>
</div>

<div className="footer-contact">

    <h3>Contact</h3>

    <p>
        <MapPin size={18}/>
        Surat, Gujarat
    </p>

    <a href="tel:+917862824298">
        <Phone size={18}/>
        +91 78628 24298
    </a>

    <a href="mailto:contact@ckpcet.ac.in">
        <Mail size={18}/>
        contact@ckpcet.ac.in
    </a>

</div>

<div className="footer-social">
  <h3>Follow Us</h3>

  <div className="footer-social-icons">
    <a href="https://www.facebook.com/ckpcollege/" target="_blank" rel="noopener noreferrer">
      <FaFacebook />
    </a>

    <a href="https://www.instagram.com/ckpcollege/?hl=en" target="_blank" rel="noopener noreferrer">
      <FaInstagram />
    </a>

    <a href="https://www.linkedin.com/school/ckpcollege/?originalSubdomain=in" target="_blank" rel="noopener noreferrer">
      <FaLinkedin />
    </a>

    <a href="https://www.youtube.com/ckpcollege" target="_blank" rel="noopener noreferrer">
      <FaYoutube />
    </a>
  </div>
</div>

</div>

<hr/>

<div className="footer-bottom">

<p>

© 2026 C. K. Pithawala College of Engineering & Technology

</p>

<p>

Developed by <strong>CKPCET</strong>

</p>

</div>

<button
className="scroll-top"
onClick={scrollTop}
>

<ArrowUp/>

</button>

</div>

</section>

  );

}

export default Footer;