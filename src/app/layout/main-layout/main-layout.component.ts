import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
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
  /** Submenu: o item vira um grupo que abre/fecha (route é ignorado). */
  children?: MenuItem[];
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
  private readonly router = inject(Router);

  readonly currentUser = this.auth.currentUser;
  readonly isSuperuser = this.auth.isSuperuser;
  readonly hasEscritorio = this.auth.hasEscritorio;
  readonly sidenavOpen = signal(true);
  readonly adminUrl = ADMIN_URL;

  readonly menuItems: MenuItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', superuserOnly: false },
    { label: 'Dívidas', icon: 'request_quote', route: '/dividas', superuserOnly: false, requiresEscritorio: true },
    { label: 'Acordos', icon: 'handshake', route: '/acordos', superuserOnly: false, requiresEscritorio: true },
    { label: 'Template Cartas', icon: 'article', route: '/templates-carta', superuserOnly: false, requiresEscritorio: true },
    { label: 'Importação', icon: 'cloud_download', route: '/importacao', superuserOnly: true },
    { label: 'Envios', icon: 'outgoing_mail', route: '/envios', superuserOnly: true },
    {
      label: 'Tabelas',
      icon: 'table_chart',
      route: '',
      superuserOnly: false,
      requiresEscritorio: true,
      children: [
        { label: 'Entidades', icon: 'business', route: '/entidades', superuserOnly: false },
        { label: 'Escolas', icon: 'school', route: '/escolas', superuserOnly: false },
        { label: 'Responsáveis', icon: 'people', route: '/responsaveis', superuserOnly: false },
        { label: 'Andamentos', icon: 'timeline', route: '/andamentos', superuserOnly: false },
        { label: 'Lugares', icon: 'place', route: '/lugares', superuserOnly: false },
        { label: 'Posição Cheque', icon: 'payments', route: '/posicoes-cheque', superuserOnly: false },
        { label: 'Posição Contrato', icon: 'description', route: '/posicoes-contrato', superuserOnly: false },
      ],
    },
    {
      label: 'Admin',
      icon: 'admin_panel_settings',
      route: '',
      superuserOnly: true,
      children: [
        { label: 'Escritórios', icon: 'corporate_fare', route: '/escritorios', superuserOnly: true },
        { label: 'Alíneas', icon: 'label', route: '/alineas', superuserOnly: true },
        { label: 'Bancos', icon: 'account_balance', route: '/bancos', superuserOnly: true },
        { label: 'Tipos Cobrança', icon: 'category', route: '/tipos-cobranca', superuserOnly: true },
        { label: 'Índices', icon: 'trending_up', route: '/indices', superuserOnly: true },
        {
          label: 'Usuários',
          icon: 'manage_accounts',
          route: '',
          superuserOnly: true,
          // O BackEndPy não tem API de usuários: o cadastro fica no admin do Django
          externalUrl: `${ADMIN_URL}cobranca/usuario/`,
        },
      ],
    },
  ];

  /** Grupos abertos (pelo label). Começa aberto o grupo da tela atual. */
  readonly expandedGroups = signal<ReadonlySet<string>>(
    new Set(
      this.menuItems
        .filter((g) => g.children?.some((c) => !!c.route && this.router.url.startsWith(c.route)))
        .map((g) => g.label)
    )
  );

  constructor() {
    // Na 1ª carga o router.url ainda pode ser '/': abre o grupo ao terminar a navegação
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => {
        const grupo = this.menuItems.find((g) => this.isGroupActive(g));
        if (grupo && !this.isExpanded(grupo)) this.toggleGroup(grupo);
      });
  }

  isExpanded(group: MenuItem): boolean {
    return this.expandedGroups().has(group.label);
  }

  toggleGroup(group: MenuItem): void {
    this.expandedGroups.update((atual) => {
      const novo = new Set(atual);
      if (novo.has(group.label)) novo.delete(group.label);
      else novo.add(group.label);
      return novo;
    });
  }

  /** Destaca o grupo fechado quando a tela atual é um dos submenus. */
  isGroupActive(group: MenuItem): boolean {
    // Links externos (route vazio) não contam: '' casaria com qualquer tela
    return !!group.children?.some((c) => !!c.route && this.router.isActive(c.route, {
      paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored',
    }));
  }

  canShow(item: MenuItem): boolean {
    return (!item.superuserOnly || this.isSuperuser()) && (!item.requiresEscritorio || this.hasEscritorio());
  }

  toggleSidenav(): void {
    this.sidenavOpen.update((v) => !v);
  }

  logout(): void {
    this.auth.logout();
  }
}
