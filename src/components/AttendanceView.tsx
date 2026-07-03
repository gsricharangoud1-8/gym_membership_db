import React, { useState, useEffect } from 'react';
import { Attendance, Member } from '../types';
import { Scan, ArrowRight, UserCheck, Clock, Calendar } from 'lucide-react';
import { format } from 'date-fns';

export const AttendanceView = () => {
  const [logs, setLogs] = useState<Attendance[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');

  const fetchData = async () => {
    try {
      const [attRes, membersRes] = await Promise.all([
        fetch('/api/attendance'),
        fetch('/api/members')
      ]);
      const [attData, membersData] = await Promise.all([
        attRes.json(),
        membersRes.json()
      ]);
      setLogs(attData);
      setMembers(membersData);
    } catch (error) {
      console.error("Error fetching attendance data:", error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) return;
    try {
      const newLog = {
        id: crypto.randomUUID(),
        memberId: selectedMemberId,
        date: new Date().toISOString().split('T')[0],
        timeIn: new Date().toISOString()
      };
      await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLog)
      });
      setSelectedMemberId('');
      fetchData();
    } catch (error) {
      console.error("Error check-in:", error);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-[#141414] text-white p-8 rounded-3xl shadow-xl shadow-black/10">
          <div className="bg-[#E2FF4A] w-12 h-12 rounded-xl flex items-center justify-center mb-6">
            <Scan className="w-6 h-6 text-black" />
          </div>
          <h2 className="text-2xl font-black italic uppercase italic tracking-tighter mb-2">QUICK CHECK-IN</h2>
          <p className="text-gray-400 text-sm mb-6">Scan member card or select ID to record attendance.</p>
          
          <form onSubmit={handleCheckIn} className="space-y-4">
            <select 
              className="w-full bg-white/5 border border-white/10 p-4 rounded-xl outline-none focus:border-[#E2FF4A] transition-all text-sm font-bold"
              value={selectedMemberId}
              onChange={e => setSelectedMemberId(e.target.value)}
            >
              <option value="" className="bg-[#141414]">Select Member...</option>
              {members.filter(m => m.status === 'active').map(m => (
                <option key={m.id} value={m.id} className="bg-[#141414]">{m.name} (#{m.id?.slice(0, 5)})</option>
              ))}
            </select>
            <button className="w-full bg-[#E2FF4A] text-black py-4 rounded-xl font-black uppercase italic tracking-tighter hover:scale-[1.02] transition-all">
              Mark Attendance
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="font-bold flex items-center gap-2 mb-4">
            <UserCheck className="w-5 h-5 text-green-500" />
            Currently In Gym
          </h3>
          <div className="space-y-3">
             <p className="text-gray-400 text-sm text-center py-4">Implementation tracking for "current status" ongoing.</p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-2">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden min-h-[600px]">
          <div className="p-6 border-b border-gray-50 flex justify-between items-center">
             <h3 className="font-bold uppercase italic tracking-wider text-gray-400 text-sm">Recent Activity Log</h3>
             <Calendar className="w-4 h-4 text-gray-300" />
          </div>
          <div className="p-0">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center gap-4 p-6 border-b border-gray-50 hover:bg-gray-50/50 transition-all cursor-pointer group">
                <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center text-indigo-700 font-bold group-hover:bg-accent/40 transition-colors">
                  {members.find(m => m.id === log.memberId)?.name.charAt(0) || '?'}
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900">{members.find(m => m.id === log.memberId)?.name || 'Unknown'}</h4>
                  <p className="text-xs font-mono text-gray-400 tracking-wider">M-REF: {log.memberId.slice(0, 8)}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2 text-sm font-bold text-gray-900 justify-end">
                    <Clock className="w-3 h-3 text-indigo-500" />
                    {format(new Date(log.timeIn), 'hh:mm a')}
                  </div>
                  <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">{format(new Date(log.timeIn), 'MMM dd')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
