import mongoose from "mongoose";

async function updateGrade() {
  await mongoose.connect("mongodb://localhost:27017/ckpcet_campus");
  const col = mongoose.connection.db.collection("assignments");
  const res = await col.updateOne(
    { "submissions.studentEnrollment": "240090116038" },
    {
      $set: {
        "submissions.$.status": "Graded",
        "submissions.$.marksObtained": 29,
        "submissions.$.grade": "AA",
        "submissions.$.feedback": "Excellent query optimization analysis and clear ER diagram explanation."
      }
    }
  );
  console.log("Updated submission for Dharmesh Patel:", res.modifiedCount);
  await mongoose.disconnect();
}

updateGrade().catch(console.error);
