import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { Observable, filter, forkJoin, map, of, switchMap } from 'rxjs';
import { DEFAULT_PAGE_SIZE } from '../../core/models/common.model';
import {
  Alinea,
  Andamento,
  Banco,
  Divida,
  DividaListItem,
  DividaSave,
  Entidade,
  Escola,
  Lugar,
  PosicaoCheque,
  PosicaoContrato,
  ResponsavelOption,
  TipoCobranca,
} from '../../core/models/entities.model';
import {
  AlineaService,
  AndamentoService,
  BancoService,
  DividaDocumento,
  DividaService,
  EntidadeService,
  EscolaService,
  IndiceService,
  LugarService,
  PosicaoChequeService,
  PosicaoContratoService,
  ResponsavelService,
  TipoCobrancaService,
} from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ResponsavelAutocompleteComponent } from '../../shared/components/responsavel-autocomplete/responsavel-autocomplete.component';
import { MoneyInputDirective } from '../../shared/directives/money-input.directive';

/** Valores iniciais de um registro novo (todas as chaves de DividaSave). */
const EMPTY_DIVIDA: DividaSave = {
  entidadeId: '', responsavelId: '', tipoCobrancaId: 0, numeroCobranca: '',
  bancoId: null, agencia: null, conta: null, alineaId: null,
  dataVencimento: '', valorCobranca: 0, valorCobrancaAcao: null, statusValorAcao: null,
  parcela: null, valorMulta: null, valorJuro: null,
  dataAcertoMantenedora: null, valorPago: null, numeroContrato: null, responsavelAtualId: null,
  statusBolsista: null, statusEstornado: null, codigoAluno: null, nomeAluno: null, serie: null, ano: null,
  escolaId: null,
  dataInicioJuro: null, dataAcertoJw: null, numeroDias: null,
  mesInicioCorrecao: null, anoInicioCorrecao: null, indiceInicial: null,
  mesFimCorrecao: null, anoFimCorrecao: null, indiceFinal: null, valorCorrigido: null,
  percentualMulta: null, valorMultaJw: null, percentualJuros: null, valorJuroJw: null, valorSubtotal: null,
  percentualHonorarios: null, valorHonorarios: null, valorTotal: null,
  statusPagoJw: null, dataPagoJw: null, valorCobrado: null,
  numeroRecibo: null, nomeResponsavelCobranca: null,
  posicaoContratoId: null, posicaoChequeId: null, andamentoId: null, lugarId: null,
  statusAcao: null, statusSpcNaoEnviar: null, statusNaoEnviarCarta: null, statusAcordo: null,
  statusSpcBaixaManual: null, statusSpcBaixar: null,
  pasta: null, numeroVara: null, numeroProcesso: null, dataAcao: null,
  dataSpcEnvio: null, statusSpcEnvio: null, dataSpcBaixa: null, statusSpcBaixa: null,
  remessaSpcEnvio: null, remessaSpcBaixa: null, dataAcertoJwMantenedora: null,
  obsJw: null, obsResponsavel: null,
  dataResponsavelCobranca: null, statusCancelado: null,
};

/** Campos que não podem ser enviados vazios ('' vira null no envio). */
const REQUIRED_KEYS: (keyof DividaSave)[] = [
  'entidadeId', 'responsavelId', 'tipoCobrancaId', 'numeroCobranca', 'dataVencimento', 'valorCobranca',
];

/** Percentuais padrão aplicados quando o campo recebe o foco vazio. */
const DEFAULT_PERCENTUAL_MULTA = 1;
const DEFAULT_PERCENTUAL_JUROS = 2;
const DEFAULT_PERCENTUAL_HONORARIOS = 10;

/** Tamanho das listas de apoio (combos). */
const COMBO_PAGE_SIZE = 1000;

type DividaControls = { [K in keyof DividaSave]: FormControl<DividaSave[K] | null> };

