import React, { useState, useEffect } from 'react';
import { Plan } from '../types';
import { Plus, IndianRupee, Clock, LayoutGrid } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export const PlansView = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Plan>>({
    name: '',
    price: 0,
    durationDays: 30,
    description: ''
  });

  const fetchPlans = async () => {
    try {
      const res = await fetch('/api/plans');
      const data = await res.json();
      setPlans(data);
    } catch (error) {
      console.error("Error fetching plans:", error);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newPlan = {
        ...formData,
        id: crypto.randomUUID()
      };
      await fetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPlan)
      });
      setIsModalOpen(false);
      setFormData({ name: '', price: 0, durationDays: 30, description: '' });
      fetchPlans();
    } catch (error) {
      console.error("Error saving plan:", error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-gray-900">MEMBERSHIP TIERS</h2>
          <p className="text-gray-500">Configure subscription options for your members.</p>
        </div>
        <button 
          onClick={() => {
            setFormData({ name: '', price: 0, durationDays: 30, description: '' });
            setIsModalOpen(true);
          }}
          className="bg-[#141414] text-[#E2FF4A] px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-black transition-all"
        >
          <Plus className="w-5 h-5" />
          Create Plan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <motion.div 
            layout
            key={plan.id}
            className="group bg-white rounded-3xl border border-gray-100 p-8 shadow-sm hover:shadow-xl transition-all relative overflow-hidden focus:ring-2 focus:ring-red-500 focus:outline-none"
          >
            
            <div className="inline-block p-3 bg-accent/20 rounded-2xl mb-6">
              <LayoutGrid className="w-6 h-6 text-indigo-700" />
            </div>
            <h3 className="text-2xl font-black mb-2 uppercase italic">{plan.name}</h3>
            <p className="text-gray-500 text-sm mb-6 min-h-[40px] leading-relaxed">{plan.description || 'Access to gym floor and basic equipment.'}</p>
            
            <div className="space-y-3 mb-8">
              <div className="flex items-center gap-3 text-sm font-semibold text-gray-700">
                <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <span>₹{plan.price} <span className="text-gray-400 font-normal">per term</span></span>
              </div>
              <div className="flex items-center gap-3 text-sm font-semibold text-gray-700">
                <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <span>{plan.durationDays} Days Duration</span>
              </div>
            </div>

            <button 
              className="w-full py-4 bg-gray-50 group-hover:bg-accent text-gray-900 rounded-2xl font-bold transition-all flex items-center justify-center gap-2"
            >
              Select Plan
            </button>
          </motion.div>
        ))}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-20 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
           <LayoutGrid className="w-12 h-12 text-gray-300 mx-auto mb-4" />
           <p className="text-gray-500 font-medium">No plans created yet. Click above to start.</p>
        </div>
      )}

      {/* Plan Modal (Add/Edit) */}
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
                <h3 className="text-2xl font-black uppercase italic tracking-tighter">
                  NEW MEMBERSHIP PLAN
                </h3>
                <p className="text-gray-500 text-sm">
                  Define the price and duration for this tier.
                </p>
              </div>
              <form onSubmit={handleSavePlan} className="p-8 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Plan Name</label>
                    <input 
                      required 
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-black outline-none transition-all font-bold"
                      placeholder="PREMIUM PRO"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Price (₹)</label>
                      <input 
                        required 
                        type="number"
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-black outline-none transition-all font-mono"
                        value={formData.price}
                        onChange={e => setFormData({...formData, price: Number(e.target.value)})}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Duration (Days)</label>
                      <input 
                        required 
                        type="number"
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-black outline-none transition-all font-mono"
                        value={formData.durationDays}
                        onChange={e => setFormData({...formData, durationDays: Number(e.target.value)})}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Description</label>
                    <textarea 
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-black outline-none transition-all min-h-[100px]"
                      placeholder="What does this plan include?"
                      value={formData.description}
                      onChange={e => setFormData({...formData, description: e.target.value})}
                    />
                  </div>
                </div>
                <div className="pt-4">
                    <button 
                      type="submit"
                      className="w-full py-4 bg-black text-[#E2FF4A] rounded-2xl font-bold hover:scale-[1.02] transition-all shadow-xl shadow-black/10 uppercase italic"
                    >
                      Confirm & Publish Plan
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
