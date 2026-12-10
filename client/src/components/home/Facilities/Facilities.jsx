import "./Facilities.css";
import {
  Library,
  Monitor,
  Building,
  Home,
  Utensils,
  Trophy,
  Activity,
  ShoppingBag,
} from "lucide-react";

const facilities = [
  {
    title: "Central Library",
    description: "Extensive collection of 25,000+ books, IEEE journals, and digital research databases.",
    icon: <Library size={42} />,
  },
  {
    title: "Computer Labs",
    description: "High-performance computing laboratories with high-speed internet and development toolchains.",
    icon: <Monitor size={42} />,
  },
  {
    title: "Boys Hostel",
    description: "Secure, hygienic on-campus residential facility with Wi-Fi, study hall, and 24/7 security.",
    icon: <Building size={42} />,
  },
  {
    title: "Girls Hostel",
    description: "Dedicated campus residence with biometric security, comfortable rooms, and recreation areas.",
    icon: <Home size={42} />,
  },
  {
    title: "Canteen & Cafeteria",
    description: "Hygienic multi-cuisine cafeteria providing fresh, nutritious meals and snacks for students.",
    icon: <Utensils size={42} />,
  },
  {
    title: "Indoor Sports Complex",
    description: "Badminton courts, table tennis, chess, carrom, and modern gymnasium facilities.",
    icon: <Trophy size={42} />,
  },
  {
    title: "Cricket Grounds",
    description: "Full-sized green cricket pitch and open athletic sports ground for inter-college tournaments.",
    icon: <Activity size={42} />,
  },
  {
    title: "Stationery Store",
    description: "On-campus student store for engineering drawing equipment, stationery, books, and printing.",
    icon: <ShoppingBag size={42} />,
  },
];

function Facilities() {
  return (
    <section className="facilities">
      <div className="container">

        <h2 className="section-title">
          Campus Facilities
        </h2>

        <p className="section-subtitle">
          Everything Students Need In One Campus
        </p>

        <div className="facility-grid">

          {facilities.map((item, index) => (
            <div className="facility-card" key={index}>

              <div className="facility-icon">
                {item.icon}
              </div>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

            </div>
          ))}

        </div>

      </div>
    </section>
  );
}

export default Facilities;