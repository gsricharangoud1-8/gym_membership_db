export interface Member {
  id?: string;
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
  planId: string;
  status: 'active' | 'inactive';
  trainerId?: string;
}

export interface Trainer {
  id?: string;
  name: string;
  specialty: string;
  email: string;
  joinedAt: string;
}

export interface Plan {
  id?: string;
  name: string;
  durationDays: number;
  price: number;
  description: string;
}

export interface Attendance {
  id?: string;
  memberId: string;
  date: string;
  timeIn: string;
  timeOut?: string;
}

export interface Payment {
  id?: string;
  memberId: string;
  amount: number;
  date: string;
  status: 'paid' | 'pending';
  planId: string;
  method: 'cash' | 'card' | 'upi' | 'other';
}
