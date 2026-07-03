import React, { useState, useEffect } from 'react';
import { Member, Attendance, Plan, Trainer } from '../types';
import { X, Calendar, Clock, User, Phone, Mail, History, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

interface MemberDetailsModalProps {
  member: Member | null;
  plans: Plan[];
  trainers: Trainer[];
  onClose: () => void;
}

export const MemberDetailsModal = ({ member, plans, trainers, onClose }: MemberDetailsModalProps) => {
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member?.id) return;

    const fetchAttendance = async () => {
      try {
        const res = await fetch(`/api/attendance?memberId=${member.id}`);
        const data = await res.json();
        setAttendance(data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching member attendance:", error);
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [member?.id]);

  if (!member) return null;

  const memberPlan = plans.find(p => p.id === member.planId);
  const memberTrainer = trainers.find(t => t.id === member.trainerId);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
      />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 30 }}
        className="relative bg-white w-full max-w-4xl rounded-[40px] shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
      >
        {/* Left Panel: Member Info */}
        <div className="w-full md:w-1/3 bg-[#141414] text-white p-8 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-[32px] bg-[#E2FF4A] flex items-center justify-center text-black text-4xl font-black mb-6">
            {member.name.charAt(0)}
          </div>
          <h2 className="text-3xl font-black tracking-tighter uppercase italic leading-none mb-2">{member.name}</h2>
          <div className={cn(
            "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-8",
            member.status === 'active' ? "bg-[#E2FF4A] text-black" : "bg-red-500 text-white"
          )}>
            {member.status}
          </div>

          <div className="w-full space-y-4 text-left">
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
              <Mail className="w-4 h-4 text-gray-400" />
              <p className="text-sm truncate">{member.email}</p>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
              <Phone className="w-4 h-4 text-gray-400" />
              <p className="text-sm">{member.phone}</p>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
              <Calendar className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-[10px] text-gray-400 uppercase font-black">Member Since</p>
                <p className="text-sm font-bold">{format(new Date(member.joinedAt), 'MMMM yyyy')}</p>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-8 w-full border-t border-white/10 space-y-4">
            <div>
              <p className="text-[10px] text-gray-400 uppercase font-black mb-2">Assigned Trainer</p>
              <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
                <ShieldCheck className="w-4 h-4 text-[#E2FF4A]" />
                <p className="text-sm font-bold truncate">{memberTrainer?.name || 'No Trainer Assigned'}</p>
              </div>
            </div>

            <div>
              <p className="text-[10px] text-gray-400 uppercase font-black mb-2">Current Plan</p>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
                <span className="font-bold">{memberPlan?.name || 'N/A'}</span>
                <span className="text-[#E2FF4A] font-black">₹{memberPlan?.price || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Attendance History */}
        <div className="flex-1 bg-white flex flex-col overflow-hidden">
          <div className="p-8 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gray-50 rounded-2xl">
                <History className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Attendance History</h3>
                <p className="text-sm text-gray-400">View recent gym access logs.</p>
              </div>
            </div>
            <button onClick={onClose} className="p-3 hover:bg-gray-100 rounded-2xl transition-colors">
              <X className="w-6 h-6 text-gray-400" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8">
            {loading ? (
              <div className="h-full flex items-center justify-center text-gray-400">
                <p className="animate-pulse">Loading history...</p>
              </div>
            ) : attendance.length > 0 ? (
              <div className="space-y-4">
                {attendance.map((record) => (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={record.id} 
                    className="flex items-center justify-between p-5 rounded-3xl border border-gray-100 hover:border-accent hover:bg-accent/5 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center group-hover:bg-[#E2FF4A] transition-colors">
                        <Calendar className="w-5 h-5 text-indigo-600 group-hover:text-black" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{format(new Date(record.date), 'EEEE, MMMM dd')}</p>
                        <p className="text-xs font-mono text-gray-400 uppercase">{format(new Date(record.date), 'yyyy')}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2 text-sm font-black text-indigo-600 bg-indigo-50/50 px-3 py-1 rounded-full group-hover:bg-[#E2FF4A] group-hover:text-black transition-colors">
                        <Clock className="w-3.5 h-3.5" />
                        {format(new Date(record.timeIn), 'hh:mm a')}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 text-gray-400">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center">
                  <Clock className="w-10 h-10" />
                </div>
                <div>
                  <p className="font-bold text-gray-600">No attendance records yet</p>
                  <p className="text-sm">This member hasn't logged any visits.</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-8 bg-gray-50/50 border-t border-gray-100 text-center">
             <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">End of History</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
