import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { escritorioGuard } from './core/guards/escritorio.guard';
import { superuserGuard } from './core/guards/superuser.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },

      // ─── Requer escritório definido ─────────────────────
      {
        path: 'dividas',
        canActivate: [escritorioGuard],
        loadComponent: () =>
          import('./features/divida/divida.component').then((m) => m.DividaComponent),
      },
      {
        path: 'acordos',
        canActivate: [escritorioGuard],
        loadComponent: () =>
          import('./features/acordo/acordo.component').then((m) => m.AcordoComponent),
      },
      {
        path: 'templates-carta',
        canActivate: [escritorioGuard],
        loadComponent: () =>
          import('./features/template-carta/template-carta.component').then(
            (m) => m.TemplateCartaComponent
          ),
      },
      // ─── Multitenancy (todos os usuários) ───────────────
      {
        path: 'entidades',
        loadComponent: () =>
          import('./features/entidade/entidade.component').then((m) => m.EntidadeComponent),
      },
      {
        path: 'escolas',
        loadComponent: () =>
          import('./features/escola/escola.component').then((m) => m.EscolaComponent),
      },
      {
        path: 'responsaveis',
        loadComponent: () =>
          import('./features/responsavel/responsavel.component').then((m) => m.ResponsavelComponent),
      },
      {
        path: 'andamentos',
        loadComponent: () =>
          import('./features/andamento/andamento.component').then((m) => m.AndamentoComponent),
      },
      {
        path: 'lugares',
        loadComponent: () =>
          import('./features/lugar/lugar.component').then((m) => m.LugarComponent),
      },
      {
        path: 'posicoes-cheque',
        loadComponent: () =>
          import('./features/posicao-cheque/posicao-cheque.component').then(
            (m) => m.PosicaoChequeComponent
          ),
      },
      {
        path: 'posicoes-contrato',
        loadComponent: () =>
          import('./features/posicao-contrato/posicao-contrato.component').then(
            (m) => m.PosicaoContratoComponent
          ),
      },
      // ─── SuperUser only ─────────────────────────────────
      // Usuários: cadastro feito no admin do Django (BackEndPy não tem API de usuários)
      {
        path: 'escritorios',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/escritorio/escritorio.component').then((m) => m.EscritorioComponent),
      },
      {
        path: 'alineas',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/alinea/alinea.component').then((m) => m.AlineaComponent),
      },
      {
        path: 'bancos',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/banco/banco.component').then((m) => m.BancoComponent),
      },
      {
        path: 'tipos-cobranca',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/tipo-cobranca/tipo-cobranca.component').then(
            (m) => m.TipoCobrancaComponent
          ),
      },
      {
        path: 'indices',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/indice/indice.component').then((m) => m.IndiceComponent),
      },
      {
        path: 'importacao',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/importacao/importacao.component').then((m) => m.ImportacaoComponent),
      },
      {
        path: 'envios',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/envios/envios.component').then((m) => m.EnviosComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
