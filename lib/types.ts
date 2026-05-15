export interface Book {
  id: number;
  isbn?: string;
  title: string;
  author: string;
  publisher?: string;
  publish_date?: string;
  category?: string;
  location?: string;
  total_copies: number;
  available_copies: number;
  description?: string;
  cover_url?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Reader {
  id: number;
  card_number: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  avatar_url?: string;
  status: 'active' | 'inactive' | 'suspended';
  max_books: number;
  borrowed_count: number;
  created_at: string;
  updated_at: string;
  tags?: string[];
}

export interface BorrowRecord {
  id: number;
  book_id: number;
  reader_id: number;
  borrow_date: string;
  due_date: string;
  return_date?: string;
  status: 'borrowed' | 'returned' | 'overdue';
  renew_count: number;
  created_at: string;
  updated_at: string;
  book?: Book;
  reader?: Reader;
}

export interface Reservation {
  id: number;
  book_id: number;
  reader_id: number;
  reserve_date: string;
  expire_date: string;
  status: 'pending' | 'fulfilled' | 'cancelled' | 'expired';
  queue_position: number;
  notified: boolean;
  created_at: string;
  updated_at: string;
  book?: Book;
  reader?: Reader;
}

export interface DamageRecord {
  id: number;
  borrow_id: number;
  book_id: number;
  reader_id: number;
  damage_type: string;
  description?: string;
  compensation_amount?: number;
  compensation_status: 'pending' | 'paid' | 'waived';
  compensation_date?: string;
  created_at: string;
}

export interface Activity {
  id: number;
  title: string;
  description?: string;
  activity_date?: string;
  location?: string;
  max_participants?: number;
  current_participants: number;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  cover_url?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number;
  username: string;
  password: string;
  name: string;
  role: 'librarian' | 'volunteer' | 'director';
  avatar_url?: string;
  created_at: string;
}

export type Role = 'librarian' | 'volunteer' | 'director' | 'reader';
