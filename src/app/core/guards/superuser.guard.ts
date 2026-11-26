import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

/**
 * Permite acesso apenas a SuperUsers.
 * Usado nos cadastros restritos (usuários, alíneas, bancos, etc.).
 */
export const superuserGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notification = inject(NotificationService);

  if (auth.isSuperuser()) {
    return true;
  }

  notification.error('Acesso restrito a administradores.');
  router.navigate(['/dashboard']);
  return false;
};
