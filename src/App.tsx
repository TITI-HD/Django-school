import { useState, createContext, useContext, useEffect, FormEvent } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, Link } from 'react-router-dom';
import { LogOut, FileText, Bell, Search, Sun, Moon, AlertTriangle, MessageSquare, Download, CheckCircle, XCircle, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- CONTEXT: Auth & i18n & Theme ---
const AuthContext = createContext<any>(null);
const LangContext = createContext<any>(null);

const translations: any = {
  fr: {
    login: 'Connexion',
    username: "Nom d'utilisateur",
    password: 'Mot de passe',
    citoyen: 'Citoyen',
    agent: "Agent d'état civil",
    logout: 'Se déconnecter',
    my_dossiers: 'Mes Dossiers',
    new_dossier: 'Nouvelle Demande',
    dashboard: 'Tableau de bord',
    status_en_attente: 'En attente',
    status_en_cours: 'En cours',
    status_valide: 'Validé',
    status_rejete: 'Rejeté',
    search: 'Rechercher un dossier...',
    priority: 'Dossier Urgent',
    generate_pdf: 'Générer PDF',
    type_acte: "Type d'acte",
    comments: 'Commentaires',
    download_django: 'Télécharger le code Django (Projet Académique)',
    nom: 'Nom concerné',
    prenom: 'Prénom concerné',
    date_evenement: "Date de l'événement",
    lieu: "Lieu de l'événement",
    submit: 'Soumettre',
    actions: 'Actions',
    date: 'Date de soumission'
  },
  en: {
    login: 'Login',
    username: 'Username',
    password: 'Password',
    citoyen: 'Citizen',
    agent: 'Civil Registry Agent',
    logout: 'Logout',
    my_dossiers: 'My Requests',
    new_dossier: 'New Request',
    dashboard: 'Dashboard',
    status_en_attente: 'Pending',
    status_en_cours: 'In Progress',
    status_valide: 'Validated',
    status_rejete: 'Rejected',
    search: 'Search a request...',
    priority: 'Urgent Request',
    generate_pdf: 'Generate PDF',
    type_acte: 'Certificate Type',
    comments: 'Comments',
    download_django: 'Download Django Code (Academic)',
    nom: 'Target Last Name',
    prenom: 'Target First Name',
    date_evenement: 'Event Date',
    lieu: 'Event Location',
    submit: 'Submit',
    actions: 'Actions',
    date: 'Submission Date'
  }
};

function useT(key: string) {
  const { lang } = useContext(LangContext);
  return translations[lang][key] || key;
}

// --- COMPONENTS ---

// 1. Layout & Header
function Layout({ children }: { children: React.ReactNode }) {
  const { user, setUser } = useContext(AuthContext);
  const { lang, setLang } = useContext(LangContext);
  const [theme, setTheme] = useState('light');
  const [pendingNotifs, setPendingNotifs] = useState(0);

  useEffect(() => {
    document.documentElement.className = theme;
  }, [theme]);

  // Notifications polling for agents
  useEffect(() => {
    if (user?.role === 'agent') {
      const fetchNotifs = () => {
        fetch('/api/notifications', {
          headers: { Authorization: `Bearer ${user.token}` }
        }).then(r => r.json()).then(data => setPendingNotifs(data.pending)).catch(console.error);
      };
      fetchNotifs();
      const int = setInterval(fetchNotifs, 10000);
      return () => clearInterval(int);
    }
  }, [user]);

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-slate-200 font-sans transition-colors duration-200">
      <header className="h-20 bg-[#0F0F0F] shadow-sm border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center space-x-4">
              <Link to="/" className="flex items-center text-xl font-semibold tracking-tight text-white">
                <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white italic mr-3">EC</div>
                Etat Civil <span className="text-blue-500 font-light ml-2">Pro</span>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center bg-[#181818] rounded-full p-1 border border-slate-800 text-[10px] uppercase font-bold tracking-widest">
                <button onClick={() => setLang('fr')} className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${lang === 'fr' ? 'bg-slate-700 text-white' : 'text-slate-500'}`}>FR</button>
                <button onClick={() => setLang('en')} className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${lang === 'en' ? 'bg-slate-700 text-white' : 'text-slate-500'}`}>EN</button>
              </div>
              
              {user && (
                <>
                  {user.role === 'agent' && (
                    <div className="relative p-2 text-slate-400 hover:text-white cursor-pointer">
                      <Bell className="w-5 h-5" />
                      {pendingNotifs > 0 && (
                        <div className="w-2 h-2 bg-red-500 rounded-full absolute top-1 right-1 animate-pulse"></div>
                      )}
                    </div>
                  )}
                  <div className="flex items-center space-x-3 pl-4">
                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold">{user.username.substring(0, 2).toUpperCase()}</div>
                    <div className="flex-col hidden sm:flex">
                      <span className="text-sm font-medium text-white">{user.username}</span>
                      <span className="text-xs text-slate-500">{user.role === 'citoyen' ? useT('citoyen') : useT('agent')}</span>
                    </div>
                    <button onClick={() => setUser(null)} className="p-2 text-red-500 hover:bg-red-500/10 rounded-full ml-2">
                      <LogOut className="w-5 h-5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero warning for Academic project delivery */}
      <div className="bg-indigo-600 text-white px-4 py-3 flex justify-between items-center shadow-md">
        <p className="text-sm font-medium">Projet Académique Python/Django : L'architecture et le code demandés (models, views, urls) ont été générés. Téléchargez-les ci-contre pour votre rapport.</p>
        <a href="/api/download-django" download className="flex items-center px-4 py-2 bg-white text-indigo-600 text-sm font-bold rounded-md hover:bg-indigo-50 transition">
          <Download className="w-4 h-4 mr-2" />
          {useT('download_django')}
        </a>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {children}
      </main>
    </div>
  );
}

// 2. Login Page
function Login() {
  const [username, setUsername] = useState('citoyen1');
  const [password, setPassword] = useState('password');
  const [error, setError] = useState('');
  const { setUser } = useContext(AuthContext);
  const t = (key: string) => translations.fr[key]; // force fr or en

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        setUser({ username, token: data.token, role: data.role, id: data.id });
      } else {
        setError(data.error);
      }
    } catch {
      setError('Erreur de connexion');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 bg-[#141414] border border-slate-800 p-8 rounded-xl shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-center text-white">Connexion / Login</h2>
      
      <div className="mb-6 p-4 bg-blue-600/10 text-blue-400 rounded-lg text-sm border border-blue-600/20 shadow-lg shadow-blue-900/10">
        <p className="font-semibold mb-1">Comptes de test (mot de passe: password):</p>
        <ul className="list-disc pl-5">
          <li>citoyen1 (Citoyen)</li>
          <li>agent1 (Agent)</li>
        </ul>
      </div>

      {error && <div className="mb-4 text-red-500 text-sm font-medium">{error}</div>}
      
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1 text-slate-400">Nom d'utilisateur</label>
          <input className="w-full px-4 py-2 bg-[#181818] border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-blue-600 text-slate-200" value={username} onChange={e => setUsername(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-slate-400">Mot de passe</label>
          <input type="password" className="w-full px-4 py-2 bg-[#181818] border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-blue-600 text-slate-200" value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        <button className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-lg shadow-xl shadow-blue-900/20 hover:bg-blue-500 transition">Se connecter</button>
      </form>
    </div>
  );
}

// 3. Status Badge Component
function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'en_attente': return <span className="px-2 py-1 bg-slate-800 rounded text-[11px] w-max flex items-center">En attente</span>;
    case 'en_cours': return <span className="px-2 py-1 bg-blue-600/20 text-blue-400 rounded text-[11px] w-max flex items-center">En cours</span>;
    case 'valide': return <span className="px-2 py-1 bg-emerald-500/10 text-emerald-500 rounded text-[11px] w-max flex items-center">Validé</span>;
    case 'rejete': return <span className="px-2 py-1 bg-red-500/10 text-red-500 rounded text-[11px] w-max flex items-center">Rejeté</span>;
    default: return null;
  }
}

// 4. Dashboard Listing
function Dashboard() {
  const { user } = useContext(AuthContext);
  const t = useT;
  const navigate = useNavigate();
  
  const [dossiers, setDossiers] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statutFilter, setStatutFilter] = useState('');
  const [search, setSearch] = useState('');

  const fetchDossiers = async () => {
    const res = await fetch(`/api/dossiers?page=${page}&limit=10&statut=${statutFilter}&search=${search}`, {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    if (res.ok) {
      const data = await res.json();
      setDossiers(data.dossiers);
      setTotalPages(data.pages);
      setPage(data.page);
    }
  };

  useEffect(() => {
    fetchDossiers();
  }, [page, statutFilter, search]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-3xl font-light text-white tracking-tight">
          {user.role === 'citoyen' ? t('my_dossiers') : t('dashboard')}
        </h1>
        {user.role === 'citoyen' && (
          <Link to="/new" className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-500 transition shadow-xl shadow-blue-900/20">
            + {t('new_dossier')}
          </Link>
        )}
      </div>

      <div className="bg-[#141414] border border-slate-800 p-4 rounded-xl flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5 flex items-center justify-center"><Search className="w-4 h-4"/></span>
          <input 
            placeholder={t('search')} 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#181818] border border-slate-800 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-600 text-slate-200"
          />
        </div>
        <select 
          value={statutFilter} 
          onChange={e => setStatutFilter(e.target.value)}
          className="bg-[#181818] border border-slate-800 rounded-full py-2 px-4 text-sm focus:outline-none focus:border-blue-600 text-slate-200 w-full sm:w-auto"
        >
          <option value="">Tous les statuts</option>
          <option value="en_attente">{t('status_en_attente')}</option>
          <option value="en_cours">{t('status_en_cours')}</option>
          <option value="valide">{t('status_valide')}</option>
          <option value="rejete">{t('status_rejete')}</option>
        </select>
      </div>

      <div className="bg-[#141414] border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-500 uppercase text-[10px] tracking-widest border-b border-slate-800">
            <tr className="bg-[#141414]">
              <th className="px-6 py-3">ID</th>
              <th className="px-6 py-3">{t('type_acte')}</th>
              <th className="px-6 py-3">{t('nom')}</th>
              <th className="px-6 py-3">Statut</th>
              <th className="px-6 py-3">{t('date')}</th>
              {user.role === 'agent' && <th className="px-6 py-3">Demandeur</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {dossiers.map((d, i) => (
              <motion.tr 
                key={d.id} 
                whileHover={{ backgroundColor: 'rgba(59, 130, 246, 0.05)' }}
                onClick={() => navigate(`/dossier/${d.id}`)}
                className={`cursor-pointer transition-colors ${i % 2 === 1 ? 'bg-[#181818]' : ''}`}
              >
                <td className="px-6 py-4 font-mono text-xs text-slate-400">
                  #{d.id}
                  {d.priorite === 1 && <span className="text-[10px] font-bold text-amber-500 uppercase flex items-center gap-1 ml-2 inline-flex">Urgente</span>}
                </td>
                <td className="px-6 py-4 text-slate-400 capitalize">{d.type_acte}</td>
                <td className="px-6 py-4 font-medium text-slate-200">{d.nom_concerne} {d.prenom_concerne}</td>
                <td className="px-6 py-4"><StatusBadge status={d.statut} /></td>
                <td className="px-6 py-4 text-slate-400">{new Date(d.date_soumission).toLocaleDateString()}</td>
                {user.role === 'agent' && <td className="px-6 py-4 font-medium text-slate-200">{d.demandeur_nom}</td>}
              </motion.tr>
            ))}
          </tbody>
        </table>
        
        {/* Pagination */}
        <div className="px-6 py-4 border-t border-slate-800 flex justify-between items-center bg-[#1A1A1A]">
          <span className="text-xs text-slate-500">Page {page} / {totalPages || 1}</span>
          <div className="space-x-2">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-4 py-2 border border-slate-700 rounded-md disabled:opacity-50 bg-[#181818] hover:bg-slate-800 text-xs text-white">Précédent</button>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 border border-slate-700 rounded-md disabled:opacity-50 bg-[#181818] hover:bg-slate-800 text-xs text-white">Suivant</button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// 5. New Dossier
function NewDossier() {
  const { user } = useContext(AuthContext);
  const t = useT;
  const navigate = useNavigate();
  
  const handleSubmit = async (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const res = await fetch('/api/dossiers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user.token}` },
      body: formData
    });
    if (res.ok) navigate('/');
  };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-extrabold mb-8">{t('new_dossier')}</h1>
      
      <form onSubmit={handleSubmit} className="bg-[#141414] border border-slate-800 p-8 rounded-xl space-y-6">
        <div>
          <label className="block text-sm font-semibold mb-2 text-slate-400">{t('type_acte')}</label>
          <select name="type_acte" className="w-full px-4 py-3 bg-[#181818] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600">
            <option value="naissance">Naissance</option>
            <option value="mariage">Mariage</option>
            <option value="deces">Décès</option>
          </select>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-400">{t('nom')}</label>
            <input name="nom_concerne" required className="w-full px-4 py-3 bg-[#181818] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-400">{t('prenom')}</label>
            <input name="prenom_concerne" required className="w-full px-4 py-3 bg-[#181818] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-400">{t('date_evenement')}</label>
            <input type="date" name="date_evenement" required className="w-full px-4 py-3 bg-[#181818] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 [color-scheme:dark]" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-400">{t('lieu')}</label>
            <input name="lieu_evenement" required className="w-full px-4 py-3 bg-[#181818] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-slate-400">Pièce justificative (PDF, Image)</label>
          <input type="file" name="piece_justificative" required className="w-full px-4 py-3 bg-[#181818] border border-slate-800 rounded-lg text-slate-200 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-600/20 file:text-blue-400 hover:file:bg-blue-600/30" />
        </div>

        <div className="flex items-center">
          <input type="checkbox" name="priorite" value="true" className="w-4 h-4 bg-[#181818] border-slate-800 rounded accent-amber-500" />
          <label className="ml-2 block text-sm font-semibold text-slate-200">{t('priority')} <span className="text-amber-500 font-bold uppercase text-[10px] ml-2">(Traitement prioritaire)</span></label>
        </div>

        <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold shadow-xl shadow-blue-900/20 hover:bg-blue-500 mt-4">{t('submit')}</button>
      </form>
    </motion.div>
  );
}

// 6. Dossier Detail View
function DossierDetail() {
  const { user } = useContext(AuthContext);
  const t = useT;
  const navigate = useNavigate();
  const id = window.location.pathname.split('/').pop();
  
  const [dossier, setDossier] = useState<any>(null);
  const [newComment, setNewComment] = useState('');

  const fetchDossier = async () => {
    const res = await fetch(`/api/dossiers/${id}`, { headers: { Authorization: `Bearer ${user.token}` } });
    if (res.ok) setDossier(await res.json());
  };

  useEffect(() => { fetchDossier(); }, [id]);

  const updateStatut = async (statut: string) => {
    await fetch(`/api/dossiers/${id}/statut`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ statut })
    });
    fetchDossier();
    
    // Simulate email to citizen
    alert(`SYSTEM: Simulation d'email envoyé au citoyen pour le passage au statut "${statut}"`);
  };

  const addComment = async (e: any) => {
    e.preventDefault();
    await fetch(`/api/dossiers/${id}/commentaires`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ contenu: newComment })
    });
    setNewComment('');
    fetchDossier();
  };

  if (!dossier) return <div className="text-center py-20">Chargement...</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-start bg-[#141414] border border-slate-800 p-6 rounded-xl">
        <div>
          <h3 className="text-xs text-slate-500 uppercase tracking-widest font-bold">Détail du dossier</h3>
          <h1 className="text-2xl font-serif italic text-white mt-1">
            #{dossier.id}
            {dossier.priorite === 1 && <span className="text-[10px] font-bold text-amber-500 uppercase flex items-center gap-1 ml-3 inline-flex">Urgente</span>}
          </h1>
          <p className="text-slate-500 mt-2 capitalize text-sm">{dossier.type_acte} <span className="mx-2">•</span> Demandeur : <span className="text-slate-200">{dossier.demandeur_nom}</span></p>
        </div>
        <div className="flex flex-col items-end space-y-4">
          <StatusBadge status={dossier.statut} />
          {user.role === 'agent' && dossier.statut === 'valide' && (
            <a href={`/api/dossiers/${dossier.id}/pdf`} download className="flex items-center bg-blue-600/20 text-blue-400 px-4 py-2 rounded-lg font-medium hover:bg-blue-600/30 transition text-xs border border-blue-600/30">
              <Download className="w-4 h-4 mr-2" /> {t('generate_pdf')}
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#141414] border border-slate-800 p-6 rounded-xl flex flex-col">
            <h2 className="text-xs text-slate-500 uppercase tracking-widest font-bold mb-4 border-b border-slate-800 pb-2">Informations Concernées</h2>
            <div className="grid grid-cols-2 gap-4 flex-1">
              <div>
                <p className="text-sm text-slate-500">{t('nom')}</p>
                <p className="font-semibold text-slate-200">{dossier.nom_concerne}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('prenom')}</p>
                <p className="font-semibold text-slate-200">{dossier.prenom_concerne}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('date_evenement')}</p>
                <p className="font-semibold text-slate-200">{dossier.date_evenement}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('lieu')}</p>
                <p className="font-semibold text-slate-200">{dossier.lieu_evenement}</p>
              </div>
            </div>
            {dossier.piece_justificative && (
              <div className="mt-6 pt-4 border-t border-slate-800">
                <p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-2">Pièce Jointe</p>
                <div className="p-3 bg-[#1A1A1A] border border-slate-800 rounded flex justify-between items-center">
                  <span className="text-xs text-slate-200">Document joint</span>
                  <a href={`/uploads/${dossier.piece_justificative}`} target="_blank" className="text-[10px] text-blue-500 underline cursor-pointer uppercase font-bold">
                    Voir
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#141414] border border-slate-800 p-6 rounded-xl">
            <h2 className="text-xs text-slate-500 uppercase tracking-widest font-bold mb-4 border-b border-slate-800 pb-2 flex items-center"><MessageSquare className="w-4 h-4 mr-2"/> {t('comments')} ({dossier.commentaires?.length || 0})</h2>
            <div className="space-y-4 max-h-96 overflow-y-auto pr-2 mb-6">
              {dossier.commentaires?.map((c: any) => (
                <div key={c.id} className={`p-4 rounded-lg bg-[#181818] border border-slate-800`}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-sm text-slate-200">{c.auteur_nom} <span className="font-normal text-slate-500">({c.auteur_role})</span></span>
                    <span className="text-[10px] text-slate-500 uppercase">{new Date(c.date_creation).toLocaleString()}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-400">{c.contenu}</p>
                </div>
              ))}
            </div>
            <form onSubmit={addComment} className="flex gap-2">
              <input value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Ajouter un commentaire..." required className="flex-1 px-4 py-2 bg-[#181818] border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-blue-600 text-slate-200" />
              <button type="submit" className="bg-blue-600/20 text-blue-400 border border-blue-600/30 px-6 font-bold rounded-lg hover:bg-blue-600/30 transition text-sm">Envoyer</button>
            </form>
          </div>
        </div>

        {user.role === 'agent' && (
          <div className="space-y-6">
            <div className="bg-[#141414] border border-slate-800 p-6 rounded-xl flex flex-col">
              <h2 className="text-xs text-slate-500 uppercase tracking-widest font-bold mb-4 border-b border-slate-800 pb-2">Actions Agent</h2>
              <div className="space-y-3 flex-1 flex flex-col gap-3">
                <button onClick={() => updateStatut('en_cours')} className="w-full py-3 bg-[#181818] border border-slate-800 text-slate-300 rounded-lg font-medium hover:bg-slate-800 text-sm">Passer "En cours"</button>
                <button onClick={() => updateStatut('valide')} className="w-full py-3 bg-slate-800 text-slate-200 rounded-lg font-medium hover:bg-slate-700 text-sm">Valider le dossier</button>
                <div className="flex-1"></div>
                <button onClick={() => updateStatut('rejete')} className="w-full py-2 text-red-500 text-xs font-medium hover:bg-red-500/10 rounded transition-colors mt-4">Rejeter la demande</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// --- App Entry ---
export default function App() {
  const [user, setUser] = useState<{username: string, token: string, role: string, id: number} | null>(null);
  const [lang, setLang] = useState('fr');

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      <LangContext.Provider value={{ lang, setLang }}>
        <BrowserRouter>
          {!user ? (
            <div className="min-h-screen bg-[#0A0A0A] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
              <div className="sm:mx-auto sm:w-full sm:max-w-md mb-8 text-center">
                <h1 className="text-3xl font-extrabold text-blue-600 text-center flex items-center justify-center">
                  <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white italic mr-3 text-lg">EC</div>
                  <span className="text-white">Etat Civil</span> <span className="text-blue-500 font-light ml-2">Pro</span>
                </h1>
                <p className="mt-4 text-center text-sm text-slate-500">Architecure Django produite. Frontend interactif Node.js.</p>
              </div>
              <Login />
            </div>
          ) : (
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/new" element={<NewDossier />} />
                <Route path="/dossier/:id" element={<DossierDetail />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </Layout>
          )}
        </BrowserRouter>
      </LangContext.Provider>
    </AuthContext.Provider>
  );
}
