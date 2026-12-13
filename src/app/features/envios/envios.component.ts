import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, finalize } from 'rxjs';
import { EnviosService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';

type Acao = 'cobrancasEmail';

interface Linha {
  label: string;
  valor: string | number;
}

@Component({
  selector: 'app-envios',
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './envios.component.html',
  styleUrl: './envios.component.scss',
})
export class EnviosComponent {
  private readonly service = inject(EnviosService);
  private readonly notification = inject(NotificationService);

  /** Ação em andamento (uma por vez). */
  readonly executando = signal<Acao | null>(null);
  readonly resultados = signal<Partial<Record<Acao, Linha[]>>>({});

  enviarCobrancasEmail(): void {
    this.executar('cobrancasEmail', this.service.enviarCobrancasEmail(), (r) => [
      { label: 'E-mails enviados', valor: r.enviados },
      { label: 'Destinatário', valor: r.destinatario },
      { label: 'Assunto', valor: r.assunto },
    ], 'E-mail enviado.');
  }

  /** Erros da API já são exibidos pelo errorInterceptor. */
  private executar<T>(acao: Acao, request: Observable<T>, linhas: (r: T) => Linha[], mensagem: string): void {
    if (this.executando()) return;
    this.executando.set(acao);
    this.resultados.update((atual) => ({ ...atual, [acao]: undefined }));
    request.pipe(finalize(() => this.executando.set(null))).subscribe((r) => {
      this.resultados.update((atual) => ({ ...atual, [acao]: linhas(r) }));
      this.notification.success(mensagem);
    });
  }
}
