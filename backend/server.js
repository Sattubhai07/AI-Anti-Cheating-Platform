require('dotenv').config();
if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set before starting the server.');
}
const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const crypto = require('crypto'); 

// ============================================================
// DATABASE
// ============================================================
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'AI_Proctoring',
    waitForConnections: true,
    connectionLimit: 10
}).promise(console.log("connection successful to MySQL database"));

// ============================================================
// EXPRESS + SOCKET SETUP
// ============================================================
const app = express();
const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
const io = socketIO(server, {
    cors: { origin: allowedOrigins, methods: ['GET', 'POST'] },
    maxHttpBufferSize: 5e6   // 5MB for camera frames
});
const activeExams = new Map();
const activeCameraSessions =
    new Map();
const activeMobileSockets =
    new Map();
const pendingCameraStops =
    new Map();
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), display-capture=(self)');
    if (process.env.NODE_ENV === 'production') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
});
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
}));
app.use(express.json({ limit: '1mb' }));

// Uploads folder
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// ============================================================
// MULTER - Screenshot uploads
// ============================================================
const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, uploadsDir),
        filename: (req, file, cb) => cb(null, `violation_${Date.now()}_${crypto.randomBytes(8).toString('hex')}.jpg`)
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
        else cb(new Error('Images only'), false);
    }
});

const questionBankUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 20 * 1024 * 1024
    }
});

// ============================================================
// AUTH MIDDLEWARE
// ============================================================
const authAttempts = new Map();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

const authRateLimit = (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const windowMs = 15 * 60 * 1000;
    const current = authAttempts.get(key) || { count: 0, startedAt: now };

    if (now - current.startedAt > windowMs) {
        authAttempts.set(key, { count: 1, startedAt: now });
        return next();
    }

    current.count += 1;
    authAttempts.set(key, current);
    if (current.count > 20) {
        return res.status(429).json({ message: 'Too many attempts. Please try again later.' });
    }
    return next();
};

const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Authentication required.'
        });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            message: 'Authentication token missing.'
        });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        if (!req.user?.id || !req.user?.role) throw new Error('Invalid session claims');
        next();
    } catch (error) {
        return res.status(401).json({
            message: 'Session expired. Please login again.',
            code: 'TOKEN_EXPIRED'
        });
    }
};

const positiveInt = (value, fallback = null) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const cleanText = (value, max) => String(value || '').trim().slice(0, max);

const isTeacher = (req, res, next) =>
    ['teacher', 'admin'].includes(req.user.role)
        ? next()
        : res.status(403).json({ message: 'Teachers only.' });

const isStudent = (req, res, next) =>
    req.user.role === 'student'
        ? next()
        : res.status(403).json({ message: 'Students only.' });

// ============================================================
// AUTH ROUTES  /api/auth/*
// ============================================================
app.post('/api/auth/register', authRateLimit, async (req, res) => {
    try {
        const name = cleanText(req.body.name, 100);
        const email = normalizeEmail(req.body.email);
        const password = String(req.body.password || '');
        const role = String(req.body.role || '').trim().toLowerCase();

        if (name.length < 2 || email.length > 100 || !emailPattern.test(email) || password.length < 8 || !['student', 'teacher'].includes(role)) {
            return res.status(400).json({ message: 'Enter a valid name, email, password of at least 8 characters, and account type.' });
        }

        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0)
            return res.status(400).json({ message: 'Email already registered.' });

        const hashed = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashed, role]
        );
        res.status(201).json({ message: 'Registration successful!', userId: result.insertId });
    } catch (e) {
        console.error('Register error:', e);
        res.status(500).json({ message: 'Server error.' });
    }
});

