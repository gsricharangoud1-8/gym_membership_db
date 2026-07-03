import React, { useState, useEffect } from 'react';
import { Trainer } from '../types';
import { UserRound, Plus, Mail, Award, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export const TrainersView = () => {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Trainer>>({
    name: '',
    email: '',
    specialty: ''
  });

  const fetchTrainers = async () => {
    try {
      const res = await fetch('/api/trainers');
      const data = await res.json();
      setTrainers(data);
    } catch (error) {
      console.error("Error fetching trainers:", error);
    }
  };

  useEffect(() => {
    fetchTrainers();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTrainer = {
        ...formData,
        id: crypto.randomUUID(),
        joinedAt: new Date().toISOString()
      };
      await fetch('/api/trainers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTrainer)
      });
      setAddModalOpen(false);
      setFormData({ name: '', email: '', specialty: '' });
      fetchTrainers();
    } catch (error) {
      console.error("Error adding trainer:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tighter">OUR TRAINERS</h2>
          <p className="text-gray-500">Manage your gym's professional coaching staff.</p>
        </div>
        <button 
          onClick={() => setAddModalOpen(true)}
          className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Trainer
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <AnimatePresence>
          {trainers.map(trainer => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={trainer.id} 
              className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4 group relative overflow-hidden focus:ring-2 focus:ring-red-500 focus:outline-none transition-all"
            >
              <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-700 font-black text-2xl group-hover:bg-[#E2FF4A] group-hover:text-black transition-colors">
                {trainer.name.charAt(0)}
              </div>
            <div>
              <h3 className="font-bold text-lg">{trainer.name}</h3>
              <p className="text-indigo-600 text-sm font-semibold">{trainer.specialty}</p>
            </div>
              <div className="space-y-2 border-t border-gray-50 pt-4">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Mail className="w-3 h-3" />
                  {trainer.email}
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Calendar className="w-3 h-3" />
                  Joined {format(new Date(trainer.joinedAt), 'MMM yyyy')}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
            <h3 className="text-2xl font-bold mb-6">New Trainer Profile</h3>
            <form onSubmit={handleAdd} className="space-y-4">
              <input required placeholder="Full Name" className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none font-bold" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <input required type="email" placeholder="Email Address" className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
              <input required placeholder="Specialty (e.g. Crossfit, Yoga)" className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none" value={formData.specialty} onChange={e => setFormData({...formData, specialty: e.target.value})} />
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setAddModalOpen(false)} className="flex-1 py-4 font-bold text-gray-400">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold">Save Trainer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
