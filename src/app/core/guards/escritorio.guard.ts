import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

/**
 * Permite acesso apenas a usuários com escritório definido.
 * Usado em telas cujos dados pertencem a um escritório (ex.: Dívidas).
 * O backend aplica a mesma regra (policy TemEscritorio).
 */
export const escritorioGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notification = inject(NotificationService);

  if (auth.hasEscritorio()) {
    return true;
  }

  notification.error('Esta tela requer um usuário vinculado a um escritório.');
  return router.createUrlTree(['/dashboard']);
};
