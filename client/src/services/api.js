/**
 * CKPCET Smart AI Campus — Unified API Service Client
 * Connects React 19 Frontend with the Node.js + Express Backend
 */

export const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN || "http://localhost:5000";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || `${API_ORIGIN}/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function handleResponse(response) {
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `HTTP Error: ${response.status}`);
  }
  return response.json();
}

export const campusApi = {
  // Authentication
  auth: {
    login: async (email, password, role) => {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = await handleResponse(res);
      if (data.token) {
        localStorage.setItem("authToken", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
      }
      return data;
    },
    getMe: async () => {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: getAuthHeaders(),
      });
      return handleResponse(res);
    },
    changePassword: async (currentPassword, newPassword) => {
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      return handleResponse(res);
    },
    logout: () => {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
    },
  },

  // Student Services
  student: {
    getDashboard: async () => {
      const res = await fetch(`${API_BASE_URL}/student/dashboard`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getProfile: async () => {
      const res = await fetch(`${API_BASE_URL}/student/profile`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    updateProfile: async (updates) => {
      const res = await fetch(`${API_BASE_URL}/student/profile`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      return handleResponse(res);
    },
    getCourses: async () => {
      const res = await fetch(`${API_BASE_URL}/student/courses`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getAttendance: async () => {
      const res = await fetch(`${API_BASE_URL}/student/attendance`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getAssignments: async () => {
      const res = await fetch(`${API_BASE_URL}/student/assignments`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getResults: async () => {
      const res = await fetch(`${API_BASE_URL}/student/results`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getFees: async () => {
      const res = await fetch(`${API_BASE_URL}/student/fees`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    payFee: async (amount, mode) => {
      const res = await fetch(`${API_BASE_URL}/student/fees/pay`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ amount, mode }),
      });
      return handleResponse(res);
    },
  },

  // Faculty Services
  faculty: {
    getDashboard: async () => {
      const res = await fetch(`${API_BASE_URL}/faculty/dashboard`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getProfile: async () => {
      const res = await fetch(`${API_BASE_URL}/faculty/profile`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getCourses: async () => {
      const res = await fetch(`${API_BASE_URL}/faculty/courses`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    markAttendance: async (payload) => {
      const res = await fetch(`${API_BASE_URL}/faculty/attendance/mark`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },
    createAssignment: async (payload) => {
      const res = await fetch(`${API_BASE_URL}/faculty/assignments/create`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },
    gradeAssignment: async (id, marks, feedback) => {
      const res = await fetch(`${API_BASE_URL}/faculty/assignments/${id}/grade`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ marks, feedback }),
      });
      return handleResponse(res);
    },
  },

  // Admin Services
  admin: {
    getStats: async () => {
      const res = await fetch(`${API_BASE_URL}/admin/stats`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    getStudents: async () => {
      const res = await fetch(`${API_BASE_URL}/admin/students`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
    registerStudent: async (payload) => {
      const res = await fetch(`${API_BASE_URL}/admin/students`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },
    getBackup: async () => {
      const res = await fetch(`${API_BASE_URL}/admin/backup`, { headers: getAuthHeaders() });
      return handleResponse(res);
    },
  },

  // AI Assistance Services
  ai: {
    generateQuestionPaper: async (payload) => {
      const res = await fetch(`${API_BASE_URL}/ai/generate-question-paper`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },
    generateLessonPlan: async (payload) => {
      const res = await fetch(`${API_BASE_URL}/ai/lesson-plan`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },
  },

  // Notices & Circulars
  notices: {
    getNotices: async (role = "all") => {
      const res = await fetch(`${API_BASE_URL}/notices?role=${role}`);
      return handleResponse(res);
    },
    createNotice: async (payload) => {
      const res = await fetch(`${API_BASE_URL}/notices`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },
  },
};

export default campusApi;
