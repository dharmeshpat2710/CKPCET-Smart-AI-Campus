import "./NoticeDetails.css";
import { useParams, Link } from "react-router-dom";

const notices = {

    1:{
        title:"Semester 5 Fee Circular",
        date:"17 July 2026",
        number:"CKPCET/ACAD/2026/101",
        department:"Accounts Department",
        content:
`All Semester 5 students are informed to pay their tuition fees on or before 31 July 2026.

Students can pay fees through the college ERP portal or at the Accounts Office during working hours.

Late fee will be applicable after the due date.

For any queries, contact the Accounts Department.`
    },

    2:{
        title:"GTU Mid-Sem Examination Timetable",
        date:"14 July 2026",
        number:"CKPCET/EXAM/2026/102",
        department:"Examination Cell",
        content:
`GTU has released the Mid-Sem Examination timetable for all Semester 5 students.

Students are advised to download the timetable and prepare accordingly.

Reporting time is 20 minutes before the examination.`
    },

    3:{
        title:"Library Membership Renewal",
        date:"12 July 2026",
        number:"CKPCET/LIB/2026/103",
        department:"Central Library",
        content:
`Students whose library membership has expired should renew it before 25 July 2026.

Carry your ID card while visiting the library.`
    }

};

function NoticeDetails(){

const {id}=useParams();

const notice=notices[id];

if(!notice){

return <h2>Notice Not Found</h2>;

}

return(

<div className="notice-page">

<div className="notice-card">

<h1>{notice.title}</h1>

<p className="date">{notice.date}</p>

<p><strong>Notice No:</strong> {notice.number}</p>

<p><strong>Department:</strong> {notice.department}</p>

<hr/>

<p className="content">

{notice.content}

</p>

<Link to="/" className="back-btn">

← Back to Home

</Link>

</div>

</div>

);

}

export default NoticeDetails;