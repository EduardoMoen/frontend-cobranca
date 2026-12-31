import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

/** Traduz as mensagens padrão (em inglês) do Django REST Framework / simplejwt. */
const TRANSLATIONS: Record<string, string> = {
  'No active account found with the given credentials': 'Usuário ou senha inválidos.',
  'Authentication credentials were not provided.': 'Faça login para continuar.',
  'Given token not valid for any token type': 'Sessão expirada. Faça login novamente.',
  'This field is required.': 'campo obrigatório.',
  'This field may not be blank.': 'campo obrigatório.',
  'This field may not be null.': 'campo obrigatório.',
  'Not found.': 'Registro não encontrado.',
  'No Divida matches the given query.': 'Dívida não encontrada.',
  'Invalid page.': 'Página inválida.',
};

const translate = (text: string): string => TRANSLATIONS[text] ?? text;

/**
 * Converte o corpo de erro do BackEndPy em uma mensagem legível.
 * Formatos possíveis: {"detail": "..."}, {"error": "..."}, {"campo": ["msg", ...]}.
 */
function extractMessageFromBody(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;

  const obj = body as Record<string, unknown>;
  if (typeof obj['detail'] === 'string') return translate(obj['detail']);
  if (typeof obj['error'] === 'string') return obj['error'];

  const parts: string[] = [];
  for (const [field, value] of Object.entries(obj)) {
    const messages = Array.isArray(value) ? value : [value];
    const text = messages.filter((m) => typeof m === 'string').map((m) => translate(m as string)).join(' ');
    if (!text) continue;
    parts.push(field === 'non_field_errors' ? text : `${field}: ${text}`);
  }
  return parts.length ? parts.join(' | ') : null;
}

/**
 * Tratamento centralizado de erros HTTP (incluindo respostas de erro em Blob).
 * Exibe mensagem padronizada e desloga quando a sessão não pode ser renovada.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notification = inject(NotificationService);
  const auth = inject(AuthService);

  const notify = (error: HttpErrorResponse, body: unknown): void => {
    let message = extractMessageFromBody(body) ?? 'Ocorreu um erro inesperado.';

    switch (error.status) {
      case 0:
        message = 'Não foi possível conectar ao servidor.';
        break;
      case 401:
        if (!auth.isAuthUrl(req.url)) {
          message = 'Sessão expirada. Faça login novamente.';
          auth.logout();
        }
        break;
      case 403:
        message = 'Você não tem permissão para esta ação.';
        break;
      case 500:
        message =
          req.method === 'DELETE'
            ? 'Não foi possível excluir: o registro possui vínculos com outros dados.'
            : 'O servidor recusou a operação. Verifique se o registro já existe (ex.: CPF ou nº da cobrança repetido).';
        break;
    }

    notification.error(message);
  };

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.error instanceof Blob && error.error.type.includes('json')) {
        return from(error.error.text()).pipe(
          switchMap((text) => {
            let parsed: unknown = null;
            try {
              parsed = JSON.parse(text);
            } catch {
              parsed = null;
            }
            notify(error, parsed);
            return throwError(() => error);
          })
        );
      }

      notify(error, error.error);
      return throwError(() => error);
    })
  );
};