app.post('/api/auth/login', authRateLimit, async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = String(req.body.password || '');
        if (email.length > 100 || !emailPattern.test(email) || !password)
            return res.status(400).json({ message: 'Email and password required.' });

        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0)
            return res.status(401).json({ message: 'Invalid email or password.' });

        const user = users[0];
        if (!await bcrypt.compare(password, user.password))
            return res.status(401).json({ message: 'Invalid email or password.' });

        const token = jwt.sign(
            { id: user.id, name: user.name, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );
        res.json({
            message: 'Login successful!',
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (e) {
        console.error('Login error:', e);
        res.status(500).json({ message: 'Server error.' });
    }
});

// ============================================================
// EXAM ROUTES  /api/exams/*
// ============================================================

app.post(
    "/api/exams/parse-question-bank",
    verifyToken,
    isTeacher,
    questionBankUpload.single("file"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "No file uploaded."
                });
            }

            const ext = path.basename(req.file.originalname)
                .split(".")
                .pop()
                .toLowerCase();

            if (!['txt', 'docx', 'pdf'].includes(ext)) {
                return res.status(400).json({ success: false, message: 'Only TXT, DOCX, or PDF question banks are supported.' });
            }

            let extractedText = "";

            if (ext === "txt") {
                extractedText = req.file.buffer.toString("utf8");
            }

            else if (ext === "docx") {
                const result = await mammoth.extractRawText({
                    buffer: req.file.buffer
                });

                extractedText = result.value;
            }

            else if (ext === "pdf") {

                const pdf = await pdfParse(req.file.buffer);

                extractedText = pdf.text;
            }

            else {
                return res.status(400).json({
                    success: false,
                    message: "Unsupported file format."
                });
            }

            return res.json({
                success: true,
                text: extractedText
            });

        } catch (err) {

            console.error("========== PARSE ERROR ==========");
            console.error(err);
            console.error(err.stack);
            console.error("================================");

            res.status(500).json({
                success: false,
                message: 'The question bank could not be read.'
            });

        }
    }
);

app.post('/api/exams/create', verifyToken, isTeacher, async (req, res) => {
    try {
        const title = cleanText(req.body.title, 200);
        const duration = positiveInt(req.body.duration_mins);
        const totalMarks = positiveInt(req.body.total_marks);
        const violationLimit = positiveInt(req.body.violation_limit, 3);
        const startTime = req.body.start_time || null;
        const questions = Array.isArray(req.body.questions) ? req.body.questions.slice(0, 200) : [];
        if (title.length < 3 || !duration || duration > 480 || !totalMarks || totalMarks > 10000 || violationLimit > 50) {
            return res.status(400).json({ message: 'Enter a valid title, duration, total marks, and violation limit.' });
        }
        if (startTime && Number.isNaN(Date.parse(startTime))) {
            return res.status(400).json({ message: 'Start time is invalid.' });
        }
        const invalidQuestion = questions.some((q) => {
            const optionValues = ['option_a', 'option_b', 'option_c', 'option_d'].map((key) => cleanText(q?.[key], 300));
            return cleanText(q?.question_text, 2000).length < 3 || optionValues.some((value) => !value) || !['a', 'b', 'c', 'd'].includes(String(q?.correct_option || '').toLowerCase());
        });
        if (invalidQuestion) return res.status(400).json({ message: 'Every question needs text, four options, and a valid answer.' });

        const [result] = await pool.query(
            'INSERT INTO exams (title, teacher_id, duration_mins, total_marks, violation_limit, start_time) VALUES (?, ?, ?, ?, ?, ?)',
            [title, req.user.id, duration, totalMarks, violationLimit, startTime]
        );
        const examId = result.insertId;

        if (questions?.length > 0) {
            for (const q of questions) {
                await pool.query(
                    'INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [examId, cleanText(q.question_text, 2000), cleanText(q.option_a, 300), cleanText(q.option_b, 300), cleanText(q.option_c, 300), cleanText(q.option_d, 300), String(q.correct_option).toLowerCase(), Math.min(100, positiveInt(q.marks, 1))]
                );
            }
        }
        res.status(201).json({ message: 'Exam created successfully!', examId });
    } catch (e) {
        console.error('Create exam error:', e);
        res.status(500).json({ message: 'Server error.' });
    }
});

app.get('/api/exams/my-exams', verifyToken, isTeacher, async (req, res) => {
    try {
        const query = req.user.role === 'admin'
            ? `SELECT e.*,
      (SELECT COUNT(*) FROM questions WHERE exam_id = e.id) AS question_count,
      (SELECT COUNT(*) FROM attempts WHERE exam_id = e.id) AS attempt_count
      FROM exams e
      WHERE e.deleted_at IS NULL
      ORDER BY e.created_at DESC`
            : `SELECT e.*,
     (SELECT COUNT(*) FROM questions WHERE exam_id = e.id) AS question_count,
     (SELECT COUNT(*) FROM attempts WHERE exam_id = e.id) AS attempt_count
     FROM exams e
     WHERE e.teacher_id = ?
     AND e.deleted_at IS NULL
     ORDER BY e.created_at DESC`;
        const params = req.user.role === 'admin' ? [] : [req.user.id];
        const [exams] = await pool.query(query, params);
        res.json({ exams });
    } catch (e) {
        res.status(500).json({ message: 'Server error.' });
    }
});

