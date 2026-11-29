export interface LoginRequest {
  username: string;
  password: string;
}

/** Resposta de POST /api/accounts/token/ (simplejwt). */
export interface TokenPair {
  access: string;
  refresh: string;
}

/** Resposta de POST /api/accounts/token/refresh/. */
export interface TokenRefresh {
  access: string;
}

/** Claims do token emitido pelo BackEndPy (accounts/tokens.py). */
export interface JwtClaims {
  user_id: number | string;
  username: string;
  exp: number;
  escritorio_id?: string;
  nome_escritorio?: string;
  /** First name do usuário (só vem se estiver preenchido no admin). */
  nome?: string;
  /** is_superuser do usuário Django (tokens antigos não têm). */
  is_superuser?: boolean;
}

export interface CurrentUser {
  userId: number;
  username: string;
  fullName: string;
  /**
   * true/false quando o token informa is_superuser.
   * null quando o token não tem esse claim (token antigo): tratado como false.
   */
  isSuperuser: boolean | null;
  escritorioId: string | null;
  escritorioNome: string | null;
}
