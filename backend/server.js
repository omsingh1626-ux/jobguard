// ================================================================
// server.js — JobGuard Backend
// ✅ UPDATED: bcrypt password hashing, JD matching support
// ================================================================

const express    = require('express');
const cors       = require('cors');
const multer     = require('multer');
const mongoose   = require('mongoose');
const rateLimit  = require('express-rate-limit');
const bcrypt     = require('bcrypt');                          // ✅ NEW
const pdfParse   = require('pdf-parse/lib/pdf-parse.js');
console.log('[PDF-PARSE] loaded:', typeof pdfParse);



const app = express();
const PORT = process.env.PORT || 5000;

// ── fetch ────────────────────────────────────────────────────────
const fetchFn = (...args) =>
  import('node-fetch').then(({ default: f }) => f(...args)).catch(() => fetch(...args));

// ── MongoDB ──────────────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/RESUMECHECKER';

mongoose.connect(MONGO_URI)
  .then(() => console.log('[MongoDB] Connected successfully'))
  .catch(err => console.error('[MongoDB] Connection error:', err.message));

// ── Middleware ───────────────────────────────────────────────────
// ✅ UPDATED: CORS restricted to your frontend origin only
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:5500', 'http://localhost:5500'],
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Multer (memory storage — PDF only, max 5MB) ──────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
});

// ── Rate Limiters ────────────────────────────────────────────────
const resumeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Too many resume scans. Please try again in 15 minutes.' },
});

const scamLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { message: 'Too many scam checks. Please try again in 15 minutes.' },
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { message: 'Too many requests. Please try again later.' },
});

app.use(generalLimiter);

// ── Flask NLP Service ────────────────────────────────────────────
const NLP_SERVICE_URL = 'http://127.0.0.1:5001';

// ✅ NEW — Check Flask is running on startup
async function checkFlask() {
  try {
    const r = await fetchFn(`${NLP_SERVICE_URL}/health`, { signal: AbortSignal.timeout(3000) });
    const d = await r.json();
    console.log(`[Flask NLP] ✅ Status: ${d.status} | spaCy: ${d.spacy}`);
  } catch {
    console.warn('[Flask NLP] ⚠️  Not reachable — make sure flask_nlp.py is running!');
  }
}

// ================================================================
// MONGOOSE MODELS
// ================================================================

// Resume scan history
const resumeScanSchema = new mongoose.Schema({
  email:     { type: String, required: true, index: true },
  filename:  { type: String, default: 'resume.pdf' },
  score:     { type: Number, default: 0 },
  field:     { type: String, default: 'General' },
  verdict:   { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});
const ResumeScan = mongoose.model('ResumeScan', resumeScanSchema);

// Scam check history
const scamScanSchema = new mongoose.Schema({
  email:     { type: String, required: true, index: true },
  company:   { type: String, default: 'Unknown' },
  score:     { type: Number, default: 0 },
  riskLevel: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});
const ScamScan = mongoose.model('ScamScan', scamScanSchema);

// Scam reports
const scamReportSchema = new mongoose.Schema({
  reporterEmail: { type: String, default: 'anonymous' },
  companyName:   { type: String, required: true },
  jobUrl:        { type: String, default: '' },
  reason:        { type: String, required: true },
  createdAt:     { type: Date, default: Date.now },
});
const ScamReport = mongoose.model('ScamReport', scamReportSchema);

const contactMessageSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  email:     { type: String, required: true, index: true },
  category:  { type: String, default: 'general' },
  subject:   { type: String, default: 'No Subject' },
  message:   { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);

// ✅ UPDATED: User schema — password is now hashed
const userSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  email:     { type: String, required: true, unique: true, index: true },
  password:  { type: String, required: true },   // stored as bcrypt hash
  phone:     { type: String, default: '' },
  dob:       { type: String, default: '' },
  gender:    { type: String, default: '' },
  location:  { type: String, default: '' },
  bio:       { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});
const User = mongoose.model('User', userSchema);


function mapResumeScanForDashboard(scan) {
  const score = Number(scan.score || 0);
  return {
    id: String(scan._id),
    fileName: scan.filename || 'resume.pdf',
    score,
    keywords: score,
    formatting: score,
    experience: score,
    education: score,
    date: scan.createdAt,
    feedback: scan.verdict || `${scan.field || 'General'} resume scan`,
    field: scan.field || 'General',
  };
}

function mapScamScanForDashboard(scan) {
  const riskScore = Number(scan.score || 0);
  const status = riskScore >= 70 ? 'dangerous' : riskScore >= 35 ? 'suspicious' : 'safe';
  return {
    id: String(scan._id),
    jobTitle: scan.company || 'Job posting',
    company: scan.company || 'Unknown',
    status,
    riskScore,
    redFlags: scan.riskLevel ? [scan.riskLevel] : [],
    date: scan.createdAt,
    url: '',
  };
}