app.get('/api/exams', verifyToken, async (req, res) => {
    try {
        const [exams] = await pool.query(
            `SELECT e.id,
                    e.title,
                    e.duration_mins,
                    e.total_marks,
                    e.start_time,
                    u.name AS teacher_name
             FROM exams e
             JOIN users u ON e.teacher_id = u.id
             WHERE e.deleted_at IS NULL
             ORDER BY e.created_at DESC`
        );

        res.json({ exams });

    } catch (e) {
        res.status(500).json({
            message: 'Server error.'
        });
    }
});

app.get('/api/exams/:id', verifyToken, async (req, res) => {
    try {
        const [exams] = await pool.query(
            `SELECT e.*, u.name AS teacher_name
             FROM exams e
             JOIN users u ON e.teacher_id = u.id
             WHERE e.id = ?
             AND e.deleted_at IS NULL`,
            [req.params.id]
        );

        if (exams.length === 0) {
            return res.status(404).json({
                message: 'Exam not found.'
            });
        }

        const [questions] = await pool.query(
            `SELECT id,
                    question_text,
                    option_a,
                    option_b,
                    option_c,
                    option_d,
                    marks
             FROM questions
             WHERE exam_id = ?`,
            [req.params.id]
        );

        res.json({
            exam: exams[0],
            questions
        });

    } catch (e) {
        res.status(500).json({
            message: 'Server error.'
        });
    }
});

app.delete('/api/exams/:id', verifyToken, isTeacher, async (req, res) => {
    try {
        const [result] = await pool.query(
            `UPDATE exams
             SET deleted_at = NOW()
             WHERE id = ?
             AND teacher_id = ?
             AND deleted_at IS NULL`,
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Exam not found or already deleted.'
            });
        }

        res.json({
            message: 'Exam deleted successfully.'
        });

    } catch (e) {
        console.error('Delete exam error:', e);

        res.status(500).json({
            message: 'Server error.'
        });
    }
});

// ============================================================
// ATTEMPT ROUTES  /api/attempts/*
// ============================================================
app.post('/api/attempts/start', verifyToken, isStudent, async (req, res) => {
    try {
        const examId = positiveInt(req.body.exam_id);
        if (!examId) return res.status(400).json({ message: 'A valid exam is required.' });
        const [exams] = await pool.query('SELECT id, start_time, duration_mins FROM exams WHERE id = ? AND deleted_at IS NULL', [examId]);
        if (exams.length === 0) return res.status(404).json({ message: 'Exam not found.' });
        if (exams[0].start_time && new Date(exams[0].start_time).getTime() > Date.now()) {
            return res.status(403).json({ message: 'This exam is not open yet.' });
        }
        const [existing] = await pool.query(
            "SELECT id FROM attempts WHERE exam_id = ? AND student_id = ? AND status = 'ongoing'",
            [examId, req.user.id]
        );
        if (existing.length > 0)
            return res.json({ message: 'Resuming attempt.', attemptId: existing[0].id });

        const [result] = await pool.query(
            "INSERT INTO attempts (exam_id, student_id, start_time, status) VALUES (?, ?, NOW(), 'ongoing')",
            [examId, req.user.id]
        );
        res.status(201).json({ message: 'Exam started!', attemptId: result.insertId });
    } catch (e) {
        console.error('Start attempt error:', e);
        res.status(500).json({ message: 'Server error.' });
    }
});

