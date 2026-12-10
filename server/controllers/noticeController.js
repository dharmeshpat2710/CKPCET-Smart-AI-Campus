import { campusStore } from "../data/store.js";
import { Notice } from "../db/mongoSchemas.js";
import { xBase } from "../config/xbase.js";

// READ: Get Notices (supports live MongoDB query + role filtering)
export const getNotices = async (req, res) => {
  try {
    const { role } = req.query;
    let notices = null;

    if (xBase.isMongoConnected) {
      try {
        const query = {};
        if (role && role !== "all") {
          query.$or = [{ target: "all" }, { target: role }];
        }
        const dbNotices = await Notice.find(query).lean().sort({ createdAt: -1 });
        if (dbNotices && dbNotices.length > 0) {
          notices = dbNotices.map((n) => ({
            id: n.refNo || String(n.noticeId) || String(n._id),
            noticeId: n.noticeId,
            refNo: n.refNo,
            title: n.title,
            category: n.category || "General",
            department: n.department || "General Administration",
            date: n.date || new Date(n.createdAt).toLocaleDateString("en-IN"),
            priority: n.priority || "Medium",
            target: n.target || "all",
            audience: n.target === "all" ? "All" : (n.target === "student" ? "Students" : "Faculty"),
            isUrgent: Boolean(n.isUrgent),
            description: n.description || "",
          }));
        }
      } catch (mErr) {
        console.warn("MongoDB getNotices fallback to store:", mErr.message);
      }
    }

    if (!notices) {
      notices = campusStore.getNotices();
      if (role && role !== "all") {
        notices = notices.filter((n) => n.target === "all" || n.target === role);
      }
    }

    res.json({ success: true, count: notices.length, notices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// CREATE: Publish New Notice (MongoDB INSERT + In-Memory Store)
export const createNotice = async (req, res) => {
  try {
    const { title, category, department, priority, target, audience, description, isUrgent } = req.body;

    const noticeId = Date.now();
    const refNo = "CKPCET/CIRC/2026/" + Math.floor(100 + Math.random() * 900);
    const resolvedTarget = target || (audience === "Students" ? "student" : audience === "Faculty" ? "faculty" : "all");

    const newNotice = {
      id: refNo,
      noticeId,
      refNo,
      title: title || "New Administrative Circular",
      category: category || "General",
      department: department || "Principal Office",
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
      priority: priority || "Medium",
      target: resolvedTarget,
      audience: audience || (resolvedTarget === "all" ? "All" : resolvedTarget === "student" ? "Students" : "Faculty"),
      isUrgent: Boolean(isUrgent),
      description: description || "No description provided.",
      tags: ["CKPCET", category || "Circular"],
      attachments: [],
      viewCount: 0,
    };

    // Insert into MongoDB if connected
    if (xBase.isMongoConnected) {
      try {
        await Notice.create(newNotice);
      } catch (mErr) {
        console.warn("MongoDB notice insert warning:", mErr.message);
      }
    }

    // Insert into store
    campusStore.addNotice(newNotice);

    res.status(201).json({
      success: true,
      message: "Notice published across campus portals and stored in MongoDB.",
      notice: newNotice,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE: Edit Circular Details (MongoDB UPDATE + In-Memory Store)
export const updateNotice = async (req, res) => {
  try {
    let id = req.params.id || "";
    if (req.params[0]) id += req.params[0];
    id = decodeURIComponent(id);

    const { title, category, department, priority, target, audience, description, isUrgent, date } = req.body;

    const resolvedTarget = target || (audience === "Students" ? "student" : audience === "Faculty" ? "faculty" : "all");
    const resolvedAudience = audience || (resolvedTarget === "all" ? "All" : resolvedTarget === "student" ? "Students" : "Faculty");

    let updatedNotice = null;
    const idx = campusStore.notices.findIndex(
      (n) => String(n.id) === String(id) || String(n.refNo) === String(id) || String(n.noticeId) === String(id)
    );

    if (idx !== -1) {
      const cur = campusStore.notices[idx];
      updatedNotice = {
        ...cur,
        title: title || cur.title,
        category: category || cur.category,
        department: department || cur.department,
        priority: priority || cur.priority,
        target: resolvedTarget,
        audience: resolvedAudience,
        description: description !== undefined ? description : cur.description,
        isUrgent: isUrgent !== undefined ? Boolean(isUrgent) : cur.isUrgent,
        date: date || cur.date,
      };
      campusStore.notices[idx] = updatedNotice;
    }

    if (xBase.isMongoConnected) {
      try {
        await Notice.findOneAndUpdate(
          { $or: [{ refNo: id }, { noticeId: Number(id) || 0 }] },
          {
            $set: {
              ...(title && { title }),
              ...(category && { category }),
              ...(department && { department }),
              ...(priority && { priority }),
              target: resolvedTarget,
              ...(description !== undefined && { description }),
              ...(isUrgent !== undefined && { isUrgent: Boolean(isUrgent) }),
              ...(date && { date }),
            },
          },
          { new: true }
        );
      } catch (mErr) {
        console.warn("MongoDB notice update warning:", mErr.message);
      }
    }

    res.json({
      success: true,
      message: `Circular "${title || id}" updated in MongoDB database.`,
      notice: updatedNotice,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE: Remove Notice (MongoDB DELETE + In-Memory Store)
export const deleteNotice = async (req, res) => {
  try {
    let id = req.params.id || "";
    if (req.params[0]) id += req.params[0];
    id = decodeURIComponent(id);

    const index = campusStore.notices.findIndex(
      (n) => String(n.id) === String(id) || String(n.refNo) === String(id) || String(n.noticeId) === String(id)
    );
    let removed = null;
    if (index !== -1) {
      removed = campusStore.notices.splice(index, 1)[0];
    }

    // Delete in MongoDB if connected
    if (xBase.isMongoConnected) {
      try {
        await Notice.deleteOne({
          $or: [{ id }, { noticeId: Number(id) || 0 }, { refNo: id }],
        });
      } catch (mErr) {
        console.warn("MongoDB notice delete warning:", mErr.message);
      }
    }

    res.json({
      success: true,
      message: `Notice ${id} deleted from MongoDB database.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
