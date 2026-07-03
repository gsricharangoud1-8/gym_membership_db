import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database('gym_database.sqlite');
const prisma = new PrismaClient();

// Initialize SQL Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    planId TEXT,
    trainerId TEXT,
    joinedAt TEXT,
    status TEXT DEFAULT 'active'
  );

  CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    durationDays INTEGER NOT NULL,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS trainers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    specialty TEXT,
    joinedAt TEXT
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY,
    memberId TEXT NOT NULL,
    date TEXT NOT NULL,
    timeIn TEXT NOT NULL,
    timeOut TEXT
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    memberId TEXT NOT NULL,
    planId TEXT NOT NULL,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    method TEXT,
    status TEXT DEFAULT 'paid'
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API ROUTES

  // Members
  app.get('/api/members', async (req, res) => {
    try {
      const rows = await prisma.member.findMany({ orderBy: { joinedAt: 'desc' } });
      res.json(rows);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to fetch members' });
    }
  });

  app.post('/api/members', async (req, res) => {
    try {
      const { id, name, email, phone, planId, trainerId, joinedAt, status } = req.body;
      await prisma.member.create({
        data: { id, name, email, phone, planId, trainerId, joinedAt, status }
      });
      res.status(201).json({ id });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to create member' });
    }
  });

  app.put('/api/members/:id', async (req, res) => {
    try {
      const { name, email, phone, planId, trainerId, status } = req.body;
      await prisma.member.update({
        where: { id: req.params.id },
        data: { name, email, phone, planId, trainerId, status }
      });
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to update member' });
    }
  });

  app.delete('/api/members/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await prisma.$transaction([
        prisma.attendance.deleteMany({ where: { memberId: id } }),
        prisma.payment.deleteMany({ where: { memberId: id } }),
        prisma.member.delete({ where: { id } })
      ]);
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to delete member' });
    }
  });

  // Plans
  app.get('/api/plans', async (req, res) => {
    try {
      const rows = await prisma.plan.findMany();
      res.json(rows);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to fetch plans' });
    }
  });

  app.post('/api/plans', async (req, res) => {
    try {
      const { id, name, price, durationDays, description } = req.body;
      await prisma.plan.create({
        data: { id, name, price: parseFloat(price), durationDays: parseInt(durationDays), description }
      });
      res.status(201).json({ id });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to create plan' });
    }
  });

  // Trainers
  app.get('/api/trainers', async (req, res) => {
    try {
      const rows = await prisma.trainer.findMany({ orderBy: { joinedAt: 'desc' } });
      res.json(rows);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to fetch trainers' });
    }
  });

  app.post('/api/trainers', async (req, res) => {
    try {
      const { id, name, email, specialty, joinedAt } = req.body;
      await prisma.trainer.create({
        data: { id, name, email, specialty, joinedAt }
      });
      res.status(201).json({ id });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to create trainer' });
    }
  });

  // Attendance
  app.get('/api/attendance', async (req, res) => {
    try {
      const { memberId } = req.query;
      let rows;
      if (memberId) {
        rows = await prisma.attendance.findMany({
          where: { memberId: String(memberId) },
          orderBy: [{ date: 'desc' }, { timeIn: 'desc' }],
          take: 20
        });
      } else {
        rows = await prisma.attendance.findMany({
          orderBy: [{ date: 'desc' }, { timeIn: 'desc' }]
        });
      }
      res.json(rows);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to fetch attendance' });
    }
  });

  app.post('/api/attendance', async (req, res) => {
    try {
      const { id, memberId, date, timeIn } = req.body;
      await prisma.attendance.create({
        data: { id, memberId, date, timeIn }
      });
      res.status(201).json({ id });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to log attendance' });
    }
  });

  // Payments
  app.get('/api/payments', async (req, res) => {
    try {
      const rows = await prisma.payment.findMany({ orderBy: { date: 'desc' } });
      res.json(rows);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to fetch payments' });
    }
  });

  app.post('/api/payments', async (req, res) => {
    try {
      const { id, memberId, planId, amount, date, method, status } = req.body;
      await prisma.payment.create({
        data: { id, memberId, planId, amount: parseFloat(amount), date, method, status }
      });
      res.status(201).json({ id });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to record payment' });
    }
  });

  // System
  app.post('/api/system/migrate', async (req, res) => {
    try {
      const { members, attendance, payments, plans, trainers } = req.body;
      
      await prisma.$transaction(async (tx) => {
        if (plans) {
          for (const p of plans) {
            await tx.plan.upsert({
              where: { id: p.id },
              update: { name: p.name, price: parseFloat(p.price), durationDays: parseInt(p.durationDays), description: p.description },
              create: { id: p.id, name: p.name, price: parseFloat(p.price), durationDays: parseInt(p.durationDays), description: p.description }
            });
          }
        }
        if (trainers) {
          for (const t of trainers) {
            await tx.trainer.upsert({
              where: { id: t.id },
              update: { name: t.name, email: t.email, specialty: t.specialty, joinedAt: t.joinedAt },
              create: { id: t.id, name: t.name, email: t.email, specialty: t.specialty, joinedAt: t.joinedAt }
            });
          }
        }
        if (members) {
          for (const m of members) {
            await tx.member.upsert({
              where: { id: m.id },
              update: { name: m.name, email: m.email, phone: m.phone, planId: m.planId, trainerId: m.trainerId, joinedAt: m.joinedAt, status: m.status },
              create: { id: m.id, name: m.name, email: m.email, phone: m.phone, planId: m.planId, trainerId: m.trainerId, joinedAt: m.joinedAt, status: m.status }
            });
          }
        }
        if (attendance) {
          for (const a of attendance) {
            await tx.attendance.upsert({
              where: { id: a.id },
              update: { memberId: a.memberId, date: a.date, timeIn: a.timeIn, timeOut: a.timeOut || null },
              create: { id: a.id, memberId: a.memberId, date: a.date, timeIn: a.timeIn, timeOut: a.timeOut || null }
            });
          }
        }
        if (payments) {
          for (const p of payments) {
            await tx.payment.upsert({
              where: { id: p.id },
              update: { memberId: p.memberId, planId: p.planId, amount: parseFloat(p.amount), date: p.date, method: p.method, status: p.status },
              create: { id: p.id, memberId: p.memberId, planId: p.planId, amount: parseFloat(p.amount), date: p.date, method: p.method, status: p.status }
            });
          }
        }
      });

      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to migrate system data' });
    }
  });

  app.post('/api/system/reset', async (req, res) => {
    try {
      await prisma.$transaction([
        prisma.attendance.deleteMany(),
        prisma.payment.deleteMany(),
        prisma.member.deleteMany()
      ]);
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to reset system data' });
    }
  });

  // Development setup for Vite
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production setup: Serve static files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
