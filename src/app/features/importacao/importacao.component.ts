import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, finalize } from 'rxjs';
import { ImportacaoService } from '../../core/services/domain.services';
import { ImportarResult } from '../../core/services/importacao.service';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog.component';

type Acao = 'limpar' | 'importar' | 'importarStatus2' | 'validarResponsavel' | 'validarDivida';

interface Linha {
  label: string;
  valor: number;
  destaque?: 'warn';
}

@Component({
  selector: 'app-importacao',
  imports: [DatePipe, MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './importacao.component.html',
  styleUrl: './importacao.component.scss',
})
export class ImportacaoComponent {
  private readonly service = inject(ImportacaoService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  /** Ação em andamento (uma por vez: as etapas dependem umas das outras). */
  readonly executando = signal<Acao | null>(null);
  readonly resultados = signal<Partial<Record<Acao, Linha[]>>>({});
  readonly concluidoEm = signal<Partial<Record<Acao, Date>>>({});

  limpar(): void {
    const data: ConfirmDialogData = {
      title: 'Limpar Importação',
      message:
        'Apagar todos os boletos, telefones e responsáveis importados? ' +
        'Os cadastros de Responsáveis e Dívidas não são alterados.',
      confirmText: 'Limpar',
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, width: '440px' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.executar(
          'limpar',
          this.service.limpar(),
          (r) => [
            { label: 'Boletos apagados', valor: r.boletos_apagados },
            { label: 'Telefones apagados', valor: r.telefones_apagados },
            { label: 'Responsáveis apagados', valor: r.responsaveis_apagados },
          ],
          'Importação limpa.',
        );
      });
  }

  importar(): void {
    this.executar(
      'importar',
      this.service.importar(),
      (r) => this.linhasImportacao(r),
      'Importação concluída.',
    );
  }

  /** Mesma importação, filtrada na API externa por StatusCobranca=2. */
  importarStatus2(): void {
    this.executar(
      'importarStatus2',
      this.service.importarStatus2(),
      (r) => this.linhasImportacao(r),
      'Importação (StatusCobranca=2) concluída.',
    );
  }

  validarResponsavel(): void {
    this.executar(
      'validarResponsavel',
      this.service.validarResponsaveis(),
      (r) => this.linhasValidacao(r),
      'Validação de responsáveis concluída.',
    );
  }

  validarDivida(): void {
    this.executar(
      'validarDivida',
      this.service.validarBoletos(),
      (r) => this.linhasValidacao(r),
      'Validação de dívidas concluída.',
    );
  }

  private linhasImportacao(r: ImportarResult): Linha[] {
    const linhas: Linha[] = [
      { label: 'Responsáveis recebidos', valor: r.total_recebidos },
      { label: 'Responsáveis importados', valor: r.total_importados },
    ];
    if (r.boletos_importados !== undefined) {
      linhas.push({ label: 'Boletos importados', valor: r.boletos_importados });
    }
    if (r.telefones_importados !== undefined) {
      linhas.push({ label: 'Telefones importados', valor: r.telefones_importados });
    }
    if (r.paginas !== undefined) {
      linhas.push({ label: 'Páginas lidas', valor: r.paginas });
    }
    if ((r.total_nao_obtidos ?? 0) > 0) {
      linhas.push({ label: 'Não obtidos', valor: r.total_nao_obtidos!, destaque: 'warn' });
    }
    return linhas;
  }

  private linhasValidacao(r: { criados: number; atualizados: number; erros: number }): Linha[] {
    return [
      { label: 'Criados', valor: r.criados },
      { label: 'Atualizados', valor: r.atualizados },
      { label: 'Erros', valor: r.erros, destaque: r.erros > 0 ? 'warn' : undefined },
    ];
  }

  /** Erros da API já são exibidos pelo errorInterceptor. */
  private executar<T>(acao: Acao, request: Observable<T>, linhas: (r: T) => Linha[], mensagem: string): void {
    if (this.executando()) return;
    this.executando.set(acao);
    this.resultados.update((atual) => ({ ...atual, [acao]: undefined }));
    this.concluidoEm.update((atual) => ({ ...atual, [acao]: undefined }));
    request.pipe(finalize(() => this.executando.set(null))).subscribe((r) => {
      this.resultados.update((atual) => ({ ...atual, [acao]: linhas(r) }));
      this.concluidoEm.update((atual) => ({ ...atual, [acao]: new Date() }));
      this.notification.success(mensagem);
    });
  }
}