// ================================================================
// ROUTES
// ================================================================

// ── Health check ─────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ status: 'JobGuard backend running', port: PORT });
});

// ================================================================
//  RESUME ANALYSIS — ✅ UPDATED: now passes JD text to Flask
// ================================================================

app.post('/analyze-resume', resumeLimiter, upload.single('resume'), async (req, res) => {
  console.log('[ROUTE HIT] /analyze-resume called');
  try {
    console.log("\n===== Resume Upload Request =====");

    if (!req.file) {
      console.log("[ERROR] No file received");
      return res.status(400).json({ message: "No resume uploaded." });
    }

    console.log("[INFO] File name:", req.file.originalname);
    console.log("[INFO] File size:", req.file.size);
    console.log("[INFO] File type:", req.file.mimetype);

    // ── STEP 1: Extract PDF Text ──────────────────────────────
    let resumeText = "";
    try {
      console.log("[PDF] Starting extraction...");
      const data = await pdfParse(req.file.buffer);
      resumeText = (data.text || "").trim();
      console.log("[PDF] Extracted characters:", resumeText.length);
    } catch (error) {
      console.error("[PDF ERROR] Failed to parse PDF:", error);
      return res.status(400).json({ message: "Failed to read the PDF file." });
    }

    if (resumeText.length < 30) {
      console.log("[PDF WARNING] Not enough text extracted");
      return res.status(400).json({
        message: "This PDF contains little or no readable text. Try another resume."
      });
    }

    // ✅ STEP 2: Get JD text from form data (optional)
    const jdText = (req.body.jd || "").trim();
    if (jdText) {
      console.log("[JD] Job description received, length:", jdText.length);
    }

    // ── STEP 3: Send text + JD to Flask NLP ──────────────────
    console.log("[NLP] Sending text to Flask service...");
    const nlpResult = await callNlpService(resumeText, jdText); // ✅ pass jdText

    if (!nlpResult || nlpResult.error) {
      console.log("[NLP ERROR]", nlpResult?.error);
      return res.status(500).json({ message: nlpResult?.error || "NLP analysis failed." });
    }

    console.log("[SUCCESS] Resume analyzed successfully");
    return res.json(nlpResult);

  } catch (err) {
    console.error("[SERVER ERROR]", err);
    res.status(500).json({ message: "Resume analysis failed." });
  }
});

// ================================================================
// AUTH ROUTES — ✅ UPDATED: bcrypt password hashing
// ================================================================

// ── Register ─────────────────────────────────────────────────────
app.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: 'All fields are required.' });

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ message: 'Please enter a valid email address.' });

    // Password strength check
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(409).json({ message: 'An account with this email already exists.' });

    // ✅ Hash password with bcrypt before saving
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();

    console.log(`[Register] New user: ${email}`);
    return res.status(201).json({ message: '🎉 Account created! Please sign in.', email });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
});

// ── Login ────────────────────────────────────────────────────────
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required.' });

    // Admin shortcut
    if (email === 'admin@jobguard.com' && password === 'admin123') {
      console.log(`[Login] Admin login`);
      return res.json({ user: email, name: 'Admin', token: 'admin-token' });
    }

    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ message: 'Invalid email or password.' });

    // ✅ Compare password with bcrypt hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: 'Invalid email or password.' });

    console.log(`[Login] User logged in: ${email}`);
    return res.json({ user: email, name: user.name, token: `token-${email}` });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Login failed. Please try again.' });
  }
});

