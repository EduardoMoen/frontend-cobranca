import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import {
  MAT_FORM_FIELD_DEFAULT_OPTIONS,
  MatFormFieldDefaultOptions,
  MatFormFieldModule,
} from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Observable, catchError, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { DEFAULT_PAGE_SIZE } from '../../core/models/common.model';
import {
  AcordoDetalhe,
  AcordoDivida,
  AcordoResumo,
  AcordoSave,
  Entidade,
  ResponsavelOption,
} from '../../core/models/entities.model';
import { AcordoService, DividaService, EntidadeService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ResponsavelAutocompleteComponent } from '../../shared/components/responsavel-autocomplete/responsavel-autocomplete.component';
import { MoneyInputDirective } from '../../shared/directives/money-input.directive';

type ParcelaGroup = FormGroup<{
  vencimento: FormControl<string | null>;
  valor: FormControl<number | null>;
  dataPagamento: FormControl<string | null>;
}>;

const today = (): string => new Date().toISOString().substring(0, 10);

/** Soma o número de meses a uma data 'yyyy-MM-dd' (mantém o dia quando possível). */
function addMonths(date: string, months: number): string {
  const [y, m, d] = date.substring(0, 10).split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().substring(0, 10);
}

const round2 = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100;

@Component({
  selector: 'app-acordo',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    CurrencyPipe,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatTableModule,
    MatPaginatorModule,
    MatProgressBarModule,
    ResponsavelAutocompleteComponent,
    MoneyInputDirective,
  ],
  providers: [
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      // floatLabel 'always': rótulo fixo no alto (este provider substitui o global do app.config)
      useValue: { appearance: 'outline', subscriptSizing: 'dynamic', floatLabel: 'always' } satisfies MatFormFieldDefaultOptions,
    },
  ],
  templateUrl: './acordo.component.html',
  styleUrl: './acordo.component.scss',
})
export class AcordoComponent implements OnInit {
  private readonly acordoService = inject(AcordoService);
  private readonly dividaService = inject(DividaService);
  private readonly entidadeService = inject(EntidadeService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly entidades = signal<Entidade[]>([]);

  // ─── Cabeçalho do acordo ────────────────────────────────
  readonly form = new FormGroup({
    entidadeId: new FormControl<string | null>(null, Validators.required),
    responsavelId: new FormControl<string | null>({ value: null, disabled: true }, Validators.required),
    data: new FormControl<string | null>(today(), Validators.required),
    valor: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
  });

  readonly current = signal<AcordoDetalhe | null>(null);
  readonly isNew = computed(() => this.current() === null);
  /** Acordo com parcela baixada: somente leitura (o servidor também bloqueia). */
  readonly readOnly = computed(() => !!this.current()?.temBaixas);
  readonly saving = signal(false);
  readonly responsavelOption = signal<ResponsavelOption | null>(null);
  /** Espelho da entidade escolhida, para o autocomplete e a busca de dívidas. */
  readonly entidadeAtual = signal<string | null>(null);

  // ─── Dívidas do acordo (memória até Gravar) ─────────────
  readonly dividas = signal<AcordoDivida[]>([]);
  readonly dividasAlteradas = signal(false);
  readonly dividaColumns = [
    'numeroCobranca', 'parcela', 'entidadeNome', 'responsavelNome', 'dataVencimento', 'valorCobranca', 'nomeAluno', 'acoes',
  ];
  /** Responsável cujas dívidas são listadas para escolha (da entidade do acordo). */
  readonly buscaForm = new FormGroup({
    responsavelId: new FormControl<string | null>({ value: null, disabled: true }),
  });
  readonly buscando = signal(false);
  /** Dívidas do responsável escolhido na busca. */
  readonly dividasResponsavel = signal<AcordoDivida[]>([]);
  readonly dividaEscolhaColumns = ['selecionar', 'numeroCobranca', 'parcela', 'dataVencimento', 'valorCobranca', 'nomeAluno', 'situacao'];
  /** Ids das dívidas que já estão no acordo (marca as caixas da lista). */
  readonly idsNoAcordo = computed(() => new Set(this.dividas().map((d) => d.id)));
  readonly totalDividas = computed(() => round2(this.dividas().reduce((s, d) => s + d.valorCobranca, 0)));

  // ─── Parcelas (acordo_parcela, memória até Gravar) ──────
  readonly parcelas = new FormArray<ParcelaGroup>([]);
  /** Linhas que já têm baixa (não podem ser alteradas nem removidas). */
  readonly parcelasBaixadas = signal<boolean[]>([]);
  readonly parcelaColumns = ['numero', 'vencimento', 'valor', 'dataPagamento', 'acoes'];
  /** Força a tabela de parcelas a redesenhar quando linhas entram/saem. */
  readonly parcelaRows = signal<ParcelaGroup[]>([]);

  private readonly parcelasValor = toSignal(
    this.parcelas.valueChanges.pipe(
      startWith(null),
      map(() => this.parcelas.getRawValue().map((p) => p.valor ?? 0))
    ),
    { initialValue: [] as number[] }
  );
  private readonly valorAcordo = toSignal(
    this.form.controls.valor.valueChanges.pipe(startWith(this.form.controls.valor.value)),
    { initialValue: null as number | null }
  );
  readonly totalParcelas = computed(() =>
    round2(this.parcelasValor().reduce((s, v) => s + v, 0))
  );
  /** Valor do acordo - soma das parcelas (0 = fechado). */
  readonly diferenca = computed(() => round2((this.valorAcordo() ?? 0) - this.totalParcelas()));

  // ─── Grid de acordos ────────────────────────────────────
  readonly filterForm = new FormGroup({
    entidadeId: new FormControl<string | null>(null),
    responsavelId: new FormControl<string | null>(null),
  });
  readonly gridColumns = ['data', 'responsavelNome', 'valor', 'qtdDividas', 'qtdParcelas', 'qtdPagas'];
  readonly items = signal<AcordoResumo[]>([]);
  readonly totalCount = signal(0);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly pageIndex = signal(0);
  readonly loadingGrid = signal(false);
  readonly selectedId = signal<string | null>(null);

  constructor() {
    // Responsável escolhido na busca: lista as dívidas dele na entidade do acordo
    this.buscaForm.controls.responsavelId.valueChanges
      .pipe(
        distinctUntilChanged(),
        switchMap((responsavelId) => {
          const entidadeId = this.form.controls.entidadeId.value;
          if (!responsavelId || !entidadeId) {
            this.buscando.set(false);
            return of([] as AcordoDivida[]);
          }
          this.buscando.set(true);
          return this.dividaService
            .listarParaAcordo(entidadeId, responsavelId)
            .pipe(catchError(() => of([] as AcordoDivida[])));
        }),
        takeUntilDestroyed()
      )
      .subscribe((list) => {
        this.buscando.set(false);
        this.dividasResponsavel.set(list);
      });
  }

  ngOnInit(): void {
    this.entidadeService.getCombo().subscribe((list) => this.entidades.set(list));
    this.loadPage(0);
  }

  // ═══════════════════════════════════════════════════════
  // Grid
  // ═══════════════════════════════════════════════════════

  search(): void {
    this.loadPage(0);
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.loadPage(0);
  }

  onFilterEntidadeChange(): void {
    this.filterForm.controls.responsavelId.setValue(null);
  }

  onPage(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.loadPage(event.pageIndex);
  }

  private loadPage(page: number): void {
    const f = this.filterForm.getRawValue();
    this.loadingGrid.set(true);
    this.acordoService
      .getAll({ entidadeId: f.entidadeId, responsavelId: f.responsavelId, page: page + 1, pageSize: this.pageSize() })
      .subscribe({
        next: (r) => {
          this.loadingGrid.set(false);
          this.items.set(r.items);
          this.totalCount.set(r.totalCount);
          this.pageIndex.set(page);
        },
        error: () => this.loadingGrid.set(false),
      });
  }

  onRowClick(item: AcordoResumo): void {
    if (item.id === this.selectedId()) return;
    this.confirmDiscard().subscribe((ok) => {
      if (ok) this.loadAcordo(item.id);
    });
  }

  // ═══════════════════════════════════════════════════════
  // Acordo
  // ═══════════════════════════════════════════════════════

  private loadAcordo(id: string): void {
    this.acordoService.detalhe(id).subscribe((a) => {
      this.current.set(a);
      this.selectedId.set(a.id);
      this.responsavelOption.set({ id: a.responsavelId, nome: a.responsavelNome, cpf: a.responsavelCpf });
      this.form.reset({ entidadeId: a.entidadeId, responsavelId: a.responsavelId, data: a.data, valor: a.valor });
      this.dividas.set(a.dividas);
      this.dividasAlteradas.set(false);
      this.setParcelas(a.parcelas.map((p) => ({ ...p })));
      this.buscaForm.reset({ responsavelId: null });
      this.updateLocks();
    });
  }

  newAcordo(confirm = true): void {
    const proceed = (): void => {
      this.current.set(null);
      this.selectedId.set(null);
      this.responsavelOption.set(null);
      this.form.reset({ entidadeId: null, responsavelId: null, data: today(), valor: null });
      this.dividas.set([]);
      this.dividasAlteradas.set(false);
      this.setParcelas([]);
      this.buscaForm.reset();
      this.updateLocks();
    };
    if (!confirm) return proceed();
    this.confirmDiscard().subscribe((ok) => ok && proceed());
  }

  cancel(): void {
    const a = this.current();
    if (a) this.loadAcordo(a.id);
    else this.newAcordo(false);
  }

  /** Entidade escolhida: trava a entidade, libera o responsável e sugere a entidade na busca de dívidas. */
  onEntidadeSelected(): void {
    this.form.controls.responsavelId.setValue(null);
    this.buscaForm.reset({ responsavelId: null });
    this.updateLocks();
  }

  /** Entidade travada depois de informada; responsável só depois da entidade; tudo travado se somente leitura. */
  private updateLocks(): void {
    const c = this.form.controls;
    const entidadeId = c.entidadeId.value || null;
    this.entidadeAtual.set(entidadeId);

    if (entidadeId || this.readOnly()) c.entidadeId.disable({ emitEvent: false });
    else c.entidadeId.enable({ emitEvent: false });

    const editavel = !this.readOnly();
    for (const ctrl of [c.responsavelId]) {
      if (entidadeId && editavel) ctrl.enable({ emitEvent: false });
      else ctrl.disable({ emitEvent: false });
    }
    for (const ctrl of [c.data, c.valor]) {
      if (editavel) ctrl.enable({ emitEvent: false });
      else ctrl.disable({ emitEvent: false });
    }
    // Busca de dívidas: só com a entidade do acordo definida
    if (editavel && entidadeId) this.buscaForm.enable({ emitEvent: false });
    else this.buscaForm.disable({ emitEvent: false });
    this.applyParcelaLocks();
  }

  isDirty(): boolean {
    return this.form.dirty || this.parcelas.dirty || this.dividasAlteradas();
  }

  // ─── Dívidas ────────────────────────────────────────────

  /** Dívida vinculada a OUTRO acordo (não pode ser escolhida). */
  emOutroAcordo(divida: AcordoDivida): boolean {
    const atual = this.current();
    return divida.emAcordo === true && (!atual || divida.acordoId !== atual.id);
  }

  /** Marcar na lista inclui a dívida no acordo; desmarcar retira. */
  toggleDivida(divida: AcordoDivida, marcada: boolean): void {
    if (this.readOnly()) return;
    if (!marcada) {
      this.removerDivida(divida);
      return;
    }
    if (this.idsNoAcordo().has(divida.id)) return;
    if (this.emOutroAcordo(divida)) {
      const quando = divida.acordoData ? ` de ${divida.acordoData.split('-').reverse().join('/')}` : '';
      this.notification.error(`A dívida ${divida.numeroCobranca} já está vinculada a outro acordo${quando}.`);
      return;
    }
    const responsavelId = this.form.controls.responsavelId.value;
    if (responsavelId && divida.responsavelId !== responsavelId) {
      this.notification.info(
        `Atenção: a dívida ${divida.numeroCobranca} é de outro responsável (${divida.responsavelNome}).`
      );
    }
    this.dividas.update((list) => [...list, divida]);
    this.dividasAlteradas.set(true);
  }

  /** Inclui no acordo todas as dívidas livres da lista. */
  marcarTodas(): void {
    for (const d of this.dividasResponsavel()) {
      if (!this.idsNoAcordo().has(d.id) && !this.emOutroAcordo(d)) this.toggleDivida(d, true);
    }
  }

  removerDivida(divida: AcordoDivida): void {
    this.dividas.update((list) => list.filter((d) => d.id !== divida.id));
    this.dividasAlteradas.set(true);
  }

  // ─── Parcelas ───────────────────────────────────────────

  adicionarParcela(): void {
    const rows = this.parcelas.getRawValue();
    const ultima = rows.length ? rows[rows.length - 1].vencimento : null;
    const base = ultima ?? this.form.controls.data.value ?? today();
    const restante = this.diferenca();

    this.parcelas.push(this.parcelaGroup({
      vencimento: ultima ? addMonths(base, 1) : base,
      valor: restante > 0 ? restante : null,
      dataPagamento: null,
    }));
    this.parcelasBaixadas.update((list) => [...list, false]);
    this.parcelas.markAsDirty();
    this.parcelaRows.set([...this.parcelas.controls]);
  }

  removerParcela(index: number): void {
    if (this.parcelasBaixadas()[index]) return;
    this.parcelas.removeAt(index);
    this.parcelasBaixadas.update((list) => list.filter((_, i) => i !== index));
    this.parcelas.markAsDirty();
    this.parcelaRows.set([...this.parcelas.controls]);
  }

  private setParcelas(parcelas: { vencimento: string; valor: number; dataPagamento: string | null; baixada?: boolean }[]): void {
    this.parcelas.clear({ emitEvent: false });
    for (const p of parcelas) this.parcelas.push(this.parcelaGroup(p), { emitEvent: false });
    this.parcelasBaixadas.set(parcelas.map((p) => !!p.baixada));
    this.parcelas.updateValueAndValidity();
    this.parcelas.markAsPristine();
    this.parcelaRows.set([...this.parcelas.controls]);
  }

  private parcelaGroup(p: { vencimento: string | null; valor: number | null; dataPagamento: string | null }): ParcelaGroup {
    return new FormGroup({
      vencimento: new FormControl<string | null>(p.vencimento, Validators.required),
      valor: new FormControl<number | null>(p.valor, [Validators.required, Validators.min(0.01)]),
      dataPagamento: new FormControl<string | null>(p.dataPagamento),
    });
  }

  private applyParcelaLocks(): void {
    const baixadas = this.parcelasBaixadas();
    this.parcelas.controls.forEach((group, i) => {
      if (this.readOnly() || baixadas[i]) group.disable({ emitEvent: false });
      else group.enable({ emitEvent: false });
    });
  }

  // ─── Gravar / Excluir ───────────────────────────────────

  save(): void {
    if (this.readOnly()) return;

    this.form.markAllAsTouched();
    this.parcelas.markAllAsTouched();
    if (this.form.invalid || this.parcelas.invalid) {
      this.notification.error('Verifique os campos obrigatórios do acordo e das parcelas.');
      return;
    }
    if (this.dividas().length === 0) {
      this.notification.error('Adicione ao menos uma dívida ao acordo.');
      return;
    }
    if (this.parcelas.length === 0) {
      this.notification.error('Adicione ao menos uma parcela ao acordo.');
      return;
    }

    const diferenca = this.diferenca();
    const confirmacao: Observable<boolean> =
      diferenca === 0
        ? of(true)
        : this.dialog
            .open(ConfirmDialogComponent, {
              width: '440px',
              data: {
                title: 'Parcelas não fecham com o acordo',
                message:
                  `A soma das parcelas difere do valor do acordo em ${this.formatMoney(Math.abs(diferenca))} ` +
                  `(${diferenca > 0 ? 'faltam' : 'sobram'}). Gravar mesmo assim?`,
                confirmText: 'Gravar',
              } satisfies ConfirmDialogData,
            })
            .afterClosed()
            .pipe(map((r) => r === true));

    confirmacao.subscribe((ok) => {
      if (ok) this.doSave();
    });
  }

  private doSave(): void {
    const v = this.form.getRawValue();
    const dto: AcordoSave = {
      responsavelId: v.responsavelId!,
      data: v.data!,
      valor: v.valor!,
      parcelas: this.parcelas.getRawValue().map((p) => ({
        vencimento: p.vencimento!,
        valor: p.valor!,
        dataPagamento: p.dataPagamento || null,
      })),
      dividaIds: this.dividas().map((d) => d.id),
    };

    const atual = this.current();
    this.saving.set(true);
    this.acordoService.salvar(atual?.id ?? null, dto).subscribe({
      next: (id) => {
        this.saving.set(false);
        this.notification.success(atual ? 'Acordo atualizado.' : 'Acordo gravado.');
        this.form.markAsPristine();
        this.parcelas.markAsPristine();
        this.dividasAlteradas.set(false);
        this.loadAcordo(id);
        this.loadPage(this.pageIndex());
      },
      // A mensagem de erro já é exibida pelo interceptor
      error: () => this.saving.set(false),
    });
  }

  remove(): void {
    const a = this.current();
    if (!a || this.readOnly()) return;

    this.dialog
      .open(ConfirmDialogComponent, {
        width: '440px',
        data: {
          title: 'Excluir acordo',
          message:
            `Excluir o acordo de ${a.responsavelNome}? As ${a.parcelas.length} parcela(s) serão apagadas ` +
            `e as ${a.dividas.length} dívida(s) voltam a ficar sem acordo.`,
          confirmText: 'Excluir',
        } satisfies ConfirmDialogData,
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.acordoService.delete(a.id).subscribe(() => {
          this.notification.success('Acordo excluído.');
          this.newAcordo(false);
          this.loadPage(this.pageIndex());
        });
      });
  }

  // ─── Auxiliares ─────────────────────────────────────────

  private confirmDiscard(): Observable<boolean> {
    if (!this.isDirty()) return of(true);
    return this.dialog
      .open(ConfirmDialogComponent, {
        width: '420px',
        data: {
          title: 'Alterações não salvas',
          message: 'Existem alterações não gravadas neste acordo. Deseja descartá-las?',
          confirmText: 'Descartar',
        } satisfies ConfirmDialogData,
      })
      .afterClosed()
      .pipe(map((r) => r === true));
  }

  private formatMoney(value: number): string {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
