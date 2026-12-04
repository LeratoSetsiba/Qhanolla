import { supabase } from './supabaseClient';

export interface StaffSession {
  email: string;
}

export async function signInStaff(email: string, password: string): Promise<{ ok: true; email: string } | { ok: false; message: string }> {
  const cleaned = email.trim().toLowerCase();
  if (!cleaned || !password) {
    return { ok: false, message: 'Please type both the staff email and the password.' };
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email: cleaned, password });
  if (error || !data.user) {
    return { ok: false, message: 'That email or password is not right. Please try again.' };
  }
  return { ok: true, email: data.user.email ?? cleaned };
}

export async function signOutStaff() {
  await supabase.auth.signOut();
}

export async function getExistingSession(): Promise<StaffSession | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user?.email) return { email: data.session.user.email };
  return null;
}
