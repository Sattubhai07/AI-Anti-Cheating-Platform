import axios from 'axios';
import { io } from 'socket.io-client';

// ══════════════════════════════════════════
// AXIOS INSTANCE
// ══════════════════════════════════════════
const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || `${window.location.origin}/api`
});

// Auto-attach JWT token to every request
API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ══════════════════════════════════════════
// AUTH ERROR HANDLER
// ══════════════════════════════════════════

API.interceptors.response.use(
  response => response,

  error => {
    const status = error.response?.status;
    const code = error.response?.data?.code;

    // Session expired / authentication failed
    if (
      status === 401 ||
      code === 'TOKEN_EXPIRED'
    ) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Avoid redirect loop
      if (window.location.pathname !== '/login') {
        window.location.href = '/login?session=expired';
      }
    }

    return Promise.reject(error);
  }
);

export const parseQuestionBank = async (file) => {

  const formData = new FormData();

  formData.append("file", file);

  const res = await API.post(
    "/exams/parse-question-bank",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    }
  );

  return res.data;
};

export const emitMobileCameraStop = (
  examId,
  studentId,
  cameraToken
) =>
  socket.emit(
    "mobile-camera-stop",
    {
      examId,
      studentId,
      cameraToken,
    }
  );

export const onMobileCameraStop = (
  cb
) =>
  socket.on(
    "mobile-camera-stop",
    cb
  );
// ══════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════
export const loginUser = (data) => API.post('/auth/login', data);
export const registerUser = (data) => API.post('/auth/register', data);

// ══════════════════════════════════════════
// EXAMS
// ══════════════════════════════════════════
export const createExam = (data) => API.post('/exams/create', data);
export const getTeacherExams = () => API.get('/exams/my-exams');
export const getAllExams = () => API.get('/exams');
export const getExamById = (id) => API.get(`/exams/${id}`);
export const deleteExam = (id) => API.delete(`/exams/${id}`);

// ══════════════════════════════════════════
// ATTEMPTS
// ══════════════════════════════════════════
export const startAttempt = (data) => API.post('/attempts/start', data);
export const submitAttempt = (data) => API.post('/attempts/submit', data);
export const getStudentResults = () => API.get('/attempts/my-results');
export const getExamResults = (examId) => API.get(`/attempts/exam-results/${examId}`);

// ══════════════════════════════════════════
// VIOLATIONS
// ══════════════════════════════════════════
export const logViolation = (formData) => API.post('/violations/log', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const getViolations = (attemptId) => API.get(`/violations/${attemptId}`);
export const getEvidence = (path) => {
  const safePath = path?.startsWith('/uploads/')
    ? `/violations/evidence/${path.split('/').pop()}`
    : path;
  return API.get(safePath, { responseType: 'blob' });
};
export const logBiometricEvent = (data) => API.post('/biometric/log', data);
export const getBiometricLogs = () => API.get('/biometric/my-logs');

// ══════════════════════════════════════════
// AI QUESTION GENERATOR
// ══════════════════════════════════════════
export const generateQuestionsAI = (data) => API.post('/ai/generate-questions', data);

// ══════════════════════════════════════════
// SOCKET.IO
// ══════════════════════════════════════════
const SOCKET_URL =
  process.env.REACT_APP_SOCKET_URL ||
  window.location.origin;

const socket = io(SOCKET_URL, {
  autoConnect: false,
});

export const connectSocket = () => {
  socket.auth = { token: localStorage.getItem('token') || undefined };
  if (!socket.connected) socket.connect();
};
export const disconnectSocket = () => { if (socket.connected) socket.disconnect(); };

// Emit helpers
export const studentJoinExam = (examId, studentId, studentName) =>
  socket.emit('student-join', { examId, studentId, studentName });

export const teacherJoinExam = (examId) =>
  socket.emit('teacher-join', examId);

export const emitViolation = (data) => socket.emit('violation', data);
export const emitExamSubmitted = (examId, studentId, studentName) =>
  socket.emit('exam-submitted', { examId, studentId, studentName });

export const emitTrustScore = (examId, studentId, trustScore) =>
  socket.emit('trust-score-update', { examId, studentId, trustScore });

// Live Grid: send camera frame (base64 JPEG, low quality)
export const emitCameraFrame = (examId, studentId, studentName, frame, camType = 'laptop') =>
  socket.emit('camera-frame', { examId, studentId, studentName, frame, camType });

export const emitCameraStatus = (
  examId,
  studentId,
  studentName,
  camType,
  status
) =>
  socket.emit("camera-status", {
    examId,
    studentId,
    studentName,
    camType,
    status,
  });

export const onCameraStatus = (cb) =>
  socket.on("camera-status", cb);

export const emitMobileObjectDetected = (data) =>
  socket.emit("mobile-object-detected", data);

export const onMobileObjectDetected = (cb) =>
  socket.on("mobile-object-detected", cb);

export const onExamMonitoringStarted = (cb) =>
  socket.on("exam-monitoring-started", cb);

// Dual Camera: mobile joins
export const mobileCamJoin = (
  examId,
  studentId,
  studentName,
  cameraToken
) =>
  socket.emit(
    "mobile-cam-join",
    {
      examId,
      studentId,
      studentName,
      cameraToken,
    }
  );

export const studentCameraJoin = (
  examId,
  studentId,
  studentName,
  cameraToken
) =>
  socket.emit(
    "student-camera-join",
    {
      examId,
      studentId,
      studentName,
      cameraToken,
    }
  );

// Listen helpers
export const onStudentJoined = (cb) => socket.on('student-joined', cb);
export const onStudentSubmitted = (cb) => socket.on('student-submitted', cb);
export const onExamSubmitted = (cb) => socket.on('exam-submitted', cb);
export const onViolationAlert = (cb) => socket.on('violation-alert', cb);
export const onTrustScoreUpdated = (cb) => socket.on('trust-score-updated', cb);
export const onCameraFrame = (cb) => socket.on('camera-frame', cb);
export const onMobileCamConnected = (cb) =>
  socket.on('mobile-cam-connected', cb);

export const onMobileCamRejected =
  (cb) =>
    socket.on(
      "mobile-cam-rejected",
      cb
    );

export const removeListener = (event) => socket.off(event);

export default socket;
