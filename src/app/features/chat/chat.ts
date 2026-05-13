import { Component, inject, OnInit, signal, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { TextareaModule } from 'primeng/textarea';
import { MarkdownComponent } from 'ngx-markdown';
import { SupabaseService } from '../../core/services/supabase';
import { AiService } from '../../core/services/ai';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    FormsModule,
    ButtonModule,
    AvatarModule,
    TextareaModule,
    MarkdownComponent
  ],
  templateUrl: './chat.html'
})
export class ChatComponent implements OnInit, AfterViewChecked {
  private supabase = inject(SupabaseService);
  private aiService = inject(AiService);
  private router = inject(Router);

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  user = this.supabase.currentUser;

  chats = signal<any[]>([]);
  activeChatId = signal<string | null>(null);
  messages = signal<any[]>([]);

  currentPrompt = signal('');
  isGenerating = signal(false);
  private shouldScrollToBottom = false;

  async ngOnInit() {
    if (!this.user()) {
      this.router.navigate(['/']);
      return;
    }
    await this.loadChats();
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  private scrollToBottom() {
    try {
      if (this.scrollContainer) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
      }
    } catch (err) { }
  }

  async loadChats() {
    const { data } = await this.supabase.getChats(this.user()!.id);
    if (data) this.chats.set(data);
  }

  async createNewChat() {
    const { data } = await this.supabase.createChat(this.user()!.id, 'Nova Conversa');
    if (data) {
      this.chats.update(c => [data, ...c]);
      this.selectChat(data.id);
    }
  }

  async selectChat(chatId: string) {
    this.activeChatId.set(chatId);
    const { data } = await this.supabase.getMessages(chatId);
    if (data) {
      this.messages.set(data);
      this.shouldScrollToBottom = true;
    }
  }

  async deleteChat(chatId: string, event: Event) {
    event.stopPropagation();

    if (!confirm('Tem certeza que deseja apagar esta conversa permanentemente?')) return;

    try {
      const { error } = await this.supabase.deleteChat(chatId);
      if (error) throw error;

      this.chats.update(chats => chats.filter(c => c.id !== chatId));

      if (this.activeChatId() === chatId) {
        this.activeChatId.set(null);
        this.messages.set([]);
      }
    } catch (error) {
      alert('Não foi possível apagar o chat.');
    }
  }

  onEnter(event: Event) {
    event.preventDefault();
    this.sendMessage();
  }

  async sendMessage() {
    if (!this.currentPrompt().trim() || !this.activeChatId()) return;

    const userText = this.currentPrompt();
    this.currentPrompt.set('');
    this.isGenerating.set(true);
    this.shouldScrollToBottom = true;

    const userMessage = { role: 'user', content: userText };
    this.messages.update(m => [...m, userMessage]);

    const isFirstMessage = this.messages().length === 1;

    try {
      const historyForAi = this.messages().map(m => ({ role: m.role, content: m.content }));

      const { error: dbError } = await this.supabase.saveMessage(this.activeChatId()!, 'user', userText);
      if (dbError) throw new Error('Erro ao salvar no banco');

      if (isFirstMessage) {
        this.generateAndSaveTitle(this.activeChatId()!, userText);
      }

      const aiResponseText = await this.aiService.generateResponse(userText, historyForAi);

      this.messages.update(m => [...m, { role: 'assistant', content: aiResponseText }]);
      await this.supabase.saveMessage(this.activeChatId()!, 'assistant', aiResponseText);
      this.shouldScrollToBottom = true;

    } catch (error) {
      this.messages.update(m => m.filter(msg => msg !== userMessage));
      alert('Erro ao se comunicar com a IA. Tente novamente.');
    } finally {
      this.isGenerating.set(false);
    }
  }

  private async generateAndSaveTitle(chatId: string, prompt: string) {
    const newTitle = await this.aiService.generateTitle(prompt);

    this.chats.update(chats =>
      chats.map(c => c.id === chatId ? { ...c, title: newTitle } : c)
    );

    await this.supabase.updateChatTitle(chatId, newTitle);
  }

  async logout() {
    await this.supabase.signOut();
    this.router.navigate(['/']);
  }
}