// ── Admin Health ─────────────────────────────────────────────────
app.get('/admin/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ================================================================
//  SCAM REPORT
// ================================================================

app.post('/report-scam', async (req, res) => {
  try {
    const { reporterEmail, companyName, jobUrl, reason } = req.body;

    if (!companyName || !reason)
      return res.status(400).json({ message: 'Company name and reason are required.' });

    const report = new ScamReport({ reporterEmail, companyName, jobUrl, reason });
    await report.save();

    console.log(`[Report] Scam reported: ${companyName} by ${reporterEmail}`);
    return res.status(201).json({ message: 'Report submitted successfully. Thank you!' });

  } catch (err) {
    console.error('Report scam error:', err);
    res.status(500).json({ message: 'Could not submit report.' });
  }
});

// ================================================================
//  SCAM DETECTION — forwards to Flask Gemini AI
// ================================================================

app.post('/api/analyze-scam', scamLimiter, async (req, res) => {
  try {
    const { text, url } = req.body;

    if (!text && !url) {
      return res.status(400).json({ message: 'No input provided.' });
    }

    console.log(`[Scam Check] Forwarding to Flask — text length: ${(text||'').length}`);

    const response = await fetchFn(`${NLP_SERVICE_URL}/analyze-scam`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ text: text || '', url: url || '' }),
      signal:  AbortSignal.timeout(120000),  
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `Flask returned ${response.status}`);
    }

    const result = await response.json();
    console.log(`[Scam Check] Score: ${result.score} | Risk: ${result.riskLevel} | Source: ${result.source}`);
    return res.json(result);

  } catch (err) {
    console.error('[Scam Check Error]', err.message);
   return res.json({
  score: 50,
  riskLevel: 'MODERATE RISK',
  source: 'fallback',
  message: 'Backend AI analysis failed. Using fallback mode.',
  flags: [{
    severity: 'moderate',
    category: 'Process',
    label: 'Backend timeout or failure',
    detail: err.message,
    weight: 10
  }],
  catScores: [
    { name: 'Financial', score: 0 },
    { name: 'Communication', score: 0 },
    { name: 'Urgency', score: 0 },
    { name: 'Process', score: 50 },
    { name: 'Certification', score: 0 },
    { name: 'Language', score: 0 },
    { name: 'Identity', score: 0 },
    { name: 'Scheme', score: 0 }
  ],
  verdict: [{
    type: 'warn',
    icon: 'triangle-exclamation',
    text: 'Manual verification required — backend unavailable'
  }],
  isScam: false,
  confidence: 'Low'
});
  }
});

// ================================================================
//  PROFILE — Save scan
// ================================================================

app.post('/profile/increment-scan', async (req, res) => {
  try {
    const { email, scanType, data } = req.body;
    if (!email) return res.status(400).json({ message: 'Email required.' });

    if (scanType === 'resume') {
      const scan = new ResumeScan({
        email,
        filename: data?.filename || 'resume.pdf',
        score:    data?.score    || 0,
        field:    data?.field    || 'General',
        verdict:  data?.verdict  || '',
      });
      await scan.save();
    } else if (scanType === 'scam') {
      const scan = new ScamScan({
        email,
        company:   data?.company   || 'Unknown',
        score:     data?.score     || 0,
        riskLevel: data?.riskLevel || '',
      });
      await scan.save();
    }

    return res.json({ message: 'Scan saved successfully.' });

  } catch (err) {
    console.error('Save scan error:', err);
    res.status(500).json({ message: 'Could not save scan.' });
  }
});

// ── Get resume scan history ───────────────────────────────────────
app.get('/profile/scans', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ message: 'Email required.' });

    const resumeScans = await ResumeScan.find({ email }).sort({ createdAt: -1 }).limit(20);
    const scamScans   = await ScamScan.find({ email }).sort({ createdAt: -1 }).limit(20);

    return res.json({ resumeScans, scamScans });

  } catch (err) {
    console.error('Get scans error:', err);
    res.status(500).json({ message: 'Could not fetch scans.' });
  }
});


// ================================================================
// PROFILE + DASHBOARD DATA
// ================================================================

app.get('/profile/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const user = await User.findOne({ email }).lean();
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const resumeScans = await ResumeScan.find({ email }).sort({ createdAt: -1 }).lean();
    const scamScans = await ScamScan.find({ email }).sort({ createdAt: -1 }).lean();

    return res.json({
      name: user.name || 'User',
      email: user.email,
      phone: user.phone || '',
      dob: user.dob || '',
      gender: user.gender || '',
      location: user.location || '',
      bio: user.bio || '',
      resumeScans: resumeScans.length,
      scamChecks: scamScans.length,
      resumeScanHistory: resumeScans.map(scan => ({
        id: String(scan._id),
        filename: scan.filename || 'resume.pdf',
        score: scan.score || 0,
        field: scan.field || 'General',
        verdict: scan.verdict || '',
        date: scan.createdAt,
      })),
      scamScanHistory: scamScans.map(scan => ({
        id: String(scan._id),
        company: scan.company || 'Unknown',
        score: scan.score || 0,
        riskLevel: scan.riskLevel || '',
        date: scan.createdAt,
      })),
      createdAt: user.createdAt || null,
    });
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ message: 'Could not fetch profile.' });
  }
});

app.put('/profile/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const { name, phone, dob, gender, location, bio } = req.body;

    const user = await User.findOneAndUpdate(
      { email },
      {
        ...(name !== undefined ? { name } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(dob !== undefined ? { dob } : {}),
        ...(gender !== undefined ? { gender } : {}),
        ...(location !== undefined ? { location } : {}),
        ...(bio !== undefined ? { bio } : {}),
      },
      { new: true }
    ).lean();

    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.json({ message: 'Profile updated successfully.', user });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ message: 'Could not update profile.' });
  }
});

