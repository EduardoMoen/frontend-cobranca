import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  superuserOnly: boolean;
  requiresEscritorio?: boolean;
  /** Link para fora do frontend (abre em nova aba). */
  externalUrl?: string;
}

const ADMIN_URL = `${environment.backendUrl}/admin/`;

@Component({
  selector: 'app-main-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
  ],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  private readonly auth = inject(AuthService);

  readonly currentUser = this.auth.currentUser;
  readonly isSuperuser = this.auth.isSuperuser;
  readonly hasEscritorio = this.auth.hasEscritorio;
  readonly sidenavOpen = signal(true);
  readonly adminUrl = ADMIN_URL;

  readonly menuItems: MenuItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', superuserOnly: false },
    { label: 'Dívidas', icon: 'request_quote', route: '/dividas', superuserOnly: false, requiresEscritorio: true },
    { label: 'Acordos', icon: 'handshake', route: '/acordos', superuserOnly: false, requiresEscritorio: true },
    { label: 'Entidades', icon: 'business', route: '/entidades', superuserOnly: false },
    { label: 'Escolas', icon: 'school', route: '/escolas', superuserOnly: false },
    { label: 'Responsáveis', icon: 'people', route: '/responsaveis', superuserOnly: false },
    { label: 'Andamentos', icon: 'timeline', route: '/andamentos', superuserOnly: false },
    { label: 'Lugares', icon: 'place', route: '/lugares', superuserOnly: false },
    { label: 'Posição Cheque', icon: 'payments', route: '/posicoes-cheque', superuserOnly: false },
    { label: 'Posição Contrato', icon: 'description', route: '/posicoes-contrato', superuserOnly: false },
    {
      label: 'Usuários',
      icon: 'manage_accounts',
      route: '',
      superuserOnly: true,
      // O BackEndPy não tem API de usuários: o cadastro fica no admin do Django
      externalUrl: `${ADMIN_URL}cobranca/usuario/`,
    },
    { label: 'Escritórios', icon: 'corporate_fare', route: '/escritorios', superuserOnly: true },
    { label: 'Alíneas', icon: 'label', route: '/alineas', superuserOnly: true },
    { label: 'Bancos', icon: 'account_balance', route: '/bancos', superuserOnly: true },
    { label: 'Tipos Cobrança', icon: 'category', route: '/tipos-cobranca', superuserOnly: true },
    { label: 'Índices', icon: 'trending_up', route: '/indices', superuserOnly: true },
    { label: 'Importação', icon: 'cloud_download', route: '/importacao', superuserOnly: true },
  ];

  toggleSidenav(): void {
    this.sidenavOpen.update((v) => !v);
  }

  logout(): void {
    this.auth.logout();
  }
}
