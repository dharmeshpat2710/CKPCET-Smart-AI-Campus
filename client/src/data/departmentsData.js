import {
  Code2,
  Cpu,
  Building2,
  Settings2,
  Zap,
  CircuitBoard,
  Bot,
  FlaskConical,
} from "lucide-react";

const departments = [

{
  slug: "information-technology",

  name: "Information Technology",

  shortName: "IT",

  icon: Code2,

  color: "blue",

  intake: 60,

  duration: "4 Years",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2001",

  description:
    "Build expertise in software development, databases, networking, web technologies, and modern IT solutions.",

  about:
    "The Department of Information Technology at C. K. Pithawala College of Engineering and Technology focuses on delivering quality technical education through strong academic foundations, practical learning, innovation, and industry-oriented education.",

  vision:
    "To attain comprehensive standards in delivering quality technical education and practicing professional ethics in Information Technology.",

  mission: [
    "Produce technically competent graduates.",
    "Encourage ethical and professional values.",
    "Promote industry-oriented practical learning."
  ],

  statistics: {
    faculty: 9,
    labAssistant: 1,
    intake: 60,
    duration: "4 Years",
    established: "2001"
  },

  highlights: [
    {
      icon: "💻",
      title: "Modern Computer Labs",
      description: "Latest software and hardware facilities."
    },
    {
      icon: "👨‍🏫",
      title: "Experienced Faculty",
      description: "Qualified professors with industry exposure."
    },
    {
      icon: "🏆",
      title: "Technical Events",
      description: "Hackathons, seminars and coding contests."
    },
    {
      icon: "📚",
      title: "Project Based Learning",
      description: "Mini and major projects every semester."
    },
    {
      icon: "💼",
      title: "Placement Support",
      description: "Training, internships and campus recruitment."
    },
    {
      icon: "🚀",
      title: "Career Development",
      description: "Soft skills and interview preparation."
    }
  ],

  laboratories: [
    "Programming Laboratory",
    "Database Management Laboratory",
    "Operating Systems Laboratory",
    "Computer Networks Laboratory",
    "Web Technology Laboratory",
    "Project Development Laboratory"
  ],

  careers: [
    "Software Engineer",
    "Full Stack Developer",
    "Frontend Developer",
    "Backend Developer",
    "Cloud Engineer",
    "Cyber Security Analyst",
    "Data Analyst",
    "DevOps Engineer",
    "AI / ML Engineer"
  ],

  placement: {
    placementRate: "95%",
    highestPackage: "₹12 LPA",
    averagePackage: "₹4.8 LPA",
    recruiters: "100+"
  },

  recruiters: [
    "TCS",
    "Infosys",
    "Wipro",
    "Accenture",
    "Capgemini",
    "Cognizant",
    "IBM",
    "Bosch",
    "Adani Group",
    "Artoon Solutions"
  ],



  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Information Technology Department",
    timing: "8:30 AM – 4:10 PM"
  }
  
},

