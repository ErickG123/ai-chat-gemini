import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { DividerModule } from 'primeng/divider';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';

import { SupabaseService } from '../../core/services/supabase';
@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [
    FormsModule,
    CardModule,
    ButtonModule,
    InputTextModule,
    PasswordModule,
    DividerModule,
    ToastModule,
    IconField,
    InputIcon
  ],
  providers: [MessageService],
  templateUrl: './auth.html'
})
export class AuthComponent implements OnInit {
  private supabase = inject(SupabaseService);
  private router = inject(Router);
  private messageService = inject(MessageService);

  name = signal('');
  email = signal('');
  password = signal('');
  isLogin = signal(true);
  loading = signal(false);

  async ngOnInit() {
    const { data } = await this.supabase.getSession();
    if (data.session) {
      this.router.navigate(['/chat']);
    }
  }

  async handleAuth() {
    if (!this.email() || !this.password() || (!this.isLogin() && !this.name())) {
      this.messageService.add({ severity: 'warn', summary: 'Atenção', detail: 'Preencha todos os campos corretamente.' });
      return;
    }

    this.loading.set(true);
    try {
      const { error } = this.isLogin()
        ? await this.supabase.signIn(this.email(), this.password())
        : await this.supabase.signUp(this.email(), this.password());

      if (error) throw error;

      this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: this.isLogin() ? 'Bem-vindo de volta!' : 'Conta criada com sucesso!' });

      setTimeout(() => this.router.navigate(['/chat']), 800);

    } catch (error: any) {
      this.messageService.add({ severity: 'error', summary: 'Erro na Autenticação', detail: error.message });
    } finally {
      this.loading.set(false);
    }
  }
}