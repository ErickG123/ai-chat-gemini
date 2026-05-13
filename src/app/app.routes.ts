import { Routes } from '@angular/router';
import { AuthComponent } from './features/auth/auth';
import { ChatComponent } from './features/chat/chat';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  { path: '', component: AuthComponent },
  { path: 'chat', component: ChatComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