{
  slug: "computer-engineering",

  name: "Computer Engineering",

  shortName: "CE",

  icon: Cpu,

  color: "purple",

  intake: 210,

  duration: "4 Years",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2001",

  description:
    "Develop strong computing fundamentals in programming, software engineering, networking, cybersecurity, artificial intelligence, and modern computing technologies.",

  about:
    "The Department of Computer Engineering at C. K. Pithawala College of Engineering and Technology provides quality engineering education through strong theoretical knowledge, laboratory-based learning, innovation, and industry-oriented projects. The department prepares students for careers in software development, artificial intelligence, cybersecurity, cloud computing, and emerging technologies.",

  vision:
    "To achieve excellence in Computer Engineering education through quality teaching, innovation, research, and professional ethics.",

  mission: [
    "Provide quality education in Computer Engineering.",
    "Develop analytical and problem-solving skills through practical learning.",
    "Promote innovation, research, entrepreneurship, and professional ethics."
  ],

  statistics: {
    faculty: 18,
    labAssistant: 2,
    intake: 210,
    duration: "4 Years",
    established: "2001"
  },

  highlights: [
    {
      icon: "💻",
      title: "Advanced Computing Labs",
      description: "Modern laboratories equipped with high-performance computing systems."
    },
    {
      icon: "🤖",
      title: "AI & Emerging Technologies",
      description: "Exposure to Artificial Intelligence, Machine Learning, and Data Science."
    },
    {
      icon: "🌐",
      title: "Industry Projects",
      description: "Hands-on software development through real-world projects."
    },
    {
      icon: "🏆",
      title: "Technical Events",
      description: "Coding contests, hackathons, workshops, and seminars."
    },
    {
      icon: "📚",
      title: "Research & Innovation",
      description: "Encouragement for research, innovation, and technical publications."
    },
    {
      icon: "💼",
      title: "Placement Training",
      description: "Aptitude training, mock interviews, and campus recruitment support."
    }
  ],

  laboratories: [
    "Programming Laboratory",
    "Data Structures Laboratory",
    "Database Management Laboratory",
    "Computer Networks Laboratory",
    "Operating Systems Laboratory",
    "Software Engineering Laboratory",
    "Artificial Intelligence Laboratory",
    "Project Development Laboratory"
  ],

  careers: [
    "Software Engineer",
    "Full Stack Developer",
    "Cloud Engineer",
    "Cyber Security Engineer",
    "AI Engineer",
    "Machine Learning Engineer",
    "Data Scientist",
    "DevOps Engineer",
    "System Architect"
  ],

  placement: {
    placementRate: "95%",
    highestPackage: "₹12 LPA",
    averagePackage: "₹4.8 LPA",
    recruiters: "100+"
  },

  recruiters: [
    "TCS",
    "Infosys",
    "Wipro",
    "Capgemini",
    "Accenture",
    "IBM",
    "Cognizant",
    "Bosch",
    "Adani Group",
    "Artoon Solutions"
  ],

  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Computer Engineering Department",
    timing: "8:30 AM – 4:10 PM"
  }
},
{
  slug: "artificial-intelligence-machine-learning",

  name: "Artificial Intelligence & Machine Learning",

  shortName: "AI & ML",

  icon: Bot,

  color: "green",

  intake: 30,

  duration: "4 Years",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2023",

  description:
    "Learn Artificial Intelligence, Machine Learning, Data Science, Deep Learning, Cloud Computing, and intelligent software development.",

  about:
    "The Department of Artificial Intelligence & Machine Learning focuses on developing intelligent computing systems through modern technologies such as Artificial Intelligence, Machine Learning, Deep Learning, Data Science, Computer Vision, Natural Language Processing, and Cloud Computing. The department prepares students to solve real-world problems using data-driven and intelligent solutions while encouraging innovation, research, and entrepreneurship.",

  vision:
    "To develop competent AI professionals capable of designing intelligent solutions with innovation, ethics, and social responsibility.",

  mission: [
    "Provide quality education in Artificial Intelligence and Machine Learning.",
    "Develop analytical thinking, innovation, and research abilities.",
    "Encourage students to solve real-world challenges using AI technologies.",
    "Promote ethical use of Artificial Intelligence for the benefit of society."
  ],

  statistics: {
    faculty: 6,
    labAssistant: 1,
    intake: 30,
    duration: "4 Years",
    established: "2023"
  },

  highlights: [
    {
      icon: "🤖",
      title: "Artificial Intelligence",
      description: "Learn intelligent systems using modern AI techniques."
    },
    {
      icon: "🧠",
      title: "Machine Learning",
      description: "Build predictive models using supervised and unsupervised learning."
    },
    {
      icon: "📊",
      title: "Data Science",
      description: "Analyze and visualize data to generate valuable insights."
    },
    {
      icon: "👁️",
      title: "Computer Vision",
      description: "Develop image processing and object recognition applications."
    },
    {
      icon: "💬",
      title: "Natural Language Processing",
      description: "Build chatbots, translators, and intelligent language applications."
    },
    {
      icon: "☁️",
      title: "Cloud AI",
      description: "Deploy intelligent applications on modern cloud platforms."
    }
  ],

  laboratories: [
    "Artificial Intelligence Laboratory",
    "Machine Learning Laboratory",
    "Data Science Laboratory",
    "Python Programming Laboratory",
    "Cloud Computing Laboratory",
    "Deep Learning Laboratory",
    "Computer Vision Laboratory",
    "Project Development Laboratory"
  ],

  careers: [
    "AI Engineer",
    "Machine Learning Engineer",
    "Data Scientist",
    "Data Analyst",
    "Computer Vision Engineer",
    "NLP Engineer",
    "Cloud AI Engineer",
    "Research Engineer",
    "AI Consultant"
  ],

  placement: {
    placementRate: "95%",
    highestPackage: "₹12 LPA",
    averagePackage: "₹5 LPA",
    recruiters: "100+"
  },

  recruiters: [
    "Google",
    "Microsoft",
    "Amazon",
    "TCS",
    "Infosys",
    "Accenture",
    "Capgemini",
    "IBM",
    "Wipro",
    "Cognizant"
  ],

  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Artificial Intelligence & Machine Learning Department",
    timing: "8:30 AM – 4:10 PM"
  }
},
{
  slug: "electronics-communication-engineering",

  name: "Electronics & Communication Engineering",

  shortName: "EC",

  icon: CircuitBoard,

  color: "teal",

  intake: 30,

  duration: "4 Years",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2001",

  description:
    "Develop expertise in electronics, communication systems, embedded technology, VLSI, IoT, and modern communication networks.",

  about:
    "The Department of Electronics & Communication Engineering at C. K. Pithawala College of Engineering and Technology provides students with a strong foundation in electronic systems, communication engineering, embedded systems, signal processing, Internet of Things, and VLSI technology. The department combines theoretical knowledge with practical laboratory experience to prepare students for rapidly evolving electronics industries.",

  vision:
    "To produce competent Electronics and Communication Engineers with technical excellence, innovation, and ethical values.",

  mission: [
    "Provide quality education in Electronics and Communication Engineering.",
    "Develop practical skills through laboratories, projects, and industrial exposure.",
    "Encourage innovation, research, entrepreneurship, and lifelong learning.",
    "Prepare students for successful careers with professional ethics."
  ],

  statistics: {
    faculty: 10,
    labAssistant: 2,
    intake: 30,
    duration: "4 Years",
    established: "2001"
  },

  areas: [
    "Embedded Systems",
    "VLSI",
    "Communication Networks"
  ],

  highlights: [
    {
      icon: "📡",
      title: "Communication Systems",
      description: "Study analog, digital and wireless communication technologies."
    },
    {
      icon: "🔌",
      title: "Embedded Systems",
      description: "Design intelligent embedded devices using modern microcontrollers."
    },
    {
      icon: "💻",
      title: "IoT Applications",
      description: "Develop Internet of Things based smart solutions."
    },
    {
      icon: "⚙️",
      title: "Modern Laboratories",
      description: "Hands-on practical learning using advanced electronics equipment."
    },
    {
      icon: "🏆",
      title: "Technical Workshops",
      description: "Seminars, industrial visits, and technical competitions."
    },
    {
      icon: "💼",
      title: "Placement Support",
      description: "Industry-oriented training with placement assistance."
    }
  ],

  laboratories: [
    "Digital Electronics Laboratory",
    "Analog Electronics Laboratory",
    "Communication Engineering Laboratory",
    "Microprocessor & Microcontroller Laboratory",
    "Embedded Systems Laboratory",
    "VLSI Design Laboratory",
    "IoT Laboratory",
    "Project Development Laboratory"
  ],

  careers: [
    "Electronics Engineer",
    "Embedded Engineer",
    "VLSI Design Engineer",
    "IoT Engineer",
    "Communication Engineer",
    "RF Engineer",
    "Hardware Design Engineer",
    "Telecommunication Engineer",
    "Research Engineer"
  ],

  placement: {
    placementRate: "90%",
    highestPackage: "₹10 LPA",
    averagePackage: "₹4.5 LPA",
    recruiters: "80+"
  },

  recruiters: [
    "L&T Technology Services",
    "Bosch",
    "Siemens",
    "Reliance Jio",
    "TCS",
    "Infosys",
    "Wipro",
    "Accenture",
    "Tata Electronics",
    "Intel"
  ],

  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Electronics & Communication Engineering Department",
    timing: "8:30 AM – 4:10 PM"
  }
},
{
  slug: "electrical-engineering",

  name: "Electrical Engineering",

  shortName: "EE",

  icon: Zap,

  color: "yellow",

  intake: 30,

  duration: "4 Years",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2001",

  description:
    "Gain expertise in electrical power systems, renewable energy, electrical machines, control systems, and industrial automation.",

  about:
    "The Department of Electrical Engineering at C. K. Pithawala College of Engineering and Technology provides quality education in electrical engineering through strong theoretical knowledge, modern laboratories, industrial training, and project-based learning. Students develop practical skills in power generation, transmission, automation, renewable energy, and smart electrical systems.",

  vision:
    "To develop competent Electrical Engineers capable of contributing to industry, society, and sustainable technological development.",

  mission: [
    "Provide quality education in Electrical Engineering.",
    "Develop practical and analytical skills through laboratory-based learning.",
    "Encourage innovation, research, entrepreneurship, and ethical engineering practices.",
    "Prepare graduates for successful careers in industry and higher education."
  ],

  statistics: {
    faculty: 11,
    labAssistant: 2,
    intake: 30,
    duration: "4 Years",
    established: "2001"
  },

  areas: [
    "Power Systems",
    "Electrical Machines",
    "Industrial Automation"
  ],

  highlights: [
    {
      icon: "⚡",
      title: "Power Systems",
      description: "Study power generation, transmission, and distribution systems."
    },
    {
      icon: "🔋",
      title: "Renewable Energy",
      description: "Learn solar, wind, and sustainable energy technologies."
    },
    {
      icon: "🏭",
      title: "Industrial Automation",
      description: "Work with PLC, SCADA, and industrial control systems."
    },
    {
      icon: "🔧",
      title: "Modern Laboratories",
      description: "Hands-on practical learning using advanced electrical equipment."
    },
    {
      icon: "🏆",
      title: "Technical Activities",
      description: "Industrial visits, workshops, seminars, and technical competitions."
    },
    {
      icon: "💼",
      title: "Placement Assistance",
      description: "Career guidance, internships, and campus recruitment support."
    }
  ],

  laboratories: [
    "Electrical Machines Laboratory",
    "Power Systems Laboratory",
    "Control Systems Laboratory",
    "Power Electronics Laboratory",
    "Electrical Measurements Laboratory",
    "Renewable Energy Laboratory",
    "Industrial Automation Laboratory",
    "Project Development Laboratory"
  ],

  careers: [
    "Electrical Engineer",
    "Power System Engineer",
    "Control Engineer",
    "Power Electronics Engineer",
    "Automation Engineer",
    "Renewable Energy Engineer",
    "Maintenance Engineer",
    "Electrical Design Engineer",
    "Government Engineer"
  ],

  placement: {
    placementRate: "90%",
    highestPackage: "₹10 LPA",
    averagePackage: "₹4.5 LPA",
    recruiters: "80+"
  },

  recruiters: [
    "Torrent Power",
    "Adani Power",
    "L&T",
    "Siemens",
    "ABB",
    "Schneider Electric",
    "Reliance Industries",
    "Tata Power",
    "Bosch",
    "TCS"
  ],

  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Electrical Engineering Department",
    timing: "8:30 AM – 4:10 PM"
  }
},
{
  slug: "mechanical-engineering",

  name: "Mechanical Engineering",

  shortName: "ME",

  icon: Settings2,

  color: "red",

  intake: 60,

  duration: "4 Years",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2001",

  description:
    "Learn engineering design, manufacturing, thermal engineering, robotics, automation, CAD/CAM, and industrial production technologies.",

  about:
    "The Department of Mechanical Engineering at C. K. Pithawala College of Engineering and Technology provides quality education in design, manufacturing, thermal engineering, robotics, industrial automation, and product development. The department combines classroom learning with laboratory experiments, industrial visits, internships, and project-based education to prepare students for modern engineering industries.",

  vision:
    "To produce technically competent Mechanical Engineers with innovation, leadership, professional ethics, and lifelong learning skills.",

  mission: [
    "Provide quality education in Mechanical Engineering.",
    "Develop practical engineering skills through laboratories and industrial exposure.",
    "Encourage innovation, research, entrepreneurship, and sustainable engineering.",
    "Prepare graduates for successful careers and higher education."
  ],

  statistics: {
    faculty: 12,
    labAssistant: 2,
    intake: 60,
    duration: "4 Years",
    established: "2001"
  },

  areas: [
    "Design Engineering",
    "Manufacturing",
    "Thermal Engineering"
  ],

  highlights: [
    {
      icon: "⚙️",
      title: "Modern Workshops",
      description: "Well-equipped machine shop and manufacturing laboratories."
    },
    {
      icon: "🏭",
      title: "Industrial Training",
      description: "Regular industrial visits and practical exposure."
    },
    {
      icon: "🤖",
      title: "Automation & Robotics",
      description: "Learn industrial automation and robotic systems."
    },
    {
      icon: "📐",
      title: "CAD / CAM",
      description: "Design products using modern engineering software."
    },
    {
      icon: "🏆",
      title: "Technical Competitions",
      description: "Participation in design contests, workshops, and technical events."
    },
    {
      icon: "💼",
      title: "Career Support",
      description: "Internships, placement preparation, and industry interaction."
    }
  ],

  laboratories: [
    "Machine Shop",
    "Thermal Engineering Laboratory",
    "Fluid Mechanics Laboratory",
    "CAD/CAM Laboratory",
    "Manufacturing Technology Laboratory",
    "Strength of Materials Laboratory",
    "Metrology Laboratory",
    "Project Development Laboratory"
  ],

  careers: [
    "Mechanical Design Engineer",
    "Production Engineer",
    "Quality Engineer",
    "Manufacturing Engineer",
    "Maintenance Engineer",
    "CAD Engineer",
    "Automation Engineer",
    "Project Engineer",
    "Government Engineer"
  ],

  placement: {
    placementRate: "90%",
    highestPackage: "₹10 LPA",
    averagePackage: "₹4.5 LPA",
    recruiters: "80+"
  },

  recruiters: [
    "Larsen & Toubro",
    "Tata Motors",
    "Mahindra",
    "Maruti Suzuki",
    "Bosch",
    "Reliance Industries",
    "Adani Group",
    "Thermax",
    "Siemens",
    "TCS"
  ],

  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Mechanical Engineering Department",
    timing: "8:30 AM – 4:10 PM"
  }
},
{
  slug: "civil-engineering",

  name: "Civil Engineering",

  shortName: "CE",

  icon: Building2,

  color: "orange",

  intake: 60,

  duration: "4 Years",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2001",

  description:
    "Learn planning, design, construction, surveying, transportation, environmental engineering, and modern infrastructure development.",

  about:
    "The Department of Civil Engineering at C. K. Pithawala College of Engineering and Technology focuses on developing skilled civil engineers capable of designing, constructing, and maintaining sustainable infrastructure. Students gain practical knowledge through laboratories, surveying camps, industrial visits, field work, and project-based learning.",

  vision:
    "To produce technically competent Civil Engineers with professional ethics, innovation, and commitment towards sustainable infrastructure development.",

  mission: [
    "Provide quality education in Civil Engineering.",
    "Develop practical knowledge through laboratories and field training.",
    "Promote innovation, environmental awareness, and research.",
    "Prepare students for successful engineering careers and higher education."
  ],

  statistics: {
    faculty: 11,
    labAssistant: 2,
    intake: 60,
    duration: "4 Years",
    established: "2001"
  },

  areas: [
    "Structural Engineering",
    "Transportation Engineering",
    "Environmental Engineering"
  ],

  highlights: [
    {
      icon: "🏗️",
      title: "Structural Design",
      description: "Learn analysis and design of modern civil structures."
    },
    {
      icon: "📐",
      title: "Surveying Practice",
      description: "Hands-on training using modern surveying instruments."
    },
    {
      icon: "🌉",
      title: "Infrastructure Development",
      description: "Study roads, bridges, dams, and smart city infrastructure."
    },
    {
      icon: "🧪",
      title: "Advanced Laboratories",
      description: "Well-equipped laboratories for practical learning."
    },
    {
      icon: "🏭",
      title: "Industrial Visits",
      description: "Regular visits to construction sites and industries."
    },
    {
      icon: "💼",
      title: "Placement Assistance",
      description: "Career guidance and industry interaction."
    }
  ],

  laboratories: [
    "Surveying Laboratory",
    "Concrete Technology Laboratory",
    "Geotechnical Engineering Laboratory",
    "Transportation Engineering Laboratory",
    "Environmental Engineering Laboratory",
    "Hydraulics Laboratory",
    "Structural Engineering Laboratory",
    "Project Development Laboratory"
  ],

  careers: [
    "Civil Engineer",
    "Structural Engineer",
    "Site Engineer",
    "Construction Manager",
    "Transportation Engineer",
    "Environmental Engineer",
    "Quantity Surveyor",
    "Project Engineer",
    "Government Engineer"
  ],

  placement: {
    placementRate: "90%",
    highestPackage: "₹9 LPA",
    averagePackage: "₹4.2 LPA",
    recruiters: "70+"
  },

  recruiters: [
    "Larsen & Toubro",
    "Shapoorji Pallonji",
    "Adani Group",
    "Reliance Industries",
    "Tata Projects",
    "Afcons",
    "IRB Infrastructure",
    "RITES",
    "Torrent Group",
    "Essar"
  ],

  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Civil Engineering Department",
    timing: "8:30 AM – 4:10 PM"
  }
},
{
  slug: "applied-science",

  name: "Applied Science",

  shortName: "AS",

  icon: FlaskConical,

  color: "indigo",

  intake: "First Year Students",

  duration: "1 Year (Foundation)",

  affiliation: "GTU",

  approval: "AICTE",

  established: "2001",

  description:
    "Provides a strong foundation in Mathematics, Physics, Chemistry, English, and Basic Engineering subjects for all first-year engineering students.",

  about:
    "The Department of Applied Science at C. K. Pithawala College of Engineering and Technology plays a vital role in building the academic foundation of engineering students. The department offers courses in Mathematics, Physics, Chemistry, Communication Skills, Environmental Science, and Basic Engineering, helping students develop analytical thinking, scientific knowledge, communication abilities, and problem-solving skills before entering their specialized engineering disciplines.",

  vision:
    "To build a strong scientific and technical foundation that prepares students for successful engineering careers and lifelong learning.",

  mission: [
    "Provide quality education in basic sciences and engineering fundamentals.",
    "Develop analytical thinking and problem-solving abilities.",
    "Strengthen communication, professional ethics, and scientific temperament.",
    "Prepare students for higher semesters through strong conceptual learning."
  ],

  statistics: {
    faculty: 15,
    labAssistant: 4,
    intake: "All First Year Students",
    duration: "1 Year",
    established: "2001"
  },

  areas: [
    "Mathematics",
    "Physics",
    "Chemistry"
  ],

  highlights: [
    {
      icon: "📐",
      title: "Engineering Mathematics",
      description: "Strong mathematical foundation for engineering problem solving."
    },
    {
      icon: "⚛️",
      title: "Physics Laboratory",
      description: "Hands-on experiments to understand engineering physics."
    },
    {
      icon: "🧪",
      title: "Chemistry Laboratory",
      description: "Modern chemistry laboratory for practical scientific learning."
    },
    {
      icon: "🗣️",
      title: "Communication Skills",
      description: "Professional English and personality development."
    },
    {
      icon: "🌱",
      title: "Environmental Science",
      description: "Promotes awareness of sustainable engineering practices."
    },
    {
      icon: "🎓",
      title: "Foundation for Engineering",
      description: "Prepares students for all engineering disciplines."
    }
  ],

  laboratories: [
    "Engineering Physics Laboratory",
    "Engineering Chemistry Laboratory",
    "Language Laboratory",
    "Basic Electrical Engineering Laboratory",
    "Basic Mechanical Engineering Laboratory",
    "Engineering Workshop"
  ],

  careers: [
    "Foundation for All Engineering Branches",
    "Research",
    "Higher Education",
    "Scientific Computing",
    "Academics"
  ],

  placement: {
    placementRate: "-",
    highestPackage: "-",
    averagePackage: "-",
    recruiters: "-"
  },

  recruiters: [],

  contact: {
    email: "contact@ckpcet.ac.in",
    phone: "+91 63550 55839",
    office: "Applied Science Department",
    timing: "8:30 AM – 4:10 PM"
  }
},
];

export default departments;