@Component({
  selector: 'app-divida',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    CurrencyPipe,
    MatCardModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatTableModule,
    MatPaginatorModule,
    MatProgressBarModule,
    ResponsavelAutocompleteComponent,
    MoneyInputDirective,
  ],
  providers: [
    // Espaço da mensagem de erro só aparece quando há erro: reduz a altura das linhas
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      // floatLabel 'always': rótulo fixo no alto (este provider substitui o global do app.config)
      useValue: { appearance: 'outline', subscriptSizing: 'dynamic', floatLabel: 'always' } satisfies MatFormFieldDefaultOptions,
    },
  ],
  templateUrl: './divida.component.html',
  styleUrl: './divida.component.scss',
})
export class DividaComponent implements OnInit {
  private readonly dividaService = inject(DividaService);
  private readonly entidadeService = inject(EntidadeService);
  private readonly tipoCobrancaService = inject(TipoCobrancaService);
  private readonly bancoService = inject(BancoService);
  private readonly alineaService = inject(AlineaService);
  private readonly escolaService = inject(EscolaService);
  private readonly posicaoContratoService = inject(PosicaoContratoService);
  private readonly posicaoChequeService = inject(PosicaoChequeService);
  private readonly andamentoService = inject(AndamentoService);
  private readonly lugarService = inject(LugarService);
  private readonly indiceService = inject(IndiceService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly responsavelService = inject(ResponsavelService);
  private readonly destroyRef = inject(DestroyRef);

  // ─── Combos ─────────────────────────────────────────────
  readonly entidades = signal<Entidade[]>([]);
  readonly tiposCobranca = signal<TipoCobranca[]>([]);
  readonly bancos = signal<Banco[]>([]);
  readonly alineas = signal<Alinea[]>([]);
  readonly escolas = signal<Escola[]>([]);
  readonly posicoesContrato = signal<PosicaoContrato[]>([]);
  readonly posicoesCheque = signal<PosicaoCheque[]>([]);
  readonly andamentos = signal<Andamento[]>([]);
  readonly lugares = signal<Lugar[]>([]);

  /** Entidade do registro atual (espelho do controle, para uso em computed). */
  private readonly entidadeAtual = signal<string | null>(null);
  /** Escolas disponíveis no combo: somente as da entidade da dívida. */
  readonly escolasDaEntidade = computed(() => {
    const entidadeId = this.entidadeAtual();
    return entidadeId ? this.escolas().filter((e) => e.entidadeId === entidadeId) : [];
  });

  // ─── Formulário (abas) ──────────────────────────────────
  readonly form = this.buildForm();
  readonly current = signal<Divida | null>(null);
  readonly isNew = signal(true);
  readonly saving = signal(false);
  readonly responsavelOption = signal<ResponsavelOption | null>(null);
  readonly responsavelAtualOption = signal<ResponsavelOption | null>(null);

  // ─── Filtros do grid ────────────────────────────────────
  readonly filterForm = new FormGroup({
    entidadeId: new FormControl<string | null>(null),
    responsavelId: new FormControl<string | null>(null),
    // Filtros oferecidos pelo BackEndPy: entidade, responsável, nº da cobrança, aluno e ano
    numeroCobranca: new FormControl<string | null>(null),
    /** Código exato do aluno ou parte do nome. */
    aluno: new FormControl<string | null>(null),
    ano: new FormControl<number | null>(null),
  });

  // ─── Grid e navegador ───────────────────────────────────
  readonly displayedColumns = [
    'numeroCobranca', 'parcela', 'entidadeNome', 'responsavelNome',
    'tipoCobrancaNome', 'dataVencimento', 'valorCobranca', 'valorPago', 'nomeAluno',
  ];
  readonly items = signal<DividaListItem[]>([]);
  readonly totalCount = signal(0);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly pageIndex = signal(0);
  readonly loadingGrid = signal(false);
  /** Índice da linha selecionada dentro da página atual (-1 = nenhuma). */
  readonly selectedIndex = signal(-1);

  /** Posição absoluta (1..total) do registro selecionado. */
  readonly position = computed(() =>
    this.selectedIndex() < 0 ? 0 : this.pageIndex() * this.pageSize() + this.selectedIndex() + 1
  );
  readonly hasPrevious = computed(() => this.position() > 1);
  readonly hasNext = computed(() => this.position() > 0 && this.position() < this.totalCount());

  /** Responsável cuja obs está no campo "Observações do responsável". */
  private obsCarregadaDe: string | null = null;

  ngOnInit(): void {
    this.loadCombos();
    this.search();
    this.watchResponsavel();
  }

  /**
   * A aba Observações mostra a obs do responsável: ao trocar o responsável no formulário,
   * carrega a obs do novo responsável (ao abrir um registro ela já vem com a dívida).
   */
  private watchResponsavel(): void {
    this.form.controls.responsavelId.valueChanges
      .pipe(
        filter((id) => id !== this.obsCarregadaDe),
        switchMap((id) => {
          this.obsCarregadaDe = id;
          return id
            ? this.responsavelService.getById(id).pipe(map((r) => ({ id, obs: r.obs })))
            : of({ id, obs: null });
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ id, obs }) => {
        // Ignora resposta atrasada se, nesse meio tempo, outro registro foi aberto
        if (this.form.controls.responsavelId.value !== id) return;
        this.form.controls.obsResponsavel.setValue(obs ?? null);
      });
  }

  // ═══════════════════════════════════════════════════════
  // Grid
  // ═══════════════════════════════════════════════════════

  search(): void {
    this.confirmDiscard().subscribe((ok) => {
      if (!ok) return;
      this.pageIndex.set(0);
      this.loadPage(0);
    });
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.search();
  }

  onPage(event: PageEvent): void {
    // Troca de página pelo paginador: confirma descarte e seleciona a primeira linha
    this.confirmDiscard().subscribe((ok) => {
      if (!ok) return;
      this.pageSize.set(event.pageSize);
      this.loadPage(event.pageIndex);
    });
  }

  /** Carrega uma página e seleciona a linha indicada (-1 = última da página). */
  private loadPage(page: number, selectIndex = 0): void {
    const f = this.filterForm.getRawValue();
    this.loadingGrid.set(true);

    this.dividaService
      .list({
        entidadeId: f.entidadeId,
        responsavelId: f.responsavelId,
        numeroCobranca: f.numeroCobranca?.trim(),
        aluno: f.aluno?.trim(),
        ano: f.ano,
        page: page + 1,
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (result) => {
          this.loadingGrid.set(false);
          this.items.set(result.items);
          this.totalCount.set(result.totalCount);
          this.pageIndex.set(page);

          if (result.items.length === 0) {
            this.selectedIndex.set(-1);
            this.newRecord(false);
            return;
          }

          const index = selectIndex < 0 ? result.items.length - 1 : Math.min(selectIndex, result.items.length - 1);
          this.selectRow(index);
        },
        error: () => this.loadingGrid.set(false),
      });
  }

  onRowClick(index: number): void {
    if (index === this.selectedIndex()) return;
    this.confirmDiscard().subscribe((ok) => {
      if (ok) this.selectRow(index);
    });
  }

  private selectRow(index: number): void {
    const item = this.items()[index];
    if (!item) return;
    this.selectedIndex.set(index);
    this.loadRecord(item.id);
  }

  // ═══════════════════════════════════════════════════════
  // Navegador de registros (Primeiro / Anterior / Próximo / Último)
  // ═══════════════════════════════════════════════════════

  first(): void {
    this.goTo(0);
  }

  previous(): void {
    if (this.hasPrevious()) this.goTo(this.position() - 2);
  }

  next(): void {
    if (this.hasNext()) this.goTo(this.position());
  }

  last(): void {
    this.goTo(this.totalCount() - 1);
  }

  /** Vai para a posição absoluta (base 0), trocando de página se necessário. */
  private goTo(absoluteIndex: number): void {
    if (absoluteIndex < 0 || absoluteIndex >= this.totalCount()) return;

    this.confirmDiscard().subscribe((ok) => {
      if (!ok) return;
      const page = Math.floor(absoluteIndex / this.pageSize());
      const index = absoluteIndex % this.pageSize();

      if (page === this.pageIndex()) {
        this.selectRow(index);
      } else {
        this.loadPage(page, index);
      }
    });
  }

  // ═══════════════════════════════════════════════════════
  // Registro (abas)
  // ═══════════════════════════════════════════════════════

  private loadRecord(id: string): void {
    this.dividaService.getById(id).subscribe((divida) => {
      this.current.set(divida);
      this.isNew.set(false);

      this.responsavelOption.set(
        divida.responsavelNome
          ? { id: divida.responsavelId, nome: divida.responsavelNome, cpf: divida.responsavelCpf ?? '' }
          : null
      );
      this.responsavelAtualOption.set(
        divida.responsavelAtualId && divida.responsavelAtualNome
          ? { id: divida.responsavelAtualId, nome: divida.responsavelAtualNome, cpf: divida.responsavelAtualCpf ?? '' }
          : null
      );

      const values = {} as Record<keyof DividaSave, unknown>;
      for (const key of Object.keys(EMPTY_DIVIDA) as (keyof DividaSave)[]) {
        values[key] = divida[key] ?? null;
      }
      // A obs do responsável já veio com a dívida: não buscar de novo no reset
      this.obsCarregadaDe = divida.responsavelId || null;
      this.form.reset(values as Partial<DividaSave>);
      this.updateLocks();
    });
  }

  /** Entidade escolhida em um registro novo: trava a entidade e libera os responsáveis. */
  onEntidadeSelected(): void {
    const c = this.form.controls;
    c.responsavelId.setValue(null);
    c.responsavelAtualId.setValue(null);
    c.escolaId.setValue(null);
    this.updateLocks();
  }

  /** Filtro do grid: ao trocar a entidade, o responsável filtrado deixa de valer. */
  onFilterEntidadeChange(): void {
    this.filterForm.controls.responsavelId.setValue(null);
  }

  /**
   * Regras de ordem dos campos:
   * - A entidade é a primeira informação; depois de informada não pode ser alterada.
   * - Responsáveis e escola só ficam disponíveis depois da entidade.
   */
  private updateLocks(): void {
    const c = this.form.controls;
    const entidadeId = c.entidadeId.value || null;
    this.entidadeAtual.set(entidadeId);

    if (entidadeId) c.entidadeId.disable({ emitEvent: false });
    else c.entidadeId.enable({ emitEvent: false });

    for (const dependente of [c.responsavelId, c.responsavelAtualId, c.escolaId]) {
      if (entidadeId) dependente.enable({ emitEvent: false });
      else dependente.disable({ emitEvent: false });
    }
  }

  newRecord(confirm = true): void {
    const proceed = (): void => {
      this.current.set(null);
      this.isNew.set(true);
      this.selectedIndex.set(-1);
      this.responsavelOption.set(null);
      this.responsavelAtualOption.set(null);
      this.form.reset({ ...EMPTY_DIVIDA, valorCobranca: null as unknown as number, tipoCobrancaId: null as unknown as number });
      this.updateLocks();
    };

    if (!confirm) {
      proceed();
      return;
    }
    this.confirmDiscard().subscribe((ok) => {
      if (ok) proceed();
    });
  }

  cancel(): void {
    const divida = this.current();
    if (divida) {
      this.loadRecord(divida.id);
    } else {
      this.newRecord(false);
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.error('Verifique os campos obrigatórios na aba Dívida.');
      return;
    }

    const dto = this.toPayload();
    const divida = this.current();
    this.saving.set(true);

    const request = divida
      ? this.dividaService.update(divida.id, dto)
      : this.dividaService.create(dto);

    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.notification.success(divida ? 'Dívida atualizada.' : 'Dívida criada.');
        this.form.markAsPristine();

        if (divida) {
          // Mantém a posição no grid e atualiza a linha
          this.items.update((list) =>
            list.map((item, i) => (i === this.selectedIndex() ? this.toListItem(saved, item) : item))
          );
          this.loadRecord(saved.id);
        } else {
          // Registro novo: recarrega a consulta (a ordenação pode mudar)
          this.loadPage(this.pageIndex(), Math.max(this.selectedIndex(), 0));
        }
      },
      error: () => this.saving.set(false),
    });
  }

  remove(): void {
    const divida = this.current();
    if (!divida) return;

    const data: ConfirmDialogData = {
      title: 'Confirmar exclusão',
      message: `Deseja excluir a dívida nº ${divida.numeroCobranca}?`,
      confirmText: 'Excluir',
    };

    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px' })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.dividaService.delete(divida.id).subscribe(() => {
          this.notification.success('Dívida excluída.');
          this.form.markAsPristine();
          const absolute = Math.max(this.position() - 1, 0);
          const total = this.totalCount() - 1;
          const target = Math.min(absolute, Math.max(total - 1, 0));
          this.loadPage(Math.floor(target / this.pageSize()), target % this.pageSize());
        });
      });
  }

  // ═══════════════════════════════════════════════════════
  // Funcionalidades do BackEndPy (por responsável / escola / entidade)
  // ═══════════════════════════════════════════════════════

  /**
   * Cálculo do BackEndPy para TODAS as dívidas do responsável da dívida atual.
   * Honorários: percentual informado na aba Cálculo, ou 10% se estiver vazio.
   */
  calcularResponsavel(): void {
    const divida = this.current();
    if (!divida) return;

    const honorarios = Math.trunc(this.form.controls.percentualHonorarios.value ?? DEFAULT_PERCENTUAL_HONORARIOS);
    const data: ConfirmDialogData = {
      title: 'Calcular dívidas do responsável',
      message:
        `Recalcular todas as dívidas de ${divida.responsavelNome ?? 'este responsável'} ` +
        `com honorários de ${honorarios}%? O servidor usa a data de hoje como acerto, ` +
        `multa de 2% e juros de 1% ao mês, e substitui os valores já calculados.`,
      confirmText: 'Calcular',
    };

    this.confirmDiscard()
      .pipe(switchMap((ok) => (ok ? this.dialog.open(ConfirmDialogComponent, { data, width: '480px' }).afterClosed() : of(false))))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.dividaService.calcular(divida.responsavelId, honorarios).subscribe((rows) => {
          this.notification.success(`${rows.length} dívida(s) recalculada(s).`);
          this.form.markAsPristine();
          this.loadPage(this.pageIndex(), Math.max(this.selectedIndex(), 0));
        });
      });
  }

  /** Zera o percentual de juros de todas as dívidas do responsável (BackEndPy). */
  zerarJurosResponsavel(): void {
    const divida = this.current();
    if (!divida) return;

    const data: ConfirmDialogData = {
      title: 'Zerar juros',
      message:
        `Zerar o percentual de juros de todas as dívidas de ${divida.responsavelNome ?? 'este responsável'}? ` +
        `Os valores já calculados não são recalculados.`,
      confirmText: 'Zerar juros',
    };

    this.confirmDiscard()
      .pipe(switchMap((ok) => (ok ? this.dialog.open(ConfirmDialogComponent, { data, width: '440px' }).afterClosed() : of(false))))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.dividaService.zerarJuros(divida.responsavelId).subscribe((rows) => {
          this.notification.success(`Juros zerados em ${rows.length} dívida(s).`);
          this.form.markAsPristine();
          this.loadRecord(divida.id);
        });
      });
  }

  /** Abre um documento gerado pelo BackEndPy (PDF em nova aba, Word para download). */
  abrirDocumento(tipo: DividaDocumento): void {
    const divida = this.current();
    if (!divida) return;

    const id = tipo.startsWith('carta-escola')
      ? divida.escolaId
      : tipo.startsWith('carta-entidade')
        ? divida.entidadeId
        : divida.responsavelId;

    if (!id) {
      this.notification.info('Esta dívida não tem escola informada.');
      return;
    }
    window.open(this.dividaService.documentoUrl(tipo, id), '_blank', 'noopener');
  }

  // ═══════════════════════════════════════════════════════
  // Regras de cálculo (aba Cálculo) — disparadas ao receber o foco
  // ═══════════════════════════════════════════════════════

  onFocusNumeroDias(): void {
    const c = this.form.controls;
    const atual = c.numeroDias.value;
    if (atual !== null && atual >= 1) return;

    const inicio = this.parseDate(c.dataInicioJuro.value);
    const fim = this.parseDate(c.dataAcertoJw.value);
    if (inicio === null || fim === null) return;

    this.setCalc('numeroDias', Math.round((fim - inicio) / 86_400_000));
  }

  onFocusMesInicio(): void {
    this.fillFromDate('mesInicioCorrecao', this.form.controls.dataInicioJuro.value, 'mes');
  }

  onFocusAnoInicio(): void {
    this.fillFromDate('anoInicioCorrecao', this.form.controls.dataInicioJuro.value, 'ano');
  }

  onFocusMesFim(): void {
    this.fillFromDate('mesFimCorrecao', this.form.controls.dataAcertoJw.value, 'mes');
  }

  onFocusAnoFim(): void {
    this.fillFromDate('anoFimCorrecao', this.form.controls.dataAcertoJw.value, 'ano');
  }

  onFocusIndiceInicial(): void {
    const c = this.form.controls;
    this.fetchIndice('indiceInicial', c.anoInicioCorrecao.value, c.mesInicioCorrecao.value);
  }

  onFocusIndiceFinal(): void {
    const c = this.form.controls;
    this.fetchIndice('indiceFinal', c.anoFimCorrecao.value, c.mesFimCorrecao.value);
  }

  onFocusValorCorrigido(): void {
    const c = this.form.controls;
    if (c.valorCorrigido.value !== null) return;

    const valor = c.valorCobranca.value;
    const inicial = c.indiceInicial.value;
    const final = c.indiceFinal.value;
    if (valor === null || inicial === null || final === null || inicial === 0) return;

    this.setCalc('valorCorrigido', this.round2((valor * final) / inicial));
  }

  onFocusPercentualMulta(): void {
    this.applyDefaultPercent('percentualMulta', DEFAULT_PERCENTUAL_MULTA);
    this.recalcMultaJw();
  }

  onFocusPercentualJuros(): void {
    this.applyDefaultPercent('percentualJuros', DEFAULT_PERCENTUAL_JUROS);
    this.recalcJuroJw();
  }

  onFocusPercentualHonorarios(): void {
    this.applyDefaultPercent('percentualHonorarios', DEFAULT_PERCENTUAL_HONORARIOS);
    this.recalcHonorarios();
  }

  onFocusValorSubtotal(): void {
    const c = this.form.controls;
    if (c.valorSubtotal.value !== null) return;
    if (c.valorCorrigido.value === null) return;

    this.setCalc(
      'valorSubtotal',
      this.round2((c.valorCorrigido.value ?? 0) + (c.valorMulta.value ?? 0) + (c.valorJuro.value ?? 0))
    );
  }

  /** valorMultaJw = valorCobranca * percentualMulta / 100 */
  recalcMultaJw(): void {
    const c = this.form.controls;
    const perc = c.percentualMulta.value;
    const valor = c.valorCobranca.value;
    if (perc === null || valor === null) return;
    this.setCalc('valorMultaJw', this.round2((valor * perc) / 100));
  }

  /** valorJuroJw = valorCobranca * percentualJuros / 100 */
  recalcJuroJw(): void {
    const c = this.form.controls;
    const perc = c.percentualJuros.value;
    const valor = c.valorCobranca.value;
    if (perc === null || valor === null) return;
    this.setCalc('valorJuroJw', this.round2((valor * perc) / 100));
  }

  /** valorHonorarios = valorSubtotal * percentualHonorarios / 100 */
  recalcHonorarios(): void {
    const c = this.form.controls;
    const perc = c.percentualHonorarios.value;
    const subtotal = c.valorSubtotal.value;
    if (perc === null || subtotal === null) return;
    this.setCalc('valorHonorarios', this.round2((subtotal * perc) / 100));
  }

  // ═══════════════════════════════════════════════════════
  // Auxiliares
  // ═══════════════════════════════════════════════════════

  private buildForm(): FormGroup<DividaControls> {
    const controls = {} as Record<keyof DividaSave, FormControl<unknown>>;
    for (const key of Object.keys(EMPTY_DIVIDA) as (keyof DividaSave)[]) {
      controls[key] = new FormControl<unknown>(EMPTY_DIVIDA[key]);
    }

    const group = new FormGroup(controls as unknown as DividaControls);
    const c = group.controls;
    for (const key of REQUIRED_KEYS) {
      c[key].addValidators(Validators.required);
    }
    c.numeroCobranca.addValidators(Validators.maxLength(20));
    c.agencia.addValidators(Validators.maxLength(10));
    c.conta.addValidators(Validators.maxLength(50));
    c.parcela.addValidators(Validators.maxLength(50));
    c.numeroContrato.addValidators(Validators.maxLength(50));
    c.nomeAluno.addValidators(Validators.maxLength(100));
    c.serie.addValidators(Validators.maxLength(50));
    c.nomeResponsavelCobranca.addValidators(Validators.maxLength(100));
    c.pasta.addValidators(Validators.maxLength(255));
    c.numeroVara.addValidators(Validators.maxLength(255));
    c.numeroProcesso.addValidators(Validators.maxLength(255));
    for (const mes of [c.mesInicioCorrecao, c.mesFimCorrecao]) {
      mes.addValidators([Validators.min(1), Validators.max(12)]);
    }
    // Registro novo começa sem entidade: responsáveis bloqueados até ela ser escolhida
    c.responsavelId.disable({ emitEvent: false });
    c.responsavelAtualId.disable({ emitEvent: false });
    c.escolaId.disable({ emitEvent: false });
    group.updateValueAndValidity();
    return group;
  }

  /** Converte o formulário no DTO: textos vazios viram null. */
  private toPayload(): DividaSave {
    const raw = this.form.getRawValue() as Record<string, unknown>;
    for (const [key, value] of Object.entries(raw)) {
      if (typeof value === 'string') {
        const trimmed = value.trim();
        raw[key] = trimmed === '' ? null : trimmed;
      }
    }
    return raw as unknown as DividaSave;
  }

  private toListItem(d: Divida, previous: DividaListItem): DividaListItem {
    return {
      id: d.id,
      entidadeNome: this.entidades().find((e) => e.id === d.entidadeId)?.nome ?? previous.entidadeNome,
      responsavelNome: d.responsavelNome ?? previous.responsavelNome,
      tipoCobrancaNome: this.tiposCobranca().find((t) => t.id === d.tipoCobrancaId)?.nome ?? previous.tipoCobrancaNome,
      numeroCobranca: d.numeroCobranca,
      parcela: d.parcela,
      dataVencimento: d.dataVencimento,
      valorCobranca: d.valorCobranca,
      valorPago: d.valorPago,
      nomeAluno: d.nomeAluno,
      responsavelId: d.responsavelId,
      escolaId: d.escolaId,
    };
  }

  /** Se o formulário tiver alterações, pergunta antes de descartar. */
  private confirmDiscard(): Observable<boolean> {
    if (!this.form.dirty) return of(true);

    const data: ConfirmDialogData = {
      title: 'Alterações não salvas',
      message: 'Existem alterações não salvas nesta dívida. Deseja descartá-las?',
      confirmText: 'Descartar',
    };
    return this.dialog
      .open(ConfirmDialogComponent, { data, width: '420px' })
      .afterClosed()
      .pipe(map((result) => result === true));
  }

  private loadCombos(): void {
    const all = { page: 1, pageSize: COMBO_PAGE_SIZE };
    forkJoin({
      entidades: this.entidadeService.getCombo(),
      tipos: this.tipoCobrancaService.getAll(all),
      bancos: this.bancoService.getAll(all),
      alineas: this.alineaService.getAll(all),
      escolas: this.escolaService.getAll(all),
      posicoesContrato: this.posicaoContratoService.getAll(all),
      posicoesCheque: this.posicaoChequeService.getAll(all),
      andamentos: this.andamentoService.getAll(all),
      lugares: this.lugarService.getAll(all),
    }).subscribe((r) => {
      this.entidades.set(r.entidades);
      this.tiposCobranca.set(r.tipos.items);
      this.bancos.set(r.bancos.items);
      this.alineas.set(r.alineas.items);
      this.escolas.set(r.escolas.items);
      this.posicoesContrato.set(r.posicoesContrato.items);
      this.posicoesCheque.set(r.posicoesCheque.items);
      this.andamentos.set(r.andamentos.items);
      this.lugares.set(r.lugares.items);
    });
  }

  private fillFromDate(key: 'mesInicioCorrecao' | 'anoInicioCorrecao' | 'mesFimCorrecao' | 'anoFimCorrecao',
                       date: string | null, part: 'mes' | 'ano'): void {
    if (this.form.controls[key].value !== null) return;
    if (!date || date.length < 10) return;
    const value = part === 'mes' ? Number(date.substring(5, 7)) : Number(date.substring(0, 4));
    this.setCalc(key, value);
  }

  private fetchIndice(key: 'indiceInicial' | 'indiceFinal', ano: number | null, mes: number | null): void {
    if (ano === null || mes === null) return;
    this.indiceService.getAll({ ano, mes, page: 1, pageSize: 1 }).subscribe((r) => {
      const indice = r.items.find((i) => i.ano === ano && i.mes === mes);
      if (indice) {
        if (this.form.controls[key].value !== indice.valorIndice) {
          this.setCalc(key, indice.valorIndice);
        }
      } else {
        this.notification.info(`Índice não cadastrado para ${String(mes).padStart(2, '0')}/${ano}.`);
      }
    });
  }

  private applyDefaultPercent(key: 'percentualMulta' | 'percentualJuros' | 'percentualHonorarios', value: number): void {
    if (this.form.controls[key].value === null) this.setCalc(key, value);
  }

  /** Define um valor calculado e marca o formulário como alterado. */
  private setCalc<K extends keyof DividaSave>(key: K, value: DividaSave[K]): void {
    const control = this.form.controls[key];
    control.setValue(value);
    control.markAsDirty();
  }

  /** 'yyyy-MM-dd' → milissegundos UTC (evita erro de fuso). */
  private parseDate(value: string | null): number | null {
    if (!value || value.length < 10) return null;
    const [y, m, d] = value.substring(0, 10).split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }

  private round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
