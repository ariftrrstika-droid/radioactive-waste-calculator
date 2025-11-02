
import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Activity, Calculator, Download, Trash2, LogOut, User, Database, FileText, BarChart3 } from 'lucide-react';

/**
 * Enhancements vs previous build:
 * - Unit switching for dose rate: nSv/h <-> µSv/h (internally use µSv/h)
 * - Datetime-based decay: compute elapsedHours from measurement datetime to target datetime (default now)
 * - Client-side pagination for history & shared tables
 */

const STORAGE_KEYS = {
  USER: 'radioactive_calc_user',
  HISTORY: 'radioactive_calc_history',
  SHARED_HISTORY: 'radioactive_calc_shared'
};

const ISOTOPES = {
  tc99m: { name: 'Tc-99m', gamma: 0.033, halfLifeHours: 6 },
  f18: { name: 'F-18', gamma: 0.188, halfLifeHours: 1.83 },
  i131: { name: 'I-131', gamma: 0.0594, halfLifeHours: 192.96 },
  sm153: { name: 'Sm-153', gamma: 0.0227, halfLifeHours: 46.5 },
  re186: { name: 'Re-186', gamma: 0.00454, halfLifeHours: 89.28 },
  lu177: { name: 'Lu-177', gamma: 0.00764, halfLifeHours: 161.52 }
};

const storage = {
  async get(key, shared = false) { try { return await window?.storage?.get?.(key, shared); } catch { return null; } },
  async set(key, value, shared = false) { try { return await window?.storage?.set?.(key, value, shared); } catch { return null; } },
  async delete(key) { try { return await window?.storage?.delete?.(key); } catch { return null; } }
};

async function hashPassword(plain) {
  try {
    const enc = new TextEncoder().encode(plain);
    const buf = await window.crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
  } catch { return plain; }
}

function parsePositiveFloat(v) {
  const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null;
}

