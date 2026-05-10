import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import archiver from 'archiver';
import PDFDocument from 'pdfkit';
import cors from 'cors';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = 'super_secret_for_academic_project';
const DB_PATH = path.join(__dirname, 'database.sqlite');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Ensure uploads dir exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Initialize DB schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT
  );
  
  CREATE TABLE IF NOT EXISTS agents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    centre TEXT,
    matricule TEXT UNIQUE,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS dossiers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    demandeur_id INTEGER,
    type_acte TEXT,
    date_soumission DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut TEXT DEFAULT 'en_attente',
    piece_justificative TEXT,
    priorite INTEGER DEFAULT 0,
    nom_concerne TEXT,
    prenom_concerne TEXT,
    date_evenement DATE,
    lieu_evenement TEXT,
    FOREIGN KEY(demandeur_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS commentaires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dossier_id INTEGER,
    auteur_id INTEGER,
    contenu TEXT,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(dossier_id) REFERENCES dossiers(id),
    FOREIGN KEY(auteur_id) REFERENCES users(id)
  );
`);

// Insert default users if none
const stmt = db.prepare('SELECT count(*) as count FROM users');
const { count } = stmt.get() as { count: number };
if (count === 0) {
  const insertUser = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)');
  const infoAgent = insertUser.run('agent1', 'password', 'agent');
  const infoCitoyen = insertUser.run('citoyen1', 'password', 'citoyen');
  
  db.prepare('INSERT INTO agents (user_id, centre, matricule) VALUES (?, ?, ?)').run(infoAgent.lastInsertRowid, 'Centre Ville', 'MATR-AGENT-001');
}

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

const upload = multer({ dest: UPLOADS_DIR });

// --- AUTH MIDDLEWARE ---
const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  } else {
    res.sendStatus(401);
  }
};

// --- API ENDPOINTS ---

// Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password) as any;
  if (user) {
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, role: user.role, id: user.id });
  } else {
    res.status(401).json({ error: 'Identifiants invalides / Invalid credentials' });
  }
});

// Create Dossier
app.post('/api/dossiers', authenticate, upload.single('piece_justificative'), (req: any, res: any) => {
  if (req.user.role !== 'citoyen') return res.status(403).json({ error: 'Seuls les citoyens peuvent soumettre.' });
  
  const { type_acte, nom_concerne, prenom_concerne, date_evenement, lieu_evenement, priorite } = req.body;
  const piece_justificative = req.file ? req.file.filename : null;
  const prioriteInt = priorite === 'true' ? 1 : 0;

  const insert = db.prepare(`
    INSERT INTO dossiers (demandeur_id, type_acte, piece_justificative, priorite, nom_concerne, prenom_concerne, date_evenement, lieu_evenement)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = insert.run(req.user.id, type_acte, piece_justificative, prioriteInt, nom_concerne, prenom_concerne, date_evenement, lieu_evenement);
  
  res.json({ id: result.lastInsertRowid });
});