app.post('/api/attempts/submit', verifyToken, isStudent, async (req, res) => {
    try {
        const attemptId = positiveInt(req.body.attempt_id);
        const answers = Array.isArray(req.body.answers) ? req.body.answers.slice(0, 500) : [];
        if (!attemptId) return res.status(400).json({ message: 'A valid attempt is required.' });
        const [attempts] = await pool.query(
            'SELECT a.id, a.exam_id, a.student_id, a.status, a.violation_count, e.violation_limit FROM attempts a JOIN exams e ON a.exam_id = e.id WHERE a.id = ? AND a.student_id = ?',
            [attemptId, req.user.id]
        );
        if (attempts.length === 0)
            return res.status(404).json({ message: 'Attempt not found.' });

        const attempt = attempts[0];
        if (attempt.status === 'submitted')
            return res.status(400).json({ message: 'Already submitted.' });

        const [questions] = await pool.query(
            'SELECT id, correct_option, marks FROM questions WHERE exam_id = ?',
            [attempt.exam_id]
        );

        let totalScore = 0;
        const inserts = [];
        const seenQuestionIds = new Set();
        for (const ans of answers) {
            const questionId = positiveInt(ans?.question_id);
            const selectedOption = String(ans?.selected_option || '').toLowerCase();
            if (!questionId || seenQuestionIds.has(questionId) || !['a', 'b', 'c', 'd'].includes(selectedOption)) continue;
            seenQuestionIds.add(questionId);
            const q = questions.find(q => q.id === questionId);
            if (q) {
                const correct = q.correct_option === selectedOption;
                if (correct) totalScore += q.marks;
                inserts.push([attemptId, questionId, selectedOption, correct ? 1 : 0]);
            }
        }

        if (inserts.length > 0)
            await pool.query('INSERT INTO answers (attempt_id, question_id, selected_option, is_correct) VALUES ?', [inserts]);

        const status = attempt.violation_count >= attempt.violation_limit ? 'flagged' : 'submitted';
        await pool.query(
            'UPDATE attempts SET score = ?, status = ?, submit_time = NOW() WHERE id = ?',
            [totalScore, status, attemptId]
        );

        res.json({ message: 'Exam submitted!', score: totalScore, status });
    } catch (e) {
        console.error('Submit error:', e);
        res.status(500).json({ message: 'Server error.' });
    }
});

app.get('/api/attempts/my-results', verifyToken, isStudent, async (req, res) => {
    try {
        const [results] = await pool.query(
            "SELECT a.id, a.exam_id, a.student_id, a.start_time, a.submit_time, a.score, a.status, a.violation_count, e.title, e.total_marks, e.duration_mins FROM attempts a JOIN exams e ON a.exam_id = e.id WHERE a.student_id = ? AND a.status != 'ongoing' ORDER BY a.submit_time DESC",
            [req.user.id]
        );
        res.json({ results });
    } catch (e) {
        res.status(500).json({ message: 'Server error.' });
    }
});

app.get('/api/attempts/exam-results/:exam_id', verifyToken, isTeacher, async (req, res) => {
    try {
        const examId = positiveInt(req.params.exam_id);
        if (!examId) return res.status(400).json({ message: 'Invalid exam.' });
        const [ownedExam] = req.user.role === 'admin'
            ? await pool.query('SELECT id FROM exams WHERE id = ? AND deleted_at IS NULL', [examId])
            : await pool.query('SELECT id FROM exams WHERE id = ? AND teacher_id = ? AND deleted_at IS NULL', [examId, req.user.id]);
        if (ownedExam.length === 0) return res.status(404).json({ message: 'Exam not found.' });
        const [results] = await pool.query(
            'SELECT a.id, a.exam_id, a.student_id, a.start_time, a.submit_time, a.score, a.status, a.violation_count, u.name as student_name, u.email as student_email FROM attempts a JOIN users u ON a.student_id = u.id WHERE a.exam_id = ? ORDER BY a.score DESC',
            [examId]
        );
        res.json({ results });
    } catch (e) {
        res.status(500).json({ message: 'Server error.' });
    }
});

// ============================================================
// VIOLATION ROUTES  /api/violations/*
// ============================================================
app.post('/api/violations/log', verifyToken, upload.single('screenshot'), async (req, res) => {
    try {
        const attemptId = positiveInt(req.body.attempt_id);
        const type = cleanText(req.body.type, 64);
        if (!attemptId || !type || !/^[a-z0-9_-]+$/i.test(type)) {
            return res.status(400).json({ message: 'Violation details are invalid.' });
        }
        const screenshot_url = req.file ? `/violations/evidence/${encodeURIComponent(req.file.filename)}` : null;

        const [attempts] = await pool.query(
            'SELECT a.id, a.exam_id, a.student_id, a.status, a.violation_count, e.violation_limit FROM attempts a JOIN exams e ON a.exam_id = e.id WHERE a.id = ? AND a.student_id = ?',
            [attemptId, req.user.id]
        );
        if (attempts.length === 0)
            return res.status(404).json({ message: 'Attempt not found.' });

        const attempt = attempts[0];
        if (attempt.status !== 'ongoing') {
            return res.status(409).json({ message: 'This exam session is already closed.' });
        }
        await pool.query(
            'INSERT INTO violations (attempt_id, type, screenshot_url) VALUES (?, ?, ?)',
            [attemptId, type, screenshot_url]
        );
        await pool.query('UPDATE attempts SET violation_count = violation_count + 1 WHERE id = ? AND status = \'ongoing\'', [attemptId]);

        const newCount = attempt.violation_count + 1;
        let autoSubmit = false;
        if (newCount >= attempt.violation_limit) {
            await pool.query("UPDATE attempts SET status = 'flagged', submit_time = NOW() WHERE id = ? AND status = 'ongoing'", [attemptId]);
            autoSubmit = true;
        }

        res.status(201).json({ message: 'Violation logged.', violation_count: newCount, auto_submit: autoSubmit });
    } catch (e) {
        console.error('Violation log error:', e);
        res.status(500).json({ message: 'Server error.' });
    }
});

