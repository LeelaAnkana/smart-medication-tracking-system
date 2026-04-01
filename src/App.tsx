/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  LogOut, 
  Bell, 
  Clock, 
  Pill, 
  BarChart3, 
  User, 
  Camera,
  X,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Register ChartJS
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// --- Types ---
interface Medicine {
  id: string;
  name: string;
  time: string;
  image?: string;
  createdAt: number;
}

interface DoseLog {
  id: string;
  medId: string;
  medName: string;
  time: string;
  date: string;
  status: 'done' | 'missed';
}

interface UserData {
  username: string;
  password?: string;
}

// --- Components ---

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [view, setView] = useState<'auth' | 'dashboard' | 'reports'>('auth');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [notifiedMeds, setNotifiedMeds] = useState<Set<string>>(new Set());
  
  // Alarm states
  const [activeAlarm, setActiveAlarm] = useState<Medicine | null>(null);
  const [showStorePrompt, setShowStorePrompt] = useState(false);

  // Form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [medName, setMedName] = useState('');
  const [medTime, setMedTime] = useState('');
  const [medImage, setMedImage] = useState<string | undefined>(undefined);

  // Load data on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('medTrack_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      setView('dashboard');
    }

    const savedMeds = localStorage.getItem('medTrack_medicines');
    if (savedMeds) {
      setMedicines(JSON.parse(savedMeds));
    }

    const savedLogs = localStorage.getItem('medTrack_logs');
    if (savedLogs) {
      setDoseLogs(JSON.parse(savedLogs));
    }
  }, []);

  // Save medicines to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('medTrack_medicines', JSON.stringify(medicines));
  }, [medicines]);

  // Save logs to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('medTrack_logs', JSON.stringify(doseLogs));
  }, [doseLogs]);

  // Alarm System
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      
      medicines.forEach(med => {
        if (med.time === currentTime && !notifiedMeds.has(`${med.id}-${currentTime}`)) {
          playBeep();
          setActiveAlarm(med);
          setNotifiedMeds(prev => new Set(prev).add(`${med.id}-${currentTime}`));
        }
      });
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [medicines, notifiedMeds]);

  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.error('Audio beep failed', e);
    }
  };

  const recordLog = (status: 'done' | 'missed') => {
    if (!activeAlarm) return;
    const newLog: DoseLog = {
      id: Math.random().toString(36).substr(2, 9),
      medId: activeAlarm.id,
      medName: activeAlarm.name,
      time: activeAlarm.time,
      date: new Date().toISOString().split('T')[0],
      status
    };
    setDoseLogs(prev => [...prev, newLog]);
  };

  // --- Auth Handlers ---
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;

    if (authMode === 'signup') {
      const users = JSON.parse(localStorage.getItem('medTrack_all_users') || '[]');
      if (users.find((u: any) => u.username === username)) {
        alert('Username already exists');
        return;
      }
      const newUser = { username, password };
      users.push(newUser);
      localStorage.setItem('medTrack_all_users', JSON.stringify(users));
      localStorage.setItem('medTrack_user', JSON.stringify({ username }));
      setUser({ username });
      setView('dashboard');
    } else {
      const users = JSON.parse(localStorage.getItem('medTrack_all_users') || '[]');
      const found = users.find((u: any) => u.username === username && u.password === password);
      if (found) {
        localStorage.setItem('medTrack_user', JSON.stringify({ username }));
        setUser({ username });
        setView('dashboard');
      } else {
        alert('Invalid credentials');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('medTrack_user');
    setUser(null);
    setView('auth');
    setUsername('');
    setPassword('');
  };

  // --- Medicine Handlers ---
  const openAddModal = () => {
    setEditingMed(null);
    setMedName('');
    setMedTime('');
    setMedImage(undefined);
    setIsModalOpen(true);
  };

  const openEditModal = (med: Medicine) => {
    setEditingMed(med);
    setMedName(med.name);
    setMedTime(med.time);
    setMedImage(med.image);
    setIsModalOpen(true);
  };

  const handleSaveMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName || !medTime) return;

    if (editingMed) {
      setMedicines(prev => prev.map(m => 
        m.id === editingMed.id ? { ...m, name: medName, time: medTime, image: medImage } : m
      ));
    } else {
      const newMed: Medicine = {
        id: Math.random().toString(36).substr(2, 9),
        name: medName,
        time: medTime,
        image: medImage,
        createdAt: Date.now()
      };
      setMedicines(prev => [...prev, newMed]);
    }
    setIsModalOpen(false);
  };

  const handleDeleteMed = (id: string) => {
    if (window.confirm('Are you sure you want to delete this medicine?')) {
      setMedicines(prev => prev.filter(m => m.id !== id));
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Render Helpers ---
  if (view === 'auth') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-slate-100"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mb-4">
              <Pill className="text-blue-600 w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">MedTrack</h1>
            <p className="text-slate-500 text-sm">Your Smart Medication Companion</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  placeholder="Enter username"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  placeholder="Enter password"
                  required
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-95"
            >
              {authMode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button 
              onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
              className="text-blue-600 font-medium hover:underline text-sm"
            >
              {authMode === 'login' ? "Don't have an account? Create one" : "Already have an account? Login"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pill className="text-blue-600 w-6 h-6" />
            <span className="font-bold text-xl text-slate-800">MedTrack</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-slate-600 bg-slate-50 px-3 py-1.5 rounded-full text-sm">
              <User className="w-4 h-4" />
              <span>{user?.username}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-500 transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {view === 'dashboard' ? (
          <div className="space-y-8">
            {/* Welcome Section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Hello, {user?.username}!</h2>
                <p className="text-slate-500">Manage your daily medications</p>
              </div>
              <button 
                onClick={openAddModal}
                className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-semibold shadow-lg shadow-blue-100 transition-all active:scale-95"
              >
                <Plus className="w-5 h-5" />
                Add Medicine
              </button>
            </div>

            {/* Medicine List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence mode="popLayout">
                {medicines.length > 0 ? (
                  medicines.map((med) => (
                    <motion.div 
                      key={med.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4 group"
                    >
                      <div className="w-16 h-16 bg-blue-50 rounded-2xl flex-shrink-0 overflow-hidden flex items-center justify-center border border-blue-100">
                        {med.image ? (
                          <img src={med.image} alt={med.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <Pill className="text-blue-400 w-8 h-8" />
                        )}
                      </div>
                      <div className="flex-grow">
                        <h3 className="font-bold text-slate-800 text-lg">{med.name}</h3>
                        <div className="flex items-center gap-1.5 text-slate-500 text-sm">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{med.time}</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button 
                          onClick={() => openEditModal(med)}
                          className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteMed(med.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="col-span-full py-20 text-center">
                    <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Pill className="text-slate-300 w-10 h-10" />
                    </div>
                    <h3 className="text-slate-800 font-semibold text-lg">No medicines added yet</h3>
                    <p className="text-slate-500">Click the button above to add your first medicine</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-slate-800">Medication Reports</h2>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <div className="h-[400px] w-full">
                <Bar 
                  data={{
                    labels: ['Medication Status'],
                    datasets: [
                      {
                        label: 'Done',
                        data: [doseLogs.filter(l => l.status === 'done').length],
                        backgroundColor: 'rgba(34, 197, 94, 0.6)',
                        borderColor: 'rgb(34, 197, 94)',
                        borderWidth: 1,
                        borderRadius: 8,
                      },
                      {
                        label: 'Missed',
                        data: [doseLogs.filter(l => l.status === 'missed').length],
                        backgroundColor: 'rgba(239, 68, 68, 0.6)',
                        borderColor: 'rgb(239, 68, 68)',
                        borderWidth: 1,
                        borderRadius: 8,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: true, position: 'bottom' },
                      title: { display: true, text: 'Dose Compliance (Done vs Missed)' },
                    },
                    scales: {
                      y: { beginAtZero: true, ticks: { stepSize: 1 } }
                    }
                  }}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-green-600 p-6 rounded-3xl text-white shadow-lg shadow-green-100">
                <div className="text-green-100 text-sm font-medium mb-1 uppercase tracking-wider">Doses Taken</div>
                <div className="text-4xl font-bold">{doseLogs.filter(l => l.status === 'done').length}</div>
              </div>
              <div className="bg-red-600 p-6 rounded-3xl text-white shadow-lg shadow-red-100">
                <div className="text-red-100 text-sm font-medium mb-1 uppercase tracking-wider">Doses Missed</div>
                <div className="text-4xl font-bold">{doseLogs.filter(l => l.status === 'missed').length}</div>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-100">
                <div className="text-slate-500 text-sm font-medium mb-1 uppercase tracking-wider">Compliance</div>
                <div className="text-4xl font-bold text-blue-600">
                  {doseLogs.length > 0 
                    ? Math.round((doseLogs.filter(l => l.status === 'done').length / doseLogs.length) * 100)
                    : 0}%
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-6 py-3 z-10">
        <div className="max-w-md mx-auto flex items-center justify-around">
          <button 
            onClick={() => setView('dashboard')}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors",
              view === 'dashboard' ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
            )}
          >
            <Pill className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Home</span>
          </button>
          <button 
            onClick={() => setView('reports')}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors",
              view === 'reports' ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
            )}
          >
            <BarChart3 className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Reports</span>
          </button>
        </div>
      </nav>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">{editingMed ? 'Edit Medicine' : 'Add New Medicine'}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSaveMed} className="p-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Medicine Name</label>
                  <input 
                    type="text" 
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    placeholder="e.g. Paracetamol"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Reminder Time</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="time" 
                      value={medTime}
                      onChange={(e) => setMedTime(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Medicine Photo (Optional)</label>
                  <div className="flex items-center gap-4">
                    <label className="flex-grow flex items-center justify-center gap-2 px-4 py-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all text-slate-500">
                      <Camera className="w-5 h-5" />
                      <span className="text-sm font-medium">Upload Photo</span>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                    {medImage && (
                      <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 relative group">
                        <img src={medImage} alt="Preview" className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => setMedImage(undefined)}
                          className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-100 transition-all active:scale-95"
                  >
                    {editingMed ? 'Update' : 'Save'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Alarm Confirmation Modal */}
      <AnimatePresence>
        {activeAlarm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden p-8 text-center"
            >
              {!showStorePrompt ? (
                <>
                  <div className="relative mb-6">
                    <div className="w-24 h-24 bg-blue-100 rounded-3xl flex items-center justify-center mx-auto animate-bounce overflow-hidden border-4 border-white shadow-lg">
                      {activeAlarm.image ? (
                        <img src={activeAlarm.image} alt={activeAlarm.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <Pill className="text-blue-600 w-10 h-10" />
                      )}
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-white p-2 rounded-full shadow-md border border-slate-100">
                      <Bell className="text-blue-600 w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800 mb-2">Medicine Time!</h3>
                  <p className="text-slate-500 mb-8">
                    It's time to take your <span className="font-bold text-blue-600">{activeAlarm.name}</span>. 
                    Did you take it?
                  </p>
                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={() => {
                        recordLog('done');
                        setActiveAlarm(null);
                        setShowStorePrompt(false);
                      }}
                      className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      Yes, I took it
                    </button>
                    <button 
                      onClick={() => {
                        recordLog('missed');
                        setShowStorePrompt(true);
                      }}
                      className="w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all"
                    >
                      No, not yet
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-red-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
                    <X className="text-red-600 w-10 h-10" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800 mb-2">Need Help?</h3>
                  <p className="text-slate-500 mb-8">
                    Do you want to find nearby medical stores to get your medicine?
                  </p>
                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={() => {
                        window.open('https://www.google.com/maps/search/medical+store+near+me', '_blank');
                        setActiveAlarm(null);
                        setShowStorePrompt(false);
                      }}
                      className="w-full py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl shadow-lg shadow-green-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      Find Nearby Stores
                    </button>
                    <button 
                      onClick={() => {
                        setActiveAlarm(null);
                        setShowStorePrompt(false);
                      }}
                      className="w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all"
                    >
                      Maybe later
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
