/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User
} from 'firebase/auth';
import { 
  getDocs, 
  collection as firestoreCollection 
} from 'firebase/firestore';
import { 
  auth, 
  db as firestoreDb 
} from './lib/firebase';
import { 
  Users, 
  UserRound, 
  CreditCard, 
  CalendarCheck, 
  LayoutDashboard, 
  BarChart3, 
  LogOut,
  Dumbbell,
  Menu,
  X,
  Plus,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  LineChart,
  Line,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer, 
  Cell,
  Legend
} from 'recharts';
import { cn } from './lib/utils';
import { Member, Attendance, Plan, Payment } from './types';
import { MembersView } from './components/MembersView';
import { PlansView } from './components/PlansView';
import { TrainersView } from './components/TrainersView';
import { AttendanceView } from './components/AttendanceView';
import { PaymentsView } from './components/PaymentsView';

// Views - will be implemented in separate components if they grow large
// For now, I'll keep them as internal functions or components for simplicity
const DashboardView = () => {
  const [stats, setStats] = useState({
    members: 0,
    revenue: 0,
    attendance: 0,
    trainers: 0
  });
  const [recentAttendance, setRecentAttendance] = useState<(Attendance & { memberName?: string })[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChart, setActiveChart] = useState<'revenue' | 'growth'>('revenue');
  const [isMigrating, setIsMigrating] = useState(false);

  const handleMigrateFromFirebase = async () => {
    if (!confirm("This will pull all data from your Cloud Storage and save it to the local SQL database. Continue?")) return;
    
    setIsMigrating(true);
    try {
      const collections = ['members', 'attendance', 'payments', 'plans', 'trainers'];
      const data: any = {};

      for (const col of collections) {
        const snapshot = await getDocs(firestoreCollection(firestoreDb, col));
        data[col] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }

      const res = await fetch('/api/system/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (res.ok) {
        alert("Data successfully restored from Cloud!");
        fetchData();
      }
    } catch (error) {
      console.error("Migration failed:", error);
      alert("Failed to migrate data. Make sure you are signed in and have cloud permissions.");
    } finally {
      setIsMigrating(false);
    }
  };

  const fetchData = async () => {
    try {
      const [membersRes, trainersRes, attendanceRes, paymentsRes, plansRes] = await Promise.all([
        fetch('/api/members'),
        fetch('/api/trainers'),
        fetch('/api/attendance'),
        fetch('/api/payments'),
        fetch('/api/plans')
      ]);

      const [memberList, trainerList, attendanceList, paymentList, planList] = await Promise.all([
        membersRes.json(),
        trainersRes.json(),
        attendanceRes.json(),
        paymentsRes.json(),
        plansRes.json()
      ]);

      setMembers(memberList);
      setRecentAttendance(attendanceList.slice(0, 5));
      setPayments(paymentList);
      setPlans(planList);

      const totalRevenue = paymentList.reduce((acc: number, p: any) => acc + (p.amount || 0), 0);

      setStats({
        members: memberList.length,
        revenue: totalRevenue,
        attendance: attendanceList.length,
        trainers: trainerList.length
      });
      setLoading(false);
    } catch (error) {
      console.error("Dashboard data fetch error:", error);
      setLoading(false);
    }
  };

  const handleResetData = async () => {
    if (!confirm("ARE YOU SURE? This will permanently delete all members, payments, and attendance data.")) return;
    
    try {
      await fetch('/api/system/reset', { method: 'POST' });
      fetchData();
      alert("Database reset successfully.");
    } catch (error) {
      console.error("Reset failed:", error);
    }
  };

  useEffect(() => {
    fetchData();
    // Refresh every 30 seconds for "pseudo-realtime"
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const revenueByPlan = plans.map(plan => {
    const revenue = payments
      .filter(p => p.planId === plan.id && p.status === 'paid')
      .reduce((sum, p) => sum + p.amount, 0);
    return {
      name: plan.name,
      revenue
    };
  }).filter(d => d.revenue > 0);

  const growthData = members.reduce((acc: any[], member) => {
    const date = new Date(member.joinedAt).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const existing = acc.find(item => item.date === date);
    if (existing) {
      existing.count += 1;
    } else {
      acc.push({ date, count: 1 });
    }
    return acc;
  }, []).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const recentAttendanceWithNames = recentAttendance.map(att => {
    const member = members.find(m => m.id === att.memberId);
    return { ...att, memberName: member?.name || 'Unknown Member' };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Members', value: stats.members.toLocaleString(), change: '+2.4%', icon: Users },
          { label: 'Total Revenue', value: `₹${stats.revenue.toLocaleString()}`, change: '+14%', icon: CreditCard },
          { label: 'Check-ins', value: stats.attendance.toLocaleString(), change: '+8%', icon: CalendarCheck },
          { label: 'Gym Staff', value: stats.trainers.toLocaleString(), change: '0%', icon: UserRound },
        ].map((stat, i) => (
          <motion.div 
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-400 uppercase tracking-widest">{stat.label}</p>
                <h3 className="text-3xl font-black mt-1">{stat.value}</h3>
                <p className={cn(
                  "text-xs font-bold mt-2",
                  stat.change.startsWith('+') ? "text-green-500" : "text-gray-400"
                )}>
                  {stat.change} <span className="text-gray-400 font-normal">this week</span>
                </p>
              </div>
              <div className="bg-indigo-50 p-3 rounded-2xl">
                <stat.icon className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm min-h-[400px]">
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-4">
            <button 
              onClick={() => setActiveChart('revenue')}
              className={cn(
                "text-lg font-bold transition-all",
                activeChart === 'revenue' ? "text-indigo-600 underline decoration-4 underline-offset-8" : "text-gray-300 hover:text-gray-400"
              )}
            >
              Revenue by Plan
            </button>
            <button 
              onClick={() => setActiveChart('growth')}
              className={cn(
                "text-lg font-bold transition-all",
                activeChart === 'growth' ? "text-indigo-600 underline decoration-4 underline-offset-8" : "text-gray-300 hover:text-gray-400"
              )}
            >
              Member Growth
            </button>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleMigrateFromFirebase}
              disabled={isMigrating}
              className="flex items-center gap-2 text-[10px] font-black text-indigo-600 border border-indigo-100 px-3 py-1 rounded-lg hover:bg-indigo-50 transition-colors uppercase tracking-widest disabled:opacity-50"
            >
              {isMigrating ? <Loader2 className="w-3 h-3 animate-spin" /> : <div className="w-1 h-1 bg-indigo-600 rounded-full" />}
              {isMigrating ? 'Syncing...' : 'Restore Cloud Data'}
            </button>
            <button 
              onClick={handleResetData}
              className="text-[10px] font-black text-red-400 border border-red-100 px-3 py-1 rounded-lg hover:bg-red-50 transition-colors uppercase tracking-widest"
            >
              Reset All
            </button>
          </div>
        </div>
        
        <div className="h-80 w-full">
          {activeChart === 'revenue' ? (
            revenueByPlan.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByPlan} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fontWeight: 500, fill: '#9CA3AF' }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fontWeight: 500, fill: '#9CA3AF' }}
                    tickFormatter={(value) => `₹${value / 1000}k`}
                  />
                  <ChartTooltip
                    cursor={{ fill: '#F9FAFB' }}
                    contentStyle={{ 
                      borderRadius: '16px', 
                      border: 'none', 
                      boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
                      padding: '12px 16px'
                    }}
                    itemStyle={{ fontWeight: 700, color: '#4F46E5' }}
                    labelStyle={{ fontWeight: 500, color: '#9CA3AF', marginBottom: '4px' }}
                    formatter={(value) => [`₹${Number(value).toLocaleString()}`, 'Revenue']}
                  />
                  <Bar 
                    dataKey="revenue" 
                    radius={[10, 10, 0, 0]} 
                    barSize={40}
                  >
                    {revenueByPlan.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4F46E5' : '#818CF8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center text-gray-400 space-y-2">
                <div className="p-4 bg-gray-50 rounded-full">
                  <BarChart3 className="w-8 h-8 text-gray-200" />
                </div>
                <p className="text-sm font-medium">No sales data yet</p>
              </div>
            )
          ) : (
            growthData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growthData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fontWeight: 500, fill: '#9CA3AF' }}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fontWeight: 500, fill: '#9CA3AF' }}
                  />
                  <ChartTooltip
                    contentStyle={{ 
                      borderRadius: '16px', 
                      border: 'none', 
                      boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="count" 
                    stroke="#4F46E5" 
                    strokeWidth={4} 
                    dot={{ r: 6, fill: '#4F46E5', strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center text-gray-400 space-y-2">
                <div className="p-4 bg-gray-50 rounded-full">
                  <Users className="w-8 h-8 text-gray-200" />
                </div>
                <p className="text-sm font-medium">No membership data yet</p>
              </div>
            )
          )}
        </div>
      </div>
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-bold mb-4">Recent Attendance</h3>
        <div className="space-y-4">
          {recentAttendanceWithNames.length > 0 ? (
            recentAttendanceWithNames.map((att) => (
              <div key={att.id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
                  {att.memberName?.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{att.memberName}</p>
                  <p className="text-xs text-gray-500">Member ID: {att.memberId.slice(0, 8)}</p>
                </div>
                <p className="text-xs font-mono text-gray-400">{att.timeIn}</p>
              </div>
            ))
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm italic border-2 border-dashed border-gray-100 rounded-2xl">
              No recent activity
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#141414] text-white p-4">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
           <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#E2FF4A,transparent_70%)] blur-[100px]" />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center z-10"
        >
          <div className="bg-[#E2FF4A] p-4 rounded-3xl inline-block mb-6 shadow-[0_0_30px_rgba(226,255,74,0.3)]">
            <Dumbbell className="w-12 h-12 text-black" />
          </div>
          <h1 className="text-5xl font-black mb-2 tracking-tight">IRONFLOW</h1>
          <p className="text-gray-400 mb-8 max-w-sm">Elevate your gym management with professional-grade data tracking and operations.</p>
          
          <button 
            onClick={handleLogin}
            className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-2xl font-bold hover:bg-[#E2FF4A] transition-all transform hover:scale-105"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" referrerPolicy="no-referrer" />
            Continue as Staff
          </button>
        </motion.div>
      </div>
    );
  }

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'trainers', label: 'Trainers', icon: UserRound },
    { id: 'plans', label: 'Plans', icon: BarChart3 },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'payments', label: 'Payments', icon: CreditCard },
  ];

  return (
    <div className="flex h-screen bg-[#F8F9FA] overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="bg-[#141414] text-white flex flex-col z-50 overflow-hidden"
      >
        <div className="p-6 flex items-center justify-between">
          <AnimatePresence mode="wait">
            {isSidebarOpen && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2"
              >
                <div className="bg-[#E2FF4A] p-1.5 rounded-lg">
                  <Dumbbell className="w-5 h-5 text-black" />
                </div>
                <span className="font-black text-xl tracking-tighter">IRONFLOW</span>
              </motion.div>
            )}
          </AnimatePresence>
          <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-white/10 rounded-xl">
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-xl transition-all relative group",
                activeTab === item.id ? "bg-[#E2FF4A] text-black" : "text-gray-400 hover:bg-white/5"
              )}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {isSidebarOpen && <span className="font-semibold text-sm">{item.label}</span>}
              {activeTab === item.id && (
                <motion.div layoutId="nav-bg" className="absolute inset-0 bg-[#E2FF4A] rounded-xl -z-10" />
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 mt-auto border-t border-white/10">
          <button 
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-3 p-3 rounded-xl text-red-400 hover:bg-red-400/10 transition-colors",
              !isSidebarOpen && "justify-center"
            )}
          >
            <LogOut className="w-5 h-5" />
            {isSidebarOpen && <span className="font-semibold text-sm">Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-8">
          <h2 className="text-xl font-bold capitalize">{activeTab}</h2>
          <div className="flex items-center gap-4">
            <button className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors">
              <Plus className="w-4 h-4" />
              {activeTab === 'dashboard' ? 'Quick Access' : `Add ${activeTab.slice(0, -1)}`}
            </button>
            <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
              <img src={user.photoURL || ''} alt={user.displayName || ''} referrerPolicy="no-referrer" />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-[#FDFDFF]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'dashboard' && <DashboardView />}
              {activeTab === 'members' && <MembersView />}
              {activeTab === 'plans' && <PlansView />}
              {activeTab === 'trainers' && <TrainersView />}
              {activeTab === 'attendance' && <AttendanceView />}
              {activeTab === 'payments' && <PaymentsView />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
