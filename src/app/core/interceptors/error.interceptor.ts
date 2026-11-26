import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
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
function extractMessage(error: HttpErrorResponse): string | null {
  const body = error.error;
  if (!body || typeof body !== 'object') return null;

  if (typeof body.detail === 'string') return translate(body.detail);
  if (typeof body.error === 'string') return body.error;

  const parts: string[] = [];
  for (const [field, value] of Object.entries(body as Record<string, unknown>)) {
    const messages = Array.isArray(value) ? value : [value];
    const text = messages.filter((m) => typeof m === 'string').map((m) => translate(m as string)).join(' ');
    if (!text) continue;
    parts.push(field === 'non_field_errors' ? text : `${field}: ${text}`);
  }
  return parts.length ? parts.join(' | ') : null;
}

/**
 * Tratamento centralizado de erros HTTP.
 * Exibe mensagem padronizada e desloga quando a sessão não pode ser renovada.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notification = inject(NotificationService);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let message = extractMessage(error) ?? 'Ocorreu um erro inesperado.';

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
          // O BackEndPy usa on_delete=PROTECT e constraints únicas sem validação prévia:
          // essas situações chegam como erro 500.
          message =
            req.method === 'DELETE'
              ? 'Não foi possível excluir: o registro possui vínculos com outros dados.'
              : 'O servidor recusou a operação. Verifique se o registro já existe (ex.: CPF ou nº da cobrança repetido).';
          break;
      }

      notification.error(message);
      return throwError(() => error);
    })
  );
};
