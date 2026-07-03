import React, { useState, useEffect } from 'react';
import { Payment, Member, Plan } from '../types';
import { CreditCard, IndianRupee, CheckCircle2, AlertCircle, Plus, Wallet, Smartphone, Landmark, ReceiptText, X } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export const PaymentsView = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Payment>>({
    memberId: '',
    planId: '',
    amount: 0,
    method: 'cash',
    status: 'paid'
  });

  const fetchData = async () => {
    try {
      const [paymentsRes, membersRes, plansRes] = await Promise.all([
        fetch('/api/payments'),
        fetch('/api/members'),
        fetch('/api/plans')
      ]);
      const [paymentsData, membersData, plansData] = await Promise.all([
        paymentsRes.json(),
        membersRes.json(),
        plansRes.json()
      ]);
      setPayments(paymentsData);
      setMembers(membersData);
      setPlans(plansData);
    } catch (error) {
      console.error("Error fetching payments data:", error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalRevenue = payments.reduce((acc, p) => acc + (p.status === 'paid' ? p.amount : 0), 0);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newPayment = {
        ...formData,
        id: crypto.randomUUID(),
        date: new Date().toISOString()
      };
      await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPayment)
      });
      setIsModalOpen(false);
      setFormData({
        memberId: '',
        planId: '',
        amount: 0,
        method: 'cash',
        status: 'paid'
      });
      fetchData();
    } catch (error) {
      console.error("Error recording payment:", error);
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'cash': return <Wallet className="w-4 h-4" />;
      case 'card': return <Landmark className="w-4 h-4" />;
      case 'upi': return <Smartphone className="w-4 h-4" />;
      default: return <ReceiptText className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black italic tracking-tighter uppercase">TRANSACTIONS</h2>
          <p className="text-gray-500">Monitor revenue and member subscription payments.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center gap-4">
            <div className="p-2 bg-green-50 text-green-600 rounded-lg">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Revenue</p>
              <p className="text-xl font-black">₹{totalRevenue.toLocaleString()}</p>
            </div>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-black text-[#E2FF4A] px-6 py-3 rounded-2xl font-bold flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Record Payment
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50/50">
            <tr>
              <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Transaction Info</th>
              <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Member</th>
              <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Plan</th>
              <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Amount</th>
              <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Status</th>
              <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="bg-gray-100 p-2 rounded-lg text-gray-600">
                      {getMethodIcon(p.method)}
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-bold text-gray-400 block tracking-tighter">#TRX-{p.id?.slice(0, 8)}</span>
                      <span className="text-[10px] uppercase font-black text-gray-400">{p.method}</span>
                    </div>
                  </div>
                </td>
                <td className="p-6 font-bold text-gray-900">
                  {members.find(m => m.id === p.memberId)?.name || 'Old Member'}
                </td>
                <td className="p-6">
                  <span className="text-sm font-semibold text-indigo-600">
                    {plans.find(pl => pl.id === p.planId)?.name || 'Custom Plan'}
                  </span>
                </td>
                <td className="p-6 font-black text-lg">
                  ₹{p.amount}
                </td>
                <td className="p-6">
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${
                    p.status === 'paid' ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'
                  }`}>
                    {p.status === 'paid' ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    {p.status.toUpperCase()}
                  </div>
                </td>
                <td className="p-6 text-sm text-gray-500 font-medium">
                  {format(new Date(p.date), 'MMMM dd, yyyy')}
                </td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan={6} className="p-20 text-center">
                  <div className="max-w-xs mx-auto space-y-4">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto">
                      <CreditCard className="w-8 h-8 text-gray-300" />
                    </div>
                    <p className="text-gray-400 font-bold">No payments found. Records appear when members subscribe.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-gray-100 bg-gray-50/50 flex flex-col gap-1">
                <h3 className="text-2xl font-black uppercase italic tracking-tighter">RECORD INCOMING PAYMENT</h3>
                <p className="text-gray-500 text-sm">Select a member and the plan they are paying for.</p>
              </div>
              <form onSubmit={handleRecordPayment} className="p-8 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Member</label>
                  <select 
                    required
                    className="w-full px-4 py-3 bg-gray-50 rounded-2xl border-none outline-none font-bold appearance-none cursor-pointer"
                    value={formData.memberId}
                    onChange={(e) => {
                      const memberId = e.target.value;
                      const member = members.find(m => m.id === memberId);
                      const initialPlanId = member?.planId || '';
                      setFormData({
                        ...formData,
                        memberId,
                        planId: initialPlanId,
                        amount: plans.find(p => p.id === initialPlanId)?.price || 0
                      });
                    }}
                  >
                    <option value="">Select Member</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.phone})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Plan</label>
                    <select 
                      required
                      className="w-full px-4 py-3 bg-gray-50 rounded-2xl border-none outline-none font-bold"
                      value={formData.planId}
                      onChange={(e) => {
                         const planId = e.target.value;
                         setFormData({
                           ...formData,
                           planId,
                           amount: plans.find(p => p.id === planId)?.price || 0
                         });
                      }}
                    >
                      <option value="">Select Plan</option>
                      {plans.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Amount (₹)</label>
                    <input 
                      required
                      type="number"
                      className="w-full px-4 py-3 bg-gray-50 rounded-2xl border-none outline-none font-black text-indigo-600"
                      value={formData.amount}
                      onChange={(e) => setFormData({...formData, amount: Number(e.target.value)})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'cash', icon: Wallet, color: 'hover:bg-green-50' },
                      { id: 'upi', icon: Smartphone, color: 'hover:bg-blue-50' },
                      { id: 'card', icon: Landmark, color: 'hover:bg-orange-50' }
                    ].map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setFormData({...formData, method: method.id as any})}
                        className={cn(
                          "py-3 rounded-2xl flex flex-col items-center gap-1 transition-all border-2",
                          formData.method === method.id 
                            ? "border-black bg-black text-[#E2FF4A]" 
                            : cn("border-gray-100 text-gray-400", method.color)
                        )}
                      >
                        <method.icon className="w-5 h-5" />
                        <span className="text-[10px] font-black uppercase">{method.id}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full py-4 bg-black text-[#E2FF4A] rounded-2xl font-black shadow-xl shadow-black/10 uppercase italic transition-transform active:scale-95"
                  >
                    Confirm & Record Payment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
