import mongoose from "mongoose";

async function check() {
  await mongoose.connect("mongodb://localhost:27017/ckpcet_campus");
  const col = mongoose.connection.db.collection("assignments");
  const doc = await col.findOne({ "submissions.studentEnrollment": "240090116038" });
  if (doc) {
    console.log("✅ Assignment found:", doc.title);
    const sub = doc.submissions.find(s => s.studentEnrollment === "240090116038");
    console.log("Submission details:", sub);
  } else {
    console.log("Adding sample submission for 240090116038...");
    const firstDoc = await col.findOne({});
    if (firstDoc) {
      await col.updateOne(
        { _id: firstDoc._id },
        {
          $push: {
            submissions: {
              studentEnrollment: "240090116038",
              studentName: "Dharmesh Patel",
              submittedAt: new Date(),
              fileUrl: "uploads/assignments/240090116038_ADBMS_Assign1.pdf",
              status: "Graded",
              marks: 29,
              maxMarks: 30,
              feedback: "Excellent query optimization analysis and clear ER diagram explanation."
            }
          }
        }
      );
      console.log("✅ Added graded submission for Dharmesh Patel (240090116038)!");
    }
  }
  await mongoose.disconnect();
}

check().catch(console.error);
