import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, shareReplay, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/** Refresh em andamento, compartilhado entre requisições que falharem ao mesmo tempo. */
let refreshInFlight: Observable<string> | null = null;

const withToken = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

/**
 * Anexa o JWT (Bearer) nas chamadas ao BackEndPy.
 * Se o access token expirar (401), renova com o refresh token e repete a requisição uma vez.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  // Só envia o token para a própria API; as rotas de token não usam Bearer
  if (!req.url.startsWith(environment.apiUrl) || auth.isAuthUrl(req.url)) {
    return next(req);
  }

  return next(withToken(req, auth.getToken())).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !auth.hasValidRefreshToken()) {
        return throwError(() => error);
      }

      refreshInFlight ??= auth.refresh().pipe(shareReplay(1));

      return refreshInFlight.pipe(
        switchMap((token) => {
          refreshInFlight = null;
          return next(withToken(req, token));
        }),
        catchError((refreshError) => {
          refreshInFlight = null;
          return throwError(() => (refreshError instanceof HttpErrorResponse ? error : refreshError));
        })
      );
    })
  );
};
