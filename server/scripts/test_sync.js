async function testAssignments() {
  console.log('--- 1. Faculty creates assignment ---');
  const createRes = await fetch('http://localhost:5000/api/faculty/assignments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Cloud Computing Lab 1: AWS EC2 & S3',
      course: 'Web Application Development',
      dueDate: '2026-09-01',
      marks: '30 Marks',
      description: 'Deploy a resilient Node.js app on AWS EC2 and configure S3 bucket policy.'
    })
  }).then(r => r.json());
  console.log('Faculty create:', createRes.success, createRes.assignment?.id);
  const asgId = createRes.assignment?.id;

  console.log('--- 2. Student fetches assignments ---');
  const stuList = await fetch('http://localhost:5000/api/student/assignments?enrollment=240090116038').then(r => r.json());
  const foundInStudent = stuList.assignments?.find(a => a.id === asgId || a.assignmentId === asgId);
  console.log('Found in student portal:', !!foundInStudent, 'Title:', foundInStudent?.title, 'Status:', foundInStudent?.status);

  console.log('--- 3. Student submits assignment ---');
  const submitRes = await fetch(`http://localhost:5000/api/student/assignments/${asgId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      enrollment: '240090116038',
      studentName: 'Dharmesh Patel',
      fileName: 'Dharmesh_Cloud_Lab1.pdf',
      remarks: 'GitHub repository: github.com/dharmesh/cloud-lab1'
    })
  }).then(r => r.json());
  console.log('Student submit:', submitRes.success, submitRes.submission?.file, submitRes.submission?.status);

  console.log('--- 4. Faculty checks submissions ---');
  const facList = await fetch('http://localhost:5000/api/faculty/assignments').then(r => r.json());
  const facAsg = facList.assignments?.find(a => a.id === asgId || a.assignmentId === asgId);
  console.log('Faculty assignment submissions count:', facAsg?.submissions, 'List count:', facAsg?.submissionsList?.length);
  const dharmeshSub = facAsg?.submissionsList?.find(s => s.roll === '240090116038');
  console.log('Dharmesh submission in faculty portal:', dharmeshSub);

  console.log('--- 5. Faculty grades submission ---');
  const gradeRes = await fetch(`http://localhost:5000/api/faculty/assignments/${asgId}/grade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      marks: 29,
      feedback: 'Outstanding EC2 deployment and secure IAM role configuration.',
      studentEnrollment: '240090116038'
    })
  }).then(r => r.json());
  console.log('Faculty grade:', gradeRes.success, gradeRes.message);

  console.log('--- 6. Student checks evaluated assignment ---');
  const stuAfter = await fetch('http://localhost:5000/api/student/assignments?enrollment=240090116038').then(r => r.json());
  const evaluatedAsg = stuAfter.assignments?.find(a => a.id === asgId || a.assignmentId === asgId);
  console.log('Student sees evaluated status:', evaluatedAsg?.status, 'Grade:', evaluatedAsg?.submission?.grade, 'Feedback:', evaluatedAsg?.submission?.feedback);
}

testAssignments().catch(console.error);
