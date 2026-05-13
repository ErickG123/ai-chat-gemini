import { Injectable, signal } from '@angular/core';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  currentUser = signal<User | null>(null);

  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseKey);

    this.supabase.auth.onAuthStateChange((event, session) => {
      this.currentUser.set(session?.user ?? null);
    });
  }

  async signUp(email: string, password: string) {
    return this.supabase.auth.signUp({ email, password });
  }

  async signIn(email: string, password: string) {
    return this.supabase.auth.signInWithPassword({ email, password });
  }

  async signOut() {
    return this.supabase.auth.signOut();
  }

  async getChats(userId: string) {
    return this.supabase.from('chats').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  }

  async createChat(userId: string, title: string) {
    return this.supabase.from('chats').insert([{ user_id: userId, title }]).select().single();
  }

  async getMessages(chatId: string) {
    return this.supabase.from('messages').select('*').eq('chat_id', chatId).order('created_at', { ascending: true });
  }

  async saveMessage(chatId: string, role: 'user' | 'assistant', content: string) {
    return this.supabase.from('messages').insert([{ chat_id: chatId, role, content }]);
  }

  async getSession() {
    return this.supabase.auth.getSession();
  }

  async updateChatTitle(chatId: string, title: string) {
    return this.supabase.from('chats').update({ title }).eq('id', chatId);
  }

  async deleteChat(chatId: string) {
    return this.supabase.from('chats').delete().eq('id', chatId);
  }
}
