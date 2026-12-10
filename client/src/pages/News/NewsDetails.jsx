import "./NewsDetails.css";
import { useParams, Link } from "react-router-dom";

const news = {

  1:{
    title:"AI Workshop on Generative AI",
    date:"18 July 2026",
    category:"Workshop",
    content:`C. K. Pithawala College of Engineering & Technology is organizing an AI Workshop on Generative AI for all students.

The workshop will cover:

• Introduction to Artificial Intelligence
• Prompt Engineering
• ChatGPT & Gemini
• AI Tools for Students
• Hands-on Practical Session

Venue:
Seminar Hall

Time:
10:00 AM

All students are encouraged to participate.`
  },

  2:{
    title:"Smart India Hackathon Registration Open",
    date:"15 July 2026",
    category:"Hackathon",
    content:`Registration for Smart India Hackathon 2026 has started.

Students from all departments can participate.

Last Date:
25 July 2026

Interested students should register through the Innovation Cell.`
  },

  3:{
    title:"Admission Open for First Year 2026",
    date:"10 July 2026",
    category:"Admissions",
    content:`Admissions for the Academic Year 2026-27 have started.

Programs Offered:

• Information Technology
• Computer Engineering
• Civil Engineering
• Mechanical Engineering
• Electrical Engineering
• Electronics & Communication
• Artificial Intelligence & Machine Learning

Visit the Admission Cell for more details.`
  }

};

function NewsDetails(){

const {id}=useParams();

const article=news[id];

if(!article){

return <h2>News Not Found</h2>;

}

return(

<div className="news-page">

<div className="news-card">

<h1>{article.title}</h1>

<p className="date">{article.date}</p>

<p><strong>Category:</strong> {article.category}</p>

<hr/>

<p className="content">

{article.content}

</p>

<Link to="/" className="back-btn">

← Back to Home

</Link>

</div>

</div>

);

}

export default NewsDetails;