// Get Dossiers
app.get('/api/dossiers', authenticate, (req: any, res: any) => {
  const { page = 1, limit = 10, search = '', statut = '' } = req.query;
  const offset = (Number(page) - 1) * Number(limit);
  
  let query = 'SELECT d.*, u.username as demandeur_nom FROM dossiers d JOIN users u ON d.demandeur_id = u.id WHERE 1=1';
  const params: any[] = [];
  
  if (req.user.role === 'citoyen') {
    query += ' AND d.demandeur_id = ?';
    params.push(req.user.id);
  }
  
  if (statut) {
    query += ' AND d.statut = ?';
    params.push(statut);
  }
  
  if (search) {
    query += ' AND (d.id LIKE ? OR d.nom_concerne LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  
  query += ' ORDER BY d.priorite DESC, d.date_soumission DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), offset);
  
  const dossiers = db.prepare(query).all(...params);
  
  // Get total count for pagination
  let countQuery = 'SELECT COUNT(*) as total FROM dossiers d JOIN users u ON d.demandeur_id = u.id WHERE 1=1';
  const countParams: any[] = [];
  
  if (req.user.role === 'citoyen') {
    countQuery += ' AND d.demandeur_id = ?';
    countParams.push(req.user.id);
  }
  if (statut) {
    countQuery += ' AND d.statut = ?';
    countParams.push(statut);
  }
  if (search) {
    countQuery += ' AND (d.id LIKE ? OR d.nom_concerne LIKE ?)';
    countParams.push(`%${search}%`, `%${search}%`);
  }
  
  const { total } = db.prepare(countQuery).get(...countParams) as { total: number };
  
  res.json({ dossiers, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// Get Single Dossier
app.get('/api/dossiers/:id', authenticate, (req: any, res: any) => {
  const dossier = db.prepare('SELECT d.*, u.username as demandeur_nom FROM dossiers d JOIN users u ON d.demandeur_id = u.id WHERE d.id = ?').get(req.params.id) as any;
  if (!dossier) return res.status(404).json({ error: 'Non trouvé' });
  
  if (req.user.role === 'citoyen' && dossier.demandeur_id !== req.user.id) {
    return res.status(403).json({ error: 'Accès refusé' });
  }
  
  const commentaires = db.prepare('SELECT c.*, u.username as auteur_nom, u.role as auteur_role FROM commentaires c JOIN users u ON c.auteur_id = u.id WHERE c.dossier_id = ? ORDER BY c.date_creation ASC').all(dossier.id);
  dossier.commentaires = commentaires;
  
  res.json(dossier);
});

// Update Statut
app.post('/api/dossiers/:id/statut', authenticate, (req: any, res: any) => {
  if (req.user.role !== 'agent') return res.status(403).json({ error: 'Seuls les agents peuvent changer le statut.' });
  const { statut } = req.body;
  db.prepare('UPDATE dossiers SET statut = ? WHERE id = ?').run(statut, req.params.id);
  res.json({ success: true });
});

// Add Comment
app.post('/api/dossiers/:id/commentaires', authenticate, (req: any, res: any) => {
  const { contenu } = req.body;
  db.prepare('INSERT INTO commentaires (dossier_id, auteur_id, contenu) VALUES (?, ?, ?)').run(req.params.id, req.user.id, contenu);
  res.json({ success: true });
});

// Generate PDF (WeasyPrint equivalent using pdfkit)
app.get('/api/dossiers/:id/pdf', authenticate, (req: any, res: any) => {
  if (req.user.role !== 'agent') return res.status(403).send('Accès refusé');
  
  const dossier = db.prepare('SELECT d.*, u.username as demandeur_nom FROM dossiers d JOIN users u ON d.demandeur_id = u.id WHERE d.id = ?').get(req.params.id) as any;
  if (!dossier) return res.status(404).send('Non trouvé');

  const doc = new PDFDocument();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Extrait_${dossier.id}.pdf"`);
  doc.pipe(res);

  doc.fontSize(25).text('RÉPUBLIQUE IMAGINAIRE', { align: 'center' });
  doc.fontSize(16).text("MINISTÈRE DE L'ÉTAT CIVIL", { align: 'center' });
  doc.moveDown();
  
  doc.fontSize(20).text(`EXTRAIT D'ACTE DE ${dossier.type_acte.toUpperCase()}`, { align: 'center', underline: true });
  doc.moveDown();
  
  doc.fontSize(14).text(`Dossier N° : ${dossier.id}`);
  doc.text(`Demandeur : ${dossier.demandeur_nom}`);
  doc.text(`Date de délivrance : ${new Date().toLocaleDateString()}`);
  doc.moveDown();
  
  doc.text('------------------------------------------------------------');
  doc.moveDown();
  
  doc.fontSize(16).text('Informations Concernées :');
  doc.moveDown(0.5);
  doc.fontSize(14).text(`Nom : ${dossier.nom_concerne}`);
  doc.text(`Prénom : ${dossier.prenom_concerne}`);
  doc.text(`Date de l'événement : ${dossier.date_evenement}`);
  doc.text(`Lieu de l'événement : ${dossier.lieu_evenement}`);
  
  doc.moveDown(2);
  doc.text("Officier d'état civil validateur :", { align: 'right' });
  doc.text(req.user.username, { align: 'right' });
  
  doc.end();
});

// Download Django Zip
app.get('/api/download-django', (req, res) => {
  const archive = archiver('zip', { zlib: { level: 9 } });
  res.attachment('django_e_civil_project.zip');
  archive.pipe(res);
  archive.directory(path.join(__dirname, 'django_academic_project'), false);
  archive.finalize();
});

// Stats for agent notifications (polling)
app.get('/api/notifications', authenticate, (req: any, res: any) => {
  if (req.user.role === 'agent') {
    const info = db.prepare('SELECT COUNT(*) as count FROM dossiers WHERE statut = "en_attente"').get() as {count: number};
    res.json({ pending: info.count });
  } else {
    res.json({ pending: 0 }); // Citizens could get their specific notifications here if extended
  }
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
