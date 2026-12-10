import Hero from "../../components/home/Hero/Hero";
import Statistics from "../../components/home/Statistics/Statistics";
import AIFeatures from "../../components/home/AIFeatures/AIFeatures";
import News from "../../components/home/News/News";
import Departments from "../../components/home/Departments/Departments";
import Facilities from "../../components/home/Facilities/Facilities";
import Placement from "../../components/home/Placement/Placement";
import Gallery from "../../components/home/Gallery/Gallery";
import Testimonials from "../../components/home/Testimonials/Testimonials";

function Home() {
  return (
    <>
      <Hero />
      <Statistics />
      <AIFeatures />
      <News />
      <Departments />
      <Facilities />
      <Placement />
      <Gallery />
      <Testimonials />
    </>
  );
}

export default Home;