app.get('/api/violations/evidence/:filename', verifyToken, async (req, res) => {
    try {
        const filename = path.basename(String(req.params.filename || ''));
        if (!/^violation_[0-9]+(?:_[a-f0-9]+)?\.jpg$/i.test(filename)) {
            return res.status(400).json({ message: 'Invalid evidence file.' });
        }
        const [owned] = await pool.query(
            `SELECT v.id FROM violations v
             JOIN attempts a ON v.attempt_id = a.id
             JOIN exams e ON a.exam_id = e.id
             WHERE (v.screenshot_url = ? OR v.screenshot_url = ?) AND (a.student_id = ? OR e.teacher_id = ? OR ? = 'admin')
             LIMIT 1`,
            [`/violations/evidence/${filename}`, `/uploads/${filename}`, req.user.id, req.user.id, req.user.role]
        );
        if (owned.length === 0) return res.status(404).json({ message: 'Evidence not found.' });
        return res.sendFile(filename, { root: uploadsDir, dotfiles: 'deny' });
    } catch (e) {
        console.error('Evidence error:', e);
        return res.status(500).json({ message: 'Evidence unavailable.' });
    }
});

app.get('/api/violations/:attempt_id', verifyToken, async (req, res) => {
    try {
        const attemptId = positiveInt(req.params.attempt_id);
        if (!attemptId) return res.status(400).json({ message: 'Invalid attempt.' });
        const ownershipQuery = req.user.role === 'admin'
            ? 'SELECT id FROM attempts WHERE id = ?'
            : req.user.role === 'teacher'
                ? 'SELECT a.id FROM attempts a JOIN exams e ON a.exam_id = e.id WHERE a.id = ? AND e.teacher_id = ?'
                : 'SELECT id FROM attempts WHERE id = ? AND student_id = ?';
        const ownershipParams = req.user.role === 'admin' ? [attemptId] : [attemptId, req.user.id];
        const [owned] = await pool.query(ownershipQuery, ownershipParams);
        if (owned.length === 0) return res.status(404).json({ message: 'Attempt not found.' });
        const [violations] = await pool.query(
            'SELECT * FROM violations WHERE attempt_id = ? ORDER BY timestamp ASC',
            [attemptId]
        );
        res.json({ violations });
    } catch (e) {
        res.status(500).json({ message: 'Server error.' });
    }
});

// ============================================================
// BIOMETRIC AUDIT ROUTES  /api/biometric/*
// ============================================================
app.post('/api/biometric/log', verifyToken, isStudent, async (req, res) => {
    try {
        const action = String(req.body.action || '').trim().toLowerCase();
        const status = String(req.body.status || '').trim().toLowerCase();
        const error = cleanText(req.body.error, 500) || null;
        if (!['add', 'block', 'unblock'].includes(action) || !['success', 'failed'].includes(status)) {
            return res.status(400).json({ message: 'Biometric log details are invalid.' });
        }

        await pool.query(
            `INSERT INTO biometric_logs
             (studentId, studentName, action, performedBy, adminId, status, error)
             VALUES (?, ?, ?, 'system', NULL, ?, ?)`,
            [String(req.user.id), cleanText(req.user.name, 100), action, status, error]
        );
        return res.status(201).json({ message: 'Biometric event recorded.' });
    } catch (e) {
        console.error('Biometric log error:', e);
        return res.status(500).json({ message: 'Biometric event could not be recorded.' });
    }
});

app.get('/api/biometric/my-logs', verifyToken, isStudent, async (req, res) => {
    try {
        const [logs] = await pool.query(
            'SELECT id, action, performedBy, status, error, createdAt FROM biometric_logs WHERE studentId = ? ORDER BY createdAt DESC LIMIT 100',
            [String(req.user.id)]
        );
        return res.json({ logs });
    } catch (e) {
        console.error('Biometric history error:', e);
        return res.status(500).json({ message: 'Biometric history unavailable.' });
    }
});

// ============================================================
// AI ROUTE  /api/ai/* 
// Free Gemini key at: https://aistudio.google.com/app/apikey
// ============================================================
app.post('/api/ai/generate-questions', verifyToken, isTeacher, async (req, res) => {
    try {
        const topic = cleanText(req.body.topic, 200);
        const count = positiveInt(req.body.count, 5);
        const difficulty = ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty) ? req.body.difficulty : 'intermediate';
        const examType = cleanText(req.body.examType || 'general', 80);
        if (topic.length < 3)
            return res.status(400).json({ message: 'Topic required (min 3 chars).' });

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === 'your_gemini_api_key_here')
            return res.status(503).json({
                message: 'GEMINI_API_KEY not set. Free key at: aistudio.google.com/app/apikey'
            });

        const numQ = Math.min(Math.max(count, 1), 20);
        const prompt = `Generate exactly ${numQ} MCQ questions about "${topic}" for ${difficulty} level ${examType} exam.
Return ONLY valid JSON array, no markdown, no extra text:
[{"question_text":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...","correct_option":"a","marks":1}]`;

        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 4096 } },
            { headers: { 'Content-Type': 'application/json' }, timeout: 30000 }
        );

        const raw = response.data.candidates[0].content.parts[0].text.trim()
            .replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const questions = JSON.parse(raw);
        if (!Array.isArray(questions)) throw new SyntaxError('Expected an array');
        const validOpts = ['a', 'b', 'c', 'd'];

        res.json({
            questions: questions.map(q => ({
                question_text: cleanText(q.question_text, 2000),
                option_a: cleanText(q.option_a, 500),
                option_b: cleanText(q.option_b, 500),
                option_c: cleanText(q.option_c, 500),
                option_d: cleanText(q.option_d, 500),
                correct_option: validOpts.includes(String(q.correct_option || '').toLowerCase()) ? String(q.correct_option).toLowerCase() : 'a',
                marks: Math.min(100, positiveInt(q.marks, 1))
            })),
            count: questions.length, topic, difficulty
        });
    } catch (e) {
        console.error('AI error:', e.message);
        if (e instanceof SyntaxError)
            return res.status(500).json({ message: 'AI returned invalid JSON. Try again.' });
        res.status(500).json({ message: 'Question generation failed. Please try again.' });
    }
});

// Health check
app.get('/', (req, res) => res.json({ status: 'Verity services online' }));

// ============================================================
// SOCKET.IO - Real-time events
// ============================================================
io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
        socket.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch {
        return next(new Error('Invalid session.'));
    }
});