app.delete('/profile/:email', async (req, res) => {
  try {
    const { email } = req.params;
    await Promise.all([
      User.deleteOne({ email }),
      ResumeScan.deleteMany({ email }),
      ScamScan.deleteMany({ email }),
      ScamReport.deleteMany({ reporterEmail: email }),
      ContactMessage.deleteMany({ email }),
    ]);
    return res.json({ message: 'Account deleted successfully.' });
  } catch (err) {
    console.error('Delete profile error:', err);
    return res.status(500).json({ message: 'Could not delete profile.' });
  }
});

app.post('/reset-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) return res.status(400).json({ message: 'Email and new password are required.' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updated = await User.findOneAndUpdate({ email }, { password: hashedPassword }, { new: true });
    if (!updated) return res.status(404).json({ message: 'User not found.' });

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ message: 'Could not update password.' });
  }
});

app.get('/dashboard/resume-history', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ message: 'Email required.' });
    const data = await ResumeScan.find({ email }).sort({ createdAt: -1 }).lean();
    return res.json({ data: data.map(mapResumeScanForDashboard) });
  } catch (err) {
    console.error('Dashboard resume history error:', err);
    return res.status(500).json({ message: 'Could not fetch resume history.' });
  }
});

app.get('/dashboard/scam-history', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ message: 'Email required.' });
    const data = await ScamScan.find({ email }).sort({ createdAt: -1 }).lean();
    return res.json({ data: data.map(mapScamScanForDashboard) });
  } catch (err) {
    console.error('Dashboard scam history error:', err);
    return res.status(500).json({ message: 'Could not fetch scam history.' });
  }
});

app.delete('/dashboard/resume/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.query;
    await ResumeScan.deleteOne({ _id: id, ...(email ? { email } : {}) });
    return res.json({ message: 'Resume history deleted.' });
  } catch (err) {
    console.error('Delete dashboard resume error:', err);
    return res.status(500).json({ message: 'Could not delete resume history.' });
  }
});

app.delete('/dashboard/scam/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.query;
    await ScamScan.deleteOne({ _id: id, ...(email ? { email } : {}) });
    return res.json({ message: 'Scam history deleted.' });
  } catch (err) {
    console.error('Delete dashboard scam error:', err);
    return res.status(500).json({ message: 'Could not delete scam history.' });
  }
});

// ================================================================
// HELPER — Call Flask NLP Service — ✅ UPDATED: accepts jd param
// ================================================================

async function callNlpService(text, jd = '') {
  try {
    const response = await fetchFn(`${NLP_SERVICE_URL}/analyze`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ text, jd }),  // ✅ send jd to Flask
      signal:  AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `NLP service returned ${response.status}`);
    }

    return await response.json();

  } catch (err) {
    if (err.name === 'TimeoutError') {
      console.error('[NLP] Request timed out');
      return { error: 'NLP service timed out. Please try again.' };
    }
    console.error('[NLP] callNlpService error:', err.message);
    return { error: 'Could not reach NLP service. Is flask_nlp.py running?' };
  }
}

// ================================================================
// CONTACT FORM ROUTE
// ================================================================



app.post('/contact', async (req, res) => {
  try {
    console.log('[CONTACT ROUTE HIT]');
    console.log('BODY =', req.body);

    const { name, email, category, subject, message } = req.body;

    if (!name || !email || !message) {
      console.log('[CONTACT ERROR] Missing required fields');
      return res.status(400).json({ message: 'Name, email, and message are required.' });
    }

    const newMessage = new ContactMessage({
      name,
      email,
      category: category || 'general',
      subject: subject || 'No Subject',
      message,
    });

    console.log('[CONTACT] Saving to MongoDB...');
    await newMessage.save();
    console.log('[CONTACT] Saved successfully');

    return res.json({
      success: true,
      message: 'Message received successfully!',
    });
  } catch (err) {
    console.error('[CONTACT SAVE ERROR]', err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// ── Global error handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[MIDDLEWARE ERROR]', err.message);
  res.status(500).json({ message: err.message });
});

// ================================================================
// START SERVER
// ================================================================

app.listen(PORT, async () => {
  console.log(`\n[JobGuard] Server running → http://localhost:${PORT}`);
  console.log(`[JobGuard] Flask NLP expected → ${NLP_SERVICE_URL}`);
  console.log(`[JobGuard] MongoDB → ${MONGO_URI}\n`);
  await checkFlask(); // ✅ Check Flask on startup
});