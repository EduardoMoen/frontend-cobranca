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
  /** Não é emitido hoje pelo BackEndPy; usado se for adicionado no futuro. */
  is_superuser?: boolean;
}

export interface CurrentUser {
  userId: number;
  username: string;
  fullName: string;
  /**
   * true/false quando o token informa is_superuser.
   * null quando o backend não envia esse claim (comportamento atual do BackEndPy).
   */
  isSuperuser: boolean | null;
  escritorioId: string | null;
  escritorioNome: string | null;
}