io.on('connection', (socket) => {
    console.log('🔌 Connected:', socket.id);

    // Teacher joins exam room to monitor
    socket.on('teacher-join', async (examId) => {
        if (!socket.user || !['teacher', 'admin'].includes(socket.user.role)) return;
        const [owned] = socket.user.role === 'admin'
            ? await pool.query('SELECT id FROM exams WHERE id = ? AND deleted_at IS NULL', [positiveInt(examId)])
            : await pool.query('SELECT id FROM exams WHERE id = ? AND teacher_id = ? AND deleted_at IS NULL', [positiveInt(examId), socket.user.id]);
        if (owned.length === 0) return;
        socket.join(`exam-${examId}`);
        console.log(`👨‍🏫 Teacher joined exam-${examId}`);
    });

    // Student joins exam room for camera handshake
    socket.on(
        "student-camera-join",
        ({
            examId,
            studentId,
            studentName,
            cameraToken,
        }) => {
            if (!socket.user || socket.user.role !== 'student' || String(socket.user.id) !== String(studentId)) return;
            if (
                !examId ||
                !studentId ||
                !cameraToken
            ) {
                return;
            }

            const key =
                `${examId}:${studentId}`;

            // A reconnect (e.g. page refresh) beat the grace
            // timer — cancel the pending mobile-camera-stop.
            if (pendingCameraStops.has(key)) {
                clearTimeout(pendingCameraStops.get(key));
                pendingCameraStops.delete(key);
            }

            activeCameraSessions.set(
                key,
                cameraToken
            );

            if (
                socket.data?.examId &&
                String(socket.data.examId) !== String(examId)
            ) {
                socket.leave(`exam-${socket.data.examId}`);
            }

            socket.join(`exam-${examId}`);

            socket.data = {
                ...socket.data,
                examId,
                studentId,
                studentName,
                cameraToken,
                isStudent: true,
            };
        }
    );
    // Student joins exam room
    socket.on(
        "student-join",
        ({ examId, studentId, studentName }) => {

            if (!socket.user || socket.user.role !== 'student' || String(socket.user.id) !== String(studentId)) return;

            const camKey = `${examId}:${studentId}`;

            // A reconnect (e.g. page refresh) beat the grace
            // timer — cancel the pending mobile-camera-stop.
            if (pendingCameraStops.has(camKey)) {
                clearTimeout(pendingCameraStops.get(camKey));
                pendingCameraStops.delete(camKey);
            }

            if (
                socket.data?.examId &&
                String(socket.data.examId) !== String(examId)
            ) {
                socket.leave(`exam-${socket.data.examId}`);
            }

            socket.join(`exam-${examId}`);

            socket.data = {
                ...socket.data,
                examId,
                studentId,
                studentName,
                isStudent: true,
            };

            activeExams.set(camKey, true);

            io.to(`exam-${examId}`).emit(
                "student-joined",
                {
                    studentId,
                    studentName,
                    timestamp: new Date(),
                }
            );

            // Tell the already-connected mobile camera
            // that the actual examination has started.
            io.to(`exam-${examId}`).emit(
                "exam-monitoring-started",
                {
                    examId,
                    studentId,
                    studentName,
                }
            );

            console.log(
                `👨‍🎓 ${studentName} started exam-${examId}`
            );
        }
    );

    // Violation event → relay to teacher
    socket.on('violation', (data) => {
        if (!socket.data?.isStudent || String(socket.data.studentId) !== String(data?.studentId) || !activeExams.has(`${data?.examId}:${data?.studentId}`)) return;
        io.to(`exam-${data.examId}`).emit('violation-alert', data);
    });

    // Trust score update
    socket.on('trust-score-update', (data) => {
        if (!socket.data?.isStudent || String(socket.data.studentId) !== String(data?.studentId) || !activeExams.has(`${data?.examId}:${data?.studentId}`)) return;
        io.to(`exam-${data.examId}`).emit('trust-score-updated', data);
    });

    // Exam submitted
    socket.on(
        "exam-submitted",
        (data) => {
            if (!socket.data?.isStudent || String(socket.data.studentId) !== String(data?.studentId)) return;
            activeExams.delete(`${data.examId}:${data.studentId}`);

            const cameraKey =
                `${data.examId}:${data.studentId}`;

            activeCameraSessions.delete(
                cameraKey
            );

            io.to(
                `exam-${data.examId}`
            ).emit(
                "student-submitted",
                data
            );

            io.to(
                `exam-${data.examId}`
            ).emit(
                "exam-submitted",
                data
            );
        }
    );

    // ── LIVE GRID: student sends camera frame every ~5s ──
    // frame = base64 JPEG (low quality for bandwidth)
    socket.on('camera-frame', ({ examId, studentId, studentName, frame, camType }) => {
        if ((!socket.data?.isStudent && !socket.data?.isMobile) || String(socket.data.studentId) !== String(studentId) || !frame) return;
        // Relay only to teacher sockets in this exam room
        socket.to(`exam-${examId}`).emit('camera-frame', {
            studentId, studentName, frame,
            camType: camType || 'laptop',   // 'laptop' or 'mobile'
            timestamp: Date.now()
        });
    });

    socket.on(
        "mobile-camera-stop",
        ({
            examId,
            studentId,
            cameraToken,
        }) => {
            if (
                !examId ||
                !studentId ||
                !cameraToken
            ) {
                return;
            }

            const key =
                `${examId}:${studentId}`;

            const validToken =
                activeCameraSessions.get(key);

            if (
                !validToken ||
                validToken !== cameraToken
            ) {
                return;
            }

            activeCameraSessions.delete(key);

            io.to(
                `exam-${examId}`
            ).emit(
                "mobile-camera-stop",
                {
                    examId,
                    studentId,
                    cameraToken,
                }
            );
        }
    );

    // Camera online/offline status
    socket.on(
        "camera-status",
        ({
            examId,
            studentId,
            studentName,
            camType,
            status,
        }) => {
            if ((!socket.data?.isStudent && !socket.data?.isMobile) || String(socket.data.studentId) !== String(studentId)) return;

            io.to(`exam-${examId}`).emit(
                "camera-status",
                {
                    studentId,
                    studentName,
                    camType,
                    status,
                    timestamp: Date.now(),
                }
            );

            console.log(
                `📷 ${camType} camera ${status}: ${studentName}`
            );
        }
    );

    // ── DUAL CAMERA: mobile device joins exam ──
    socket.on(
        "mobile-cam-join",
        ({
            examId,
            studentId,
            studentName,
            cameraToken,
        }) => {
            if (
                !examId ||
                !studentId ||
                !cameraToken
            ) {
                socket.emit(
                    "mobile-cam-rejected",
                    {
                        message:
                            "Invalid camera session. Scan the latest QR code from the exam page.",
                    }
                );

                return;
            }

            const key =
                `${examId}:${studentId}`;

            const validToken =
                activeCameraSessions.get(key);

            if (
                !validToken ||
                validToken !== cameraToken
            ) {
                socket.emit(
                    "mobile-cam-rejected",
                    {
                        message:
                            "This camera session has expired. Scan the latest QR code from the exam page.",
                    }
                );

                return;
            }

            socket.join(`exam-${examId}`);

            socket.data = {
                ...socket.data,
                examId,
                studentId,
                studentName,
                cameraToken,
                isMobile: true,
            };

            activeMobileSockets.set(key, socket.id);

            io.to(`exam-${examId}`).emit(
                "mobile-cam-connected",
                {
                    studentId,
                    studentName,
                }
            );

            // Reconnect case: exam already running,
            if (activeExams.has(`${examId}:${studentId}`)) {
                socket.emit(
                    "exam-monitoring-started",
                    {
                        examId,
                        studentId,
                        studentName,
                    }
                );
            }
        }
    );

    socket.on(
        "mobile-object-detected",
        ({
            examId,
            studentId,
            studentName,
            type,
            label,
            confidence,
        }) => {

            if (!socket.data?.isMobile || String(socket.data.studentId) !== String(studentId) || !activeExams.has(`${examId}:${studentId}`)) {
                return;
            }

            io.to(`exam-${examId}`).emit(
                "mobile-object-detected",
                {
                    examId,
                    studentId,
                    studentName,
                    type,
                    label,
                    confidence,
                    source: "mobile",
                    timestamp: Date.now(),
                }
            );

            console.log(
                `📱🚨 Mobile ${label} detected: ${studentName}`
            );
        }
    );

    socket.on("disconnect", () => {

        const {
            examId,
            studentId,
            studentName,
            isMobile,
            isStudent,
            cameraToken,
        } = socket.data || {};

        if (
            isStudent &&
            examId &&
            studentId &&
            cameraToken
        ) {
            const camKey = `${examId}:${studentId}`;

            // Give the student a few seconds to reconnect
            // (page refresh) before actually stopping the
            // mobile camera — a real disconnect will still
            // fire this after the grace period.
            const timer = setTimeout(() => {
                pendingCameraStops.delete(camKey);
                activeCameraSessions.delete(camKey);
                activeExams.delete(camKey);

                io.to(`exam-${examId}`).emit(
                    "mobile-camera-stop",
                    {
                        examId,
                        studentId,
                        cameraToken,
                    }
                );
            }, 8000);

            pendingCameraStops.set(camKey, timer);
        }

        if (isMobile && examId && studentId) {

            const mobileKey = `${examId}:${studentId}`;

            // Only fire offline if THIS socket is still the
            // current session — an old socket's late disconnect
            // shouldn't override a fresher reconnect.
            if (activeMobileSockets.get(mobileKey) === socket.id) {
                activeMobileSockets.delete(mobileKey);

                io.to(`exam-${examId}`).emit(
                    "camera-status",
                    {
                        studentId,
                        studentName,
                        camType: "mobile",
                        status: "offline",
                        timestamp: Date.now()
                    }
                );

                console.log(
                    `📵 Mobile camera disconnected: ${studentName}`
                );
            }
        }

        console.log("❌ Disconnected:", socket.id);
    });
});

// ============================================================
// START SERVER
// ============================================================
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof multer.MulterError || err.message === 'Images only') {
        return res.status(400).json({ message: 'The uploaded file is invalid or too large.' });
    }
    console.error('Request error:', err.message);
    return res.status(500).json({ message: 'Request could not be completed.' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
});
