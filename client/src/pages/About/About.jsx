import "./About.css";

import Hero from "./components/Hero";
import CollegeInfo from "./components/CollegeInfo";
import VisionMission from "./components/VisionMission";
import PrincipalMessage from "./components/PrincipalMessage";
import WhyChoose from "./components/WhyChoose";
import Facilities from "./components/Facilities";
import Statistics from "./components/Statistics";
import CTA from "./components/CTA";

function About() {
  return (
    <main className="about-page">
      <Hero />
      <CollegeInfo />
      <VisionMission />
      <PrincipalMessage />
      <WhyChoose />
      <Facilities />
      <Statistics />
      <CTA />
    </main>
  );
}

export default About;