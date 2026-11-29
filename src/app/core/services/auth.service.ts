import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CurrentUser,
  JwtClaims,
  LoginRequest,
  TokenPair,
  TokenRefresh,
} from '../models/auth.model';

const ACCESS_KEY = 'ce_access';
const REFRESH_KEY = 'ce_refresh';

/**
 * Autenticação com o BackEndPy (Django + simplejwt).
 * - Login:   POST /api/accounts/token/          { username, password } → { access, refresh }
 * - Refresh: POST /api/accounts/token/refresh/  { refresh }            → { access }
 * Os dados do usuário vêm dos claims do token (não há endpoint "me").
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly baseUrl = `${environment.apiUrl}/accounts/token`;

  private readonly _currentUser = signal<CurrentUser | null>(this.restoreUser());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);
  /**
   * Vem do claim is_superuser do token (accounts/tokens.py).
   * Token sem o claim (emitido antes da mudança) conta como NÃO superusuário.
   */
  readonly isSuperuser = computed(() => this._currentUser()?.isSuperuser === true);
  readonly hasEscritorio = computed(() => !!this._currentUser()?.escritorioId);
  readonly escritorioId = computed(() => this._currentUser()?.escritorioId ?? null);
  readonly userId = computed(() => this._currentUser()?.userId ?? null);

  login(credentials: LoginRequest): Observable<CurrentUser> {
    return this.http.post<TokenPair>(`${this.baseUrl}/`, credentials).pipe(
      tap((res) => {
        localStorage.setItem(ACCESS_KEY, res.access);
        localStorage.setItem(REFRESH_KEY, res.refresh);
      }),
      map((res) => {
        const user = this.userFromToken(res.access);
        if (!user) throw new Error('Token inválido recebido do servidor.');
        this._currentUser.set(user);
        return user;
      })
    );
  }

  /** Obtém um novo access token usando o refresh token. */
  refresh(): Observable<string> {
    const refresh = this.getRefreshToken();
    return this.http.post<TokenRefresh>(`${this.baseUrl}/refresh/`, { refresh }).pipe(
      map((res) => {
        localStorage.setItem(ACCESS_KEY, res.access);
        const user = this.userFromToken(res.access);
        if (user) this._currentUser.set(user);
        return res.access;
      })
    );
  }

  /** Logout apenas no cliente: o BackEndPy não tem endpoint de logout. */
  logout(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    this._currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  hasValidRefreshToken(): boolean {
    const claims = this.decode(this.getRefreshToken());
    return !!claims && claims.exp * 1000 > Date.now();
  }

  isAuthUrl(url: string): boolean {
    return url.startsWith(this.baseUrl);
  }

  private restoreUser(): CurrentUser | null {
    // Sessão só vale enquanto o refresh token não expirou
    if (!this.hasValidRefreshToken()) {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
      return null;
    }
    return this.userFromToken(this.getToken() ?? this.getRefreshToken());
  }

  private userFromToken(token: string | null): CurrentUser | null {
    const claims = this.decode(token);
    if (!claims) return null;
    return {
      userId: Number(claims.user_id),
      username: claims.username,
      // Nome do cadastro quando existir; senão o login
      fullName: claims.nome?.trim() || claims.username,
      isSuperuser: typeof claims.is_superuser === 'boolean' ? claims.is_superuser : null,
      escritorioId: claims.escritorio_id ?? null,
      escritorioNome: claims.nome_escritorio ?? null,
    };
  }

  private decode(token: string | null): JwtClaims | null {
    if (!token) return null;
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '='))
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join('')
      );
      return JSON.parse(json) as JwtClaims;
    } catch {
      return null;
    }
  }
}