function toISOInputLocal(date) {
  // format for <input type="datetime-local"> (no timezone)
  const pad = n => String(n).padStart(2,'0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth()+1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const mi = pad(date.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ username: '', password: '', fullName: '', email: '' });
  const [isRegistering, setIsRegistering] = useState(false);

  const [selectedIsotope, setSelectedIsotope] = useState('');
  const [formData, setFormData] = useState({
    gamma: '',
    distance: '',
    doseRate: '',
    doseUnit: 'uSv/h', // 'nSv/h' | 'uSv/h'
    mass: '',
    sampleName: '',
    measurementAt: toISOInputLocal(new Date()), // datetime-local string
    targetAt: toISOInputLocal(new Date())       // datetime-local string
  });

  const [results, setResults] = useState(null);
  const [history, setHistory] = useState([]);
  const [sharedHistory, setSharedHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('calculator');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null, shared: false });

  // pagination
  const [pageSize, setPageSize] = useState(10);
  const [pagePrivate, setPagePrivate] = useState(1);
  const [pageShared, setPageShared] = useState(1);

  useEffect(() => { loadStoredData(); }, []);

  async function loadStoredData() {
    const storedUser = await storage.get(STORAGE_KEYS.USER);
    if (storedUser?.value) {
      const user = JSON.parse(storedUser.value);
      setCurrentUser(user);
      setIsLoggedIn(true);
      await loadHistory(user.username);
    }
  }

  async function loadHistory(username) {
    const userHistoryKey = `${STORAGE_KEYS.HISTORY}_${username}`;
    const userHistory = await storage.get(userHistoryKey);
    setHistory(userHistory?.value ? JSON.parse(userHistory.value) : []);
    const sharedData = await storage.get(STORAGE_KEYS.SHARED_HISTORY, true);
    setSharedHistory(sharedData?.value ? JSON.parse(sharedData.value) : []);
  }

  async function handleLogin(e) {
    e.preventDefault();
    const userKey = `user_${loginForm.username}`;
    const userData = await storage.get(userKey);
    if (!userData?.value) return alert('Username tidak ditemukan!');
    const user = JSON.parse(userData.value);
    const hash = await hashPassword(loginForm.password);
    if (user.passwordHash === hash) {
      setCurrentUser(user);
      setIsLoggedIn(true);
      await storage.set(STORAGE_KEYS.USER, JSON.stringify(user));
      await loadHistory(user.username);
      setLoginForm({ username: '', password: '' });
    } else {
      alert('Password salah!');
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    const userKey = `user_${registerForm.username}`;
    const existing = await storage.get(userKey);
    if (existing?.value) return alert('Username sudah terdaftar!');
    const passwordHash = await hashPassword(registerForm.password);
    const newUser = { username: registerForm.username, passwordHash, fullName: registerForm.fullName, email: registerForm.email, createdAt: new Date().toISOString() };
    await storage.set(userKey, JSON.stringify(newUser));
    alert('Registrasi berhasil! Silakan login.');
    setIsRegistering(false);
    setRegisterForm({ username: '', password: '', fullName: '', email: '' });
  }

  async function handleLogout() {
    await storage.delete(STORAGE_KEYS.USER);
    setIsLoggedIn(false);
    setCurrentUser(null);
    setHistory([]);
    setResults(null);
  }

  function handleIsotopeChange(value) {
    setSelectedIsotope(value);
    setFormData((d) => ({ ...d, gamma: ISOTOPES[value].gamma.toString() }));
  }

  function unitFactorToMicro(unit) {
    // convert to µSv/h from given unit
    if (unit === 'uSv/h') return 1;
    if (unit === 'nSv/h') return 1/1000; // 1 nSv/h = 0.001 µSv/h
    return 1;
  }

  function calculateActivity() {
    const gamma = parsePositiveFloat(formData.gamma);
    const distance = parsePositiveFloat(formData.distance);
    const dose = parsePositiveFloat(formData.doseRate);
    const mass = parsePositiveFloat(formData.mass);
    if (!gamma || !distance || !dose || !mass) {
      alert('Mohon isi angka valid untuk Γ, jarak, laju dosis dan massa.');
      return;
    }

    // Parse datetimes (local)
    const mAt = new Date(formData.measurementAt);
    const tAt = new Date(formData.targetAt);
    if (isNaN(mAt.getTime()) || isNaN(tAt.getTime())) {
      alert('Tanggal/jam tidak valid.');
      return;
    }
    const elapsedHours = Math.max(0, (tAt.getTime() - mAt.getTime()) / 3600000);

    // Convert dose to µSv/h
    const doseRate_uSv_h = dose * unitFactorToMicro(formData.doseUnit);

    // A0 (MBq) at measurement time
    const A0_MBq = (doseRate_uSv_h * Math.pow(distance, 2)) / gamma;

    const halfLife = selectedIsotope ? ISOTOPES[selectedIsotope].halfLifeHours : null;
    const decayFactor = halfLife ? Math.pow(2, -(elapsedHours / halfLife)) : 1;
    const At_MBq = A0_MBq * decayFactor;

    const A0_Bq = A0_MBq * 1e6;
    const At_Bq = At_MBq * 1e6;
    const density_Bq_per_g = At_Bq / mass;
    const A_10HL_MBq = A0_MBq * Math.pow(2, -10);

    const newResults = {
      A0_MBq, A0_kBq: A0_MBq * 1e3, A0_Bq,
      At_MBq, At_kBq: At_MBq * 1e3, At_Bq,
      density_Bq_per_g,
      decay: { halfLifeHours: halfLife ?? null, elapsedHours, factor: decayFactor, A_10HL_MBq },
      doseRate_uSv_h, // for display/debug
      measurementAt: formData.measurementAt,
      targetAt: formData.targetAt,
      doseUnit: formData.doseUnit
    };
    setResults(newResults);

    const historyEntry = {
      id: Date.now(),
      timestamp: new Date().toLocaleString('id-ID'),
      username: currentUser.username,
      sampleName: formData.sampleName || 'Sampel',
      isotope: selectedIsotope ? ISOTOPES[selectedIsotope].name : 'Custom',
      gamma, distance,
      doseRate: dose, doseUnit: formData.doseUnit,
      mass,
      measurementAt: formData.measurementAt,
      targetAt: formData.targetAt,
      elapsedHours,
      A0_MBq, At_MBq, density_Bq_per_g
    };
    saveToHistory(historyEntry);
  }

  async function saveToHistory(entry) {
    const newHistory = [entry, ...history];
    setHistory(newHistory);
    const userHistoryKey = `${STORAGE_KEYS.HISTORY}_${currentUser.username}`;
    await storage.set(userHistoryKey, JSON.stringify(newHistory));
    const newShared = [entry, ...sharedHistory];
    setSharedHistory(newShared);
    await storage.set(STORAGE_KEYS.SHARED_HISTORY, JSON.stringify(newShared), true);
  }

  function exportToCSV() {
    if (history.length === 0) return alert('Tidak ada data untuk diekspor!');
    let csv = 'Timestamp,Username,Sampel,Isotop,Gamma (µSv·m^2/(MBq·h)),Jarak (m),Paparan,Nilai Paparan,Laju (→ µSv/h),Massa (g),A0 (MBq),At (MBq),Densitas (Bq/g),t (jam),Waktu Ukur,Waktu Target\n';
    history.forEach(item => {
      const dose_uSv_h = item.doseUnit === 'nSv/h' ? item.doseRate/1000 : item.doseRate;
      csv += [
        item.timestamp,
        item.username,
        item.sampleName,
        item.isotope,
        item.gamma,
        item.distance,
        item.doseUnit,
        item.doseRate,
        dose_uSv_h.toFixed(6),
        item.mass,
        item.A0_MBq.toExponential(3),
        item.At_MBq.toExponential(3),
        item.density_Bq_per_g.toFixed(4),
        item.elapsedHours,
        item.measurementAt,
        item.targetAt
      ].join(',') + '\n';
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `riwayat_perhitungan_${currentUser.username}_${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  function requestDelete(id, shared=false) { setConfirmDelete({ open: true, id, shared }); }
  async function confirmDeleteNow() {
    const { id, shared } = confirmDelete;
    if (id == null) return;
    if (shared) {
      const filtered = sharedHistory.filter(item => item.id !== id);
      setSharedHistory(filtered);
      await storage.set(STORAGE_KEYS.SHARED_HISTORY, JSON.stringify(filtered), true);
    } else {
      const filtered = history.filter(item => item.id !== id);
      setHistory(filtered);
      const userHistoryKey = `${STORAGE_KEYS.HISTORY}_${currentUser.username}`;
      await storage.set(userHistoryKey, JSON.stringify(filtered));
    }
    setConfirmDelete({ open: false, id: null, shared: false });
  }

  // pagination helpers
  const paginatedPrivate = useMemo(() => {
    const start = (pagePrivate-1)*pageSize;
    return history.slice(start, start+pageSize);
  }, [history, pagePrivate, pageSize]);
  const paginatedShared = useMemo(() => {
    const start = (pageShared-1)*pageSize;
    return sharedHistory.slice(start, start+pageSize);
  }, [sharedHistory, pageShared, pageSize]);

  const totalPrivatePages = Math.max(1, Math.ceil(history.length / pageSize));
  const totalSharedPages = Math.max(1, Math.ceil(sharedHistory.length / pageSize));

  const Pagination = ({ page, setPage, total, pageSize, setPageSize }) => (
    <div className="flex items-center justify-between mt-4">
      <div className="flex items-center gap-2 text-sm">
        <span>Rows:</span>
        <select value={pageSize} onChange={e=>setPageSize(Number(e.target.value))} className="border rounded-lg px-2 py-1">
          {[5,10,20,50].map(n=>(<option key={n} value={n}>{n}</option>))}
        </select>
        <span className="text-gray-500">Total halaman: {total}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={()=>setPage(1)} disabled={page===1}>«</Button>
        <Button variant="outline" size="sm" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}>Prev</Button>
        <span className="text-sm">Halaman {page} / {total}</span>
        <Button variant="outline" size="sm" onClick={()=>setPage(p=>Math.min(total,p+1))} disabled={page===total}>Next</Button>
        <Button variant="outline" size="sm" onClick={()=>setPage(total)} disabled={page===total}>»</Button>
      </div>
    </div>
  );

  const DataTable = ({ data, isShared = false }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-100 border-b">
            <th className="px-4 py-3 text-left text-sm font-semibold">Waktu</th>
            {isShared && <th className="px-4 py-3 text-left text-sm font-semibold">User</th>}
            <th className="px-4 py-3 text-left text-sm font-semibold">Sampel</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Isotop</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Jarak (m)</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Paparan</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Nilai</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Massa (g)</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">A0 (MBq)</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">A(t) (MBq)</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Densitas (Bq/g)</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">t (jam)</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Ukur</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Target</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={isShared ? 15 : 14} className="px-4 py-8 text-center text-gray-500">Belum ada data</td>
            </tr>
          ) : (
            data.map((item) => {
              const dose_uSv_h = item.doseUnit === 'nSv/h' ? item.doseRate/1000 : item.doseRate;
              return (
              <tr key={item.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 text-xs">{item.timestamp}</td>
                {isShared && <td className="px-4 py-3 text-sm font-medium">{item.username}</td>}
                <td className="px-4 py-3 text-sm">{item.sampleName}</td>
                <td className="px-4 py-3 text-sm">{item.isotope}</td>
                <td className="px-4 py-3 text-sm">{item.distance}</td>
                <td className="px-4 py-3 text-sm">{item.doseUnit}</td>
                <td className="px-4 py-3 text-sm">{item.doseRate} ({dose_uSv_h.toFixed(3)} µSv/h)</td>
                <td className="px-4 py-3 text-sm">{item.mass}</td>
                <td className="px-4 py-3 text-sm">{item.A0_MBq.toExponential(2)}</td>
                <td className="px-4 py-3 text-sm">{item.At_MBq.toExponential(2)}</td>
                <td className="px-4 py-3 text-sm">{item.density_Bq_per_g.toFixed(4)}</td>
                <td className="px-4 py-3 text-sm">{item.elapsedHours.toFixed(2)}</td>
                <td className="px-4 py-3 text-xs">{item.measurementAt}</td>
                <td className="px-4 py-3 text-xs">{item.targetAt}</td>
                <td className="px-4 py-3">
                  {(!isShared || item.username === currentUser?.username) && (
                    <Button variant="destructive" size="sm" onClick={() => requestDelete(item.id, isShared)}>
                      Hapus
                    </Button>
                  )}
                </td>
              </tr>
            )})
          )}
        </tbody>
      </table>
    </div>
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <div className="flex items-center justify-center mb-4">
              <Activity className="h-12 w-12 text-purple-600" />
            </div>
            <CardTitle className="text-2xl text-center">{isRegistering ? 'Registrasi Akun' : 'Login'}</CardTitle>
            <CardDescription className="text-center">Sistem Kalkulator Densitas Aktivitas Limbah Radioaktif</CardDescription>
          </CardHeader>
          <CardContent>
            {!isRegistering ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input id="username" placeholder="Masukkan username" value={loginForm.username} onChange={(e)=>setLoginForm({...loginForm, username: e.target.value})} required/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" placeholder="Masukkan password" value={loginForm.password} onChange={(e)=>setLoginForm({...loginForm, password: e.target.value})} required/>
                </div>
                <Button type="submit" className="w-full">Login</Button>
                <Button type="button" variant="outline" className="w-full" onClick={()=>setIsRegistering(true)}>Belum punya akun? Daftar</Button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-username">Username</Label>
                  <Input id="reg-username" placeholder="Username" value={registerForm.username} onChange={(e)=>setRegisterForm({...registerForm, username: e.target.value})} required/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-fullname">Nama Lengkap</Label>
                  <Input id="reg-fullname" placeholder="Nama lengkap" value={registerForm.fullName} onChange={(e)=>setRegisterForm({...registerForm, fullName: e.target.value})} required/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input id="reg-email" type="email" placeholder="email@example.com" value={registerForm.email} onChange={(e)=>setRegisterForm({...registerForm, email: e.target.value})} required/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input id="reg-password" type="password" placeholder="Password" value={registerForm.password} onChange={(e)=>setRegisterForm({...registerForm, password: e.target.value})} required/>
                </div>
                <Alert><AlertDescription className="text-xs">Password disimpan sebagai hash (SHA-256) di penyimpanan lokal.</AlertDescription></Alert>
                <Button type="submit" className="w-full">Daftar</Button>
                <Button type="button" variant="outline" className="w-full" onClick={()=>setIsRegistering(false)}>Sudah punya akun? Login</Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-3">
              <Activity className="h-8 w-8 text-purple-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Radioactive Waste Calculator</h1>
                <p className="text-xs text-gray-500">Professional Edition</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-700">
                <User className="h-4 w-4" />
                <span className="font-medium">{currentUser.fullName}</span>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
            <TabsTrigger value="calculator" className="flex items-center space-x-2"><Calculator className="h-4 w-4" /><span>Kalkulator</span></TabsTrigger>
            <TabsTrigger value="isotopes" className="flex items-center space-x-2"><Database className="h-4 w-4" /><span>Data Isotop</span></TabsTrigger>
            <TabsTrigger value="history" className="flex items-center space-x-2"><FileText className="h-4 w-4" /><span>Riwayat</span></TabsTrigger>
            <TabsTrigger value="shared" className="flex items-center space-x-2"><BarChart3 className="h-4 w-4" /><span>Data Bersama</span></TabsTrigger>
          </TabsList>

          <TabsContent value="calculator" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Kalkulator Densitas Aktivitas</CardTitle>
                <CardDescription>Rumus: A(MBq) = (Ḋ(µSv/jam) × d²(m²)) / Γ(µSv·m²/(MBq·jam))</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="isotope-select">Pilih Isotop</Label>
                    <Select value={selectedIsotope} onValueChange={handleIsotopeChange}>
                      <SelectTrigger id="isotope-select"><SelectValue placeholder="-- Pilih Isotop --" /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(ISOTOPES).map(([key, isotope]) => (
                          <SelectItem key={key} value={key}>{isotope.name} (Γ={isotope.gamma})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-gray-500">Γ dalam µSv·m²/(MBq·h)</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gamma">Faktor Gamma (µSv·m²/(MBq·h))</Label>
                    <Input id="gamma" type="number" step="any" placeholder="0.188" value={formData.gamma} onChange={(e)=>setFormData({...formData, gamma: e.target.value})} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="distance">Jarak Pengukuran (m)</Label>
                    <Input id="distance" type="number" step="any" placeholder="0.3" value={formData.distance} onChange={(e)=>setFormData({...formData, distance: e.target.value})} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="doseRate">Paparan</Label>
                    <div className="grid grid-cols-3 gap-2">
                      <Select value={formData.doseUnit} onValueChange={(v)=>setFormData({...formData, doseUnit: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="uSv/h">µSv/jam</SelectItem>
                          <SelectItem value="nSv/h">nSv/jam</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="col-span-2">
                        <Input id="doseRate" type="number" step="any" placeholder="0.08" value={formData.doseRate} onChange={(e)=>setFormData({...formData, doseRate: e.target.value})} />
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500">Gunakan laju dosis, bukan total kumulatif.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mass">Massa Limbah (g)</Label>
                    <Input id="mass" type="number" step="any" placeholder="10000" value={formData.mass} onChange={(e)=>setFormData({...formData, mass: e.target.value})} />
                  </div>

                  <div className="space-y-2">
                    <Label>Waktu Ukur & Target</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Input type="datetime-local" value={formData.measurementAt} onChange={(e)=>setFormData({...formData, measurementAt: e.target.value})} />
                      <Input type="datetime-local" value={formData.targetAt} onChange={(e)=>setFormData({...formData, targetAt: e.target.value})} />
                    </div>
                    <p className="text-[11px] text-gray-500">Elapsed dihitung otomatis dari selisih kedua waktu ini.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sampleName">Nama Sampel</Label>
                    <Input id="sampleName" placeholder="Sampel #1" value={formData.sampleName} onChange={(e)=>setFormData({...formData, sampleName: e.target.value})} />
                  </div>
                </div>

                <div className="flex space-x-2">
                  <Button onClick={calculateActivity} className="flex-1"><Calculator className="h-4 w-4 mr-2" />Hitung</Button>
                  <Button variant="outline" onClick={()=>{ setFormData({ gamma:'', distance:'', doseRate:'', doseUnit:'uSv/h', mass:'', sampleName:'', measurementAt: formData.measurementAt, targetAt: formData.targetAt }); setSelectedIsotope(''); setResults(null); }}>Reset</Button>
                </div>

                {results && (
                  <Alert className="bg-gradient-to-r from-purple-500 to-blue-500 text-white border-0">
                    <AlertDescription>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div><div className="text-xs opacity-90">A₀ (MBq) — saat ukur</div><div className="text-2xl font-bold">{results.A0_MBq.toExponential(3)}</div></div>
                        <div><div className="text-xs opacity-90">A(t) (MBq)</div><div className="text-2xl font-bold">{results.At_MBq.toExponential(3)}</div></div>
                        <div><div className="text-xs opacity-90">Densitas A(t) (Bq/g)</div><div className="text-2xl font-bold">{results.density_Bq_per_g.toFixed(4)}</div></div>
                        <div><div className="text-xs opacity-90">A setelah 10 T½ (MBq)</div><div className="text-2xl font-bold">{results.decay.A_10HL_MBq.toExponential(3)}</div></div>
                      </div>
                      <p className="mt-3 text-xs opacity-90">
                        {results.decay.halfLifeHours ? (
                          <>T½ = {results.decay.halfLifeHours} jam • t = {results.decay.elapsedHours.toFixed(2)} jam • faktor = {results.decay.factor.toFixed(4)} • (ukur: {results.measurementAt} → target: {results.targetAt})</>
                        ) : (
                          <>Peluruhan diabaikan (isotop custom)</>
                        )}
                      </p>
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="isotopes">
            <Card>
              <CardHeader>
                <CardTitle>Data Faktor Gamma Isotop</CardTitle>
                <CardDescription>Γ dalam µSv·m²/(MBq·h); half-life dalam jam</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-100 border-b">
                        <th className="px-4 py-3 text-left text-sm font-semibold">Isotop</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">mSv·m²/(MBq·h)</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">µSv·m²/(MBq·h)</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Half-life (jam)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(ISOTOPES).map(([key, isotope]) => (
                        <tr key={key} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{isotope.name}</td>
                          <td className="px-4 py-3">{(isotope.gamma / 1000).toExponential(2)}</td>
                          <td className="px-4 py-3">{isotope.gamma.toExponential(2)}</td>
                          <td className="px-4 py-3">{isotope.halfLifeHours}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <div className="flex justify-between items-center p-6 pb-0">
                <div>
                  <CardTitle>Riwayat Perhitungan Pribadi</CardTitle>
                  <CardDescription>Data perhitungan Anda ({history.length} entri)</CardDescription>
                </div>
                <Button onClick={exportToCSV} variant="outline" size="sm"><Download className="h-4 w-4 mr-2" />Export CSV</Button>
              </div>
              <CardContent>
                <DataTable data={paginatedPrivate} isShared={false} />
                <Pagination page={pagePrivate} setPage={setPagePrivate} total={totalPrivatePages} pageSize={pageSize} setPageSize={setPageSize} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="shared">
            <Card>
              <CardHeader>
                <CardTitle>Data Bersama (Semua Pengguna)</CardTitle>
                <CardDescription>Data perhitungan dari semua pengguna sistem ({sharedHistory.length} entri)</CardDescription>
              </CardHeader>
              <CardContent>
                <DataTable data={paginatedShared} isShared={true} />
                <Pagination page={pageShared} setPage={setPageShared} total={totalSharedPages} pageSize={pageSize} setPageSize={setPageSize} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={confirmDelete.open} onOpenChange={(open)=>setConfirmDelete(s=>({...s, open}))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus data ini?</DialogTitle>
            <DialogDescription>Tindakan ini tidak bisa dibatalkan.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={()=>setConfirmDelete({ open:false, id:null, shared:false })}>Batal</Button>
            <Button variant="destructive" onClick={confirmDeleteNow}>Hapus</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
