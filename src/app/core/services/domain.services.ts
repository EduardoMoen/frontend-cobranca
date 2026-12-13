import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/common.model';
import { AuthService } from './auth.service';
import { ApiParams, CrudService, refField, refId, toDecimal, toNumber } from './crud.service';
import {
  AcordoDetalhe,
  AcordoDivida,
  AcordoResumo,
  AcordoSave,
  Alinea,
  Andamento,
  Banco,
  CodigoNomeDto,
  CreateEntidade,
  CreateEscola,
  CreateEscritorio,
  CreateResponsavel,
  Divida,
  DividaListItem,
  DividaSave,
  Entidade,
  Escola,
  Escritorio,
  Indice,
  Lugar,
  PosicaoCheque,
  PosicaoContrato,
  Responsavel,
  ResponsavelOption,
  TipoCobranca,
  UpdateEntidade,
  UpdateEscola,
  UpdateEscritorio,
  UpdateResponsavel,
} from '../models/entities.model';

const api = environment.apiUrl;

const text = (value: unknown): string => String(value ?? '').toLowerCase();

// ═══════════════════════════════════════════════════════════
// Tabelas com id inteiro informado pelo usuário
// (Banco, Tipo de cobrança, Alínea: PK não é autogerada no BackEndPy)
// ═══════════════════════════════════════════════════════════

abstract class CodigoNomeService<T extends { id: number; nome: string }> extends CrudService<
  T,
  CodigoNomeDto,
  CodigoNomeDto,
  number
> {
  protected override toApi(dto: CodigoNomeDto): unknown {
    return { id: dto.id, nome: dto.nome };
  }

  /** PUT exige o id no corpo (é um campo editável da PK). */
  override update(id: number, dto: CodigoNomeDto): Observable<T> {
    return super.update(id, { ...dto, id });
  }
}

@Injectable({ providedIn: 'root' })
export class AlineaService extends CodigoNomeService<Alinea> {
  protected readonly resourceUrl = `${api}/alineas`;
  constructor(http: HttpClient) { super(http); }
}

@Injectable({ providedIn: 'root' })
export class BancoService extends CodigoNomeService<Banco> {
  protected readonly resourceUrl = `${api}/bancos`;
  constructor(http: HttpClient) { super(http); }
}

@Injectable({ providedIn: 'root' })
export class TipoCobrancaService extends CodigoNomeService<TipoCobranca> {
  protected readonly resourceUrl = `${api}/tipocobrancas`;
  constructor(http: HttpClient) { super(http); }
}

// ═══════════════════════════════════════════════════════════
// Índice (o BackEndPy não filtra nem ordena: feito no cliente)
// ═══════════════════════════════════════════════════════════

@Injectable({ providedIn: 'root' })
export class IndiceService extends CrudService<
  Indice,
  { ano: number; mes: number; valorIndice: number },
  { valorIndice: number },
  number
> {
  protected readonly resourceUrl = `${api}/indices`;
  constructor(http: HttpClient) { super(http); }

  protected override fromApi(raw: any): Indice {
    return { id: raw.id, ano: Number(raw.ano), mes: Number(raw.mes), valorIndice: toNumber(raw.indice) ?? 0 };
  }

  protected override toApi(dto: { ano?: number; mes?: number; valorIndice: number }): unknown {
    const body: Record<string, unknown> = { indice: toDecimal(dto.valorIndice, 8) };
    if (dto.ano !== undefined) body['ano'] = dto.ano;
    if (dto.mes !== undefined) body['mes'] = dto.mes;
    return body;
  }

  protected override toParams(): ApiParams {
    return {};
  }

  protected override clientFilter(filter: Record<string, unknown>): (i: Indice) => boolean {
    const ano = filter['ano'] ? Number(filter['ano']) : null;
    const mes = filter['mes'] ? Number(filter['mes']) : null;
    return (i) => (ano === null || i.ano === ano) && (mes === null || i.mes === mes);
  }

  protected override clientSort(a: Indice, b: Indice): number {
    return b.ano - a.ano || b.mes - a.mes;
  }

  /** Só o valor muda na edição: PATCH evita reenviar ano/mês. */
  override update(id: number, dto: { valorIndice: number }): Observable<Indice> {
    return this.http.patch<unknown>(this.itemUrl(id), this.toApi(dto)).pipe(map((r) => this.fromApi(r)));
  }
}

// ═══════════════════════════════════════════════════════════
// Escritório (global no BackEndPy)
// ═══════════════════════════════════════════════════════════

@Injectable({ providedIn: 'root' })
export class EscritorioService extends CrudService<Escritorio, CreateEscritorio, UpdateEscritorio> {
  protected readonly resourceUrl = `${api}/escritorios`;
  constructor(http: HttpClient) { super(http); }
}

// ═══════════════════════════════════════════════════════════
// Entidade (o escritório é o do usuário logado)
// ═══════════════════════════════════════════════════════════

@Injectable({ providedIn: 'root' })
export class EntidadeService extends CrudService<Entidade, CreateEntidade, UpdateEntidade> {
  protected readonly resourceUrl = `${api}/entidades`;
  private readonly auth = inject(AuthService);
  constructor(http: HttpClient) { super(http); }

  protected override fromApi(raw: any): Entidade {
    return {
      id: raw.id,
      codigo: raw.codigo,
      nome: raw.nome,
      escritorioId: refId<string>(raw.escritorio) ?? '',
      escritorioNome: refField(raw.escritorio, 'nome'),
    };
  }

  protected override toApi(dto: CreateEntidade): unknown {
    return { codigo: dto.codigo, nome: dto.nome, escritorio: this.auth.escritorioId() };
  }

  protected override toParams(filter: Record<string, unknown>): ApiParams {
    return filter['nome'] ? { nome: String(filter['nome']) } : {};
  }

  /** O BackEndPy só filtra por nome; o código é filtrado no cliente. */
  protected override clientFilter(filter: Record<string, unknown>): ((e: Entidade) => boolean) | null {
    const codigo = text(filter['codigo']);
    return codigo ? (e) => text(e.codigo).includes(codigo) : null;
  }

  protected override clientSort(a: Entidade, b: Entidade): number {
    return a.nome.localeCompare(b.nome);
  }

  /** Todas as entidades do escritório (combos). */
  getCombo(): Observable<Entidade[]> {
    return this.listAll().pipe(map((list) => list.sort((a, b) => a.nome.localeCompare(b.nome))));
  }
}

// ═══════════════════════════════════════════════════════════
// Escola (leitura traz a entidade aninhada)
// ═══════════════════════════════════════════════════════════

@Injectable({ providedIn: 'root' })
export class EscolaService extends CrudService<Escola, CreateEscola, UpdateEscola> {
  protected readonly resourceUrl = `${api}/escolas`;
  constructor(http: HttpClient) { super(http); }

  protected override fromApi(raw: any): Escola {
    return {
      id: raw.id,
      codigo: raw.codigo,
      nome: raw.nome,
      endereco: raw.endereco ?? null,
      bairro: raw.bairro ?? null,
      cidade: raw.cidade ?? null,
      uf: raw.uf ?? null,
      cep: raw.cep ?? null,
      email: raw.email ?? null,
      obs: raw.obs ?? null,
      entidadeId: refId<string>(raw.entidade) ?? '',
      entidadeNome: refField(raw.entidade, 'nome'),
    };
  }

  protected override toApi(dto: CreateEscola): unknown {
    const { entidadeId, ...rest } = dto;
    return { ...rest, entidade: entidadeId };
  }

  protected override toParams(filter: Record<string, unknown>): ApiParams {
    const params: ApiParams = {};
    if (filter['nome']) params['nome'] = String(filter['nome']);
    if (filter['entidadeId']) params['entidade'] = String(filter['entidadeId']);
    return params;
  }

  /** O BackEndPy não filtra por código; feito no cliente. */
  protected override clientFilter(filter: Record<string, unknown>): ((e: Escola) => boolean) | null {
    const codigo = text(filter['codigo']);
    return codigo ? (e) => text(e.codigo).includes(codigo) : null;
  }

  protected override clientSort(a: Escola, b: Escola): number {
    return a.nome.localeCompare(b.nome);
  }
}

// ═══════════════════════════════════════════════════════════
// Responsável (rg_emissao / estado_civil em snake_case no BackEndPy)
// ═══════════════════════════════════════════════════════════

const AUTOCOMPLETE_LIMIT = 15;

@Injectable({ providedIn: 'root' })
export class ResponsavelService extends CrudService<Responsavel, CreateResponsavel, UpdateResponsavel> {
  protected readonly resourceUrl = `${api}/responsaveis`;
  constructor(http: HttpClient) { super(http); }

  protected override fromApi(raw: any): Responsavel {
    return {
      id: raw.id,
      cpf: raw.cpf,
      nome: raw.nome,
      nascimento: raw.nascimento ?? null,
      endereco: raw.endereco ?? null,
      complemento: raw.complemento ?? null,
      bairro: raw.bairro ?? null,
      cidade: raw.cidade ?? null,
      uf: raw.uf ?? null,
      cep: raw.cep ?? null,
      rg: raw.rg ?? null,
      rgEmissao: raw.rg_emissao ?? null,
      estadoCivil: raw.estado_civil ?? null,
      telefones: raw.telefones ?? null,
      email: raw.email ?? null,
      obs: raw.obs ?? null,
      entidadeId: refId<string>(raw.entidade) ?? '',
      entidadeNome: refField(raw.entidade, 'nome'),
    };
  }

  protected override toApi(dto: CreateResponsavel): unknown {
    const { entidadeId, rgEmissao, estadoCivil, ...rest } = dto;
    return { ...rest, entidade: entidadeId, rg_emissao: rgEmissao, estado_civil: estadoCivil };
  }

  protected override toParams(filter: Record<string, unknown>): ApiParams {
    const params: ApiParams = {};
    if (filter['nome']) params['nome'] = String(filter['nome']);
    if (filter['entidadeId']) params['entidade'] = String(filter['entidadeId']);
    // O BackEndPy grava o CPF só com dígitos e compara de forma exata
    const cpf = String(filter['cpf'] ?? '').replace(/\D/g, '');
    if (cpf) params['cpf'] = cpf;
    return params;
  }

  /**
   * Busca para o autocomplete usando o filtro da listagem.
   * Texto com 11 dígitos busca por CPF (exato); qualquer outro texto busca pelo nome.
   */
  autocomplete(termo: string, entidadeId?: string | null): Observable<ResponsavelOption[]> {
    const digits = termo.replace(/\D/g, '');
    const filter: Record<string, unknown> = { entidadeId, page: 1, pageSize: AUTOCOMPLETE_LIMIT };
    const pareceCpf = /^[\d.\-\s]+$/.test(termo) && digits.length === 11;
    if (pareceCpf) filter['cpf'] = digits;
    else filter['nome'] = termo;

    return this.getAll(filter).pipe(
      map((r) => r.items.map((x) => ({ id: x.id, nome: x.nome, cpf: x.cpf })))
    );
  }
}

// ═══════════════════════════════════════════════════════════
// Dívida
// ═══════════════════════════════════════════════════════════

/** Campo da tela → campo de relação no BackEndPy. */
const DIVIDA_RELATIONS: Partial<Record<keyof DividaSave, string>> = {
  entidadeId: 'entidade',
  responsavelId: 'responsavel',
  tipoCobrancaId: 'tipoCobranca',
  bancoId: 'banco',
  alineaId: 'alinea',
  responsavelAtualId: 'responsavelAtual',
  escolaId: 'escola',
  posicaoContratoId: 'posicaoContrato',
  posicaoChequeId: 'posicaoCheque',
  andamentoId: 'andamento',
  lugarId: 'lugar',
};

/** Campos decimais e suas casas (o DRF recusa casas a mais). */
const DIVIDA_DECIMALS: Partial<Record<keyof DividaSave, number>> = {
  valorCobranca: 2,
  valorCobrancaAcao: 2,
  valorMulta: 2,
  valorJuro: 2,
  valorPago: 2,
  valorCorrigido: 2,
  valorMultaJw: 2,
  valorJuroJw: 2,
  valorSubtotal: 2,
  valorHonorarios: 2,
  valorTotal: 2,
  valorCobrado: 2,
  percentualMulta: 6,
  percentualJuros: 6,
  percentualHonorarios: 6,
  indiceInicial: 10,
  indiceFinal: 10,
};

/** Documentos gerados pelo BackEndPy (GET, abertos em nova aba). */
export type DividaDocumento =
  | 'extrato'
  | 'carta'
  | 'carta-word'
  | 'carta-escola'
  | 'carta-escola-word'
  | 'carta-entidade'
  | 'carta-entidade-word';

@Injectable({ providedIn: 'root' })
export class DividaService extends CrudService<Divida, DividaSave, DividaSave> {
  protected readonly resourceUrl = `${api}/dividas`;
  private readonly auth = inject(AuthService);
  constructor(http: HttpClient) { super(http); }

  protected override fromApi(raw: any): Divida {
    const divida: Record<string, unknown> = { ...raw };

    for (const [key, apiKey] of Object.entries(DIVIDA_RELATIONS)) {
      divida[key] = refId(raw[apiKey!]);
    }
    for (const key of Object.keys(DIVIDA_DECIMALS)) {
      divida[key] = toNumber(raw[key]);
    }

    return {
      ...(divida as unknown as Divida),
      id: raw.id,
      codigoCobranca: raw.codigoCobranca ?? null,
      acordoData: refField(raw.acordo, 'data'),
      acordoValor: toNumber(refField(raw.acordo, 'valor')),
      alteradoEm: raw.alterado_em,
      alteradoPorId: refId<number>(raw.alterado_por),
      alteradoPorNome: refField(raw.alterado_por, 'username'),
      responsavelNome: refField(raw.responsavel, 'nome'),
      responsavelCpf: refField(raw.responsavel, 'cpf'),
      responsavelAtualNome: refField(raw.responsavelAtual, 'nome'),
      responsavelAtualCpf: refField(raw.responsavelAtual, 'cpf'),
    };
  }

  protected override toApi(dto: DividaSave): unknown {
    const body: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(dto) as [keyof DividaSave, unknown][]) {
      const relation = DIVIDA_RELATIONS[key];
      const places = DIVIDA_DECIMALS[key];
      if (relation) body[relation] = value;
      else if (places !== undefined) body[key] = toDecimal(value as number | null, places);
      else body[key] = value;
    }
    // O BackEndPy só preenche alterado_por na alteração; na criação enviamos o usuário logado
    body['alterado_por'] = this.auth.userId();
    return body;
  }

  /** Filtros aceitos pelo BackEndPy: entidade, responsável, nº da cobrança, aluno (código ou nome) e ano. */
  protected override toParams(filter: Record<string, unknown>): ApiParams {
    const params: ApiParams = {};
    const set = (key: string, value: unknown) => {
      if (value !== null && value !== undefined && String(value).trim() !== '') params[key] = String(value).trim();
    };
    set('entidade', filter['entidadeId']);
    set('responsavel', filter['responsavelId']);
    set('numeroCobranca', filter['numeroCobranca']);
    set('codigo_aluno', filter['codigoAluno']);
    // Código exato ou parte do nome do aluno (filtro "aluno" do BackEndPy)
    set('aluno', filter['aluno']);
    set('ano', filter['ano']);
    return params;
  }

  /** Linhas do grid. */
  list(filter: Record<string, unknown>): Observable<PagedResult<DividaListItem>> {
    return this.getPage(filter, (raw) => this.toListItem(raw));
  }

  /**
   * Cálculo do BackEndPy para TODAS as dívidas do responsável
   * (índice, valor corrigido, multa 2%, juros 1% a.m., honorários informados).
   */
  calcular(responsavelId: string, honorarios: number): Observable<DividaListItem[]> {
    return this.http
      .post<unknown[]>(`${this.resourceUrl}/${responsavelId}/calculado/${Math.trunc(honorarios)}/`, {})
      .pipe(map((rows) => rows.map((r) => this.toListItem(r))));
  }

  /** Zera o percentual de juros de todas as dívidas do responsável. */
  zerarJuros(responsavelId: string): Observable<DividaListItem[]> {
    return this.http
      .post<unknown[]>(`${this.resourceUrl}/${responsavelId}/zerado/`, {})
      .pipe(map((rows) => rows.map((r) => this.toListItem(r))));
  }

  /** URL de um documento (extrato/carta) do responsável, escola ou entidade. */
  documentoUrl(tipo: DividaDocumento, id: string): string {
    return `${this.resourceUrl}/${id}/${tipo}/`;
  }

  /**
   * Localiza a dívida pela entidade + nº da cobrança (único por entidade no BackEndPy).
   * Retorna null se não existir no escritório do usuário.
   */
  buscarPorNumero(entidadeId: string, numeroCobranca: string): Observable<AcordoDivida | null> {
    return this.http
      .get<{ results: any[] }>(`${this.resourceUrl}/`, {
        params: { entidade: entidadeId, numeroCobranca: numeroCobranca.trim() },
      })
      .pipe(map((res) => (res.results[0] ? this.toAcordoDivida(res.results[0]) : null)));
  }

  /** Todas as dívidas do responsável na entidade (todas as páginas), por vencimento. */
  listarParaAcordo(entidadeId: string, responsavelId: string): Observable<AcordoDivida[]> {
    return this.listAllRaw({ entidadeId, responsavelId }).pipe(
      map((rows) =>
        rows
          .map((raw) => this.toAcordoDivida(raw))
          .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento) || a.numeroCobranca.localeCompare(b.numeroCobranca))
      )
    );
  }

  private toAcordoDivida(raw: any): AcordoDivida {
    return {
      id: raw.id,
      entidadeId: refId<string>(raw.entidade) ?? '',
      entidadeNome: refField(raw.entidade, 'nome') ?? '',
      responsavelId: refId<string>(raw.responsavel) ?? '',
      responsavelNome: refField(raw.responsavel, 'nome') ?? '',
      numeroCobranca: raw.numeroCobranca,
      parcela: raw.parcela ?? null,
      dataVencimento: raw.dataVencimento,
      valorCobranca: toNumber(raw.valorCobranca) ?? 0,
      nomeAluno: raw.nomeAluno ?? null,
      emAcordo: raw.acordo !== null && raw.acordo !== undefined,
      acordoId: refId<string>(raw.acordo),
      acordoData: refField(raw.acordo, 'data'),
    };
  }

  private toListItem(raw: any): DividaListItem {
    return {
      id: raw.id,
      entidadeNome: refField(raw.entidade, 'nome') ?? '',
      responsavelNome: refField(raw.responsavel, 'nome') ?? '',
      tipoCobrancaNome: refField(raw.tipoCobranca, 'nome') ?? '',
      numeroCobranca: raw.numeroCobranca,
      parcela: raw.parcela ?? null,
      dataVencimento: raw.dataVencimento,
      valorCobranca: toNumber(raw.valorCobranca) ?? 0,
      valorPago: toNumber(raw.valorPago),
      nomeAluno: raw.nomeAluno ?? null,
      responsavelId: refId<string>(raw.responsavel) ?? '',
      escolaId: refId<string>(raw.escola),
    };
  }
}

// ═══════════════════════════════════════════════════════════
// Tabelas do escritório (o escritório é o do usuário logado)
// ═══════════════════════════════════════════════════════════

type NomeDto = { nome: string };

abstract class EscritorioScopedService<T> extends CrudService<T, NomeDto, NomeDto> {
  private readonly auth = inject(AuthService);

  protected override fromApi(raw: any): T {
    return { id: raw.id, nome: raw.nome, escritorioId: refId<string>(raw.escritorio) ?? '' } as unknown as T;
  }

  protected override toApi(dto: NomeDto): unknown {
    return { nome: dto.nome, escritorio: this.auth.escritorioId() };
  }
}

@Injectable({ providedIn: 'root' })
export class AndamentoService extends EscritorioScopedService<Andamento> {
  protected readonly resourceUrl = `${api}/andamentos`;
  constructor(http: HttpClient) { super(http); }
}

@Injectable({ providedIn: 'root' })
export class LugarService extends EscritorioScopedService<Lugar> {
  protected readonly resourceUrl = `${api}/lugares`;
  constructor(http: HttpClient) { super(http); }
}

@Injectable({ providedIn: 'root' })
export class PosicaoChequeService extends EscritorioScopedService<PosicaoCheque> {
  protected readonly resourceUrl = `${api}/posicaocheques`;
  constructor(http: HttpClient) { super(http); }
}

@Injectable({ providedIn: 'root' })
export class PosicaoContratoService extends EscritorioScopedService<PosicaoContrato> {
  protected readonly resourceUrl = `${api}/posicaocontratos`;
  constructor(http: HttpClient) { super(http); }
}

// ═══════════════════════════════════════════════════════════
// Acordo (cabeçalho + parcelas + dívidas vinculadas)
// ═══════════════════════════════════════════════════════════

@Injectable({ providedIn: 'root' })
export class AcordoService extends CrudService<AcordoResumo, AcordoSave, AcordoSave> {
  protected readonly resourceUrl = `${api}/acordos`;
  constructor(http: HttpClient) { super(http); }

  protected override fromApi(raw: any): AcordoResumo {
    const parcelas: any[] = raw.parcelas ?? [];
    return {
      id: raw.id,
      data: raw.data,
      valor: toNumber(raw.valor) ?? 0,
      responsavelId: refId<string>(raw.responsavel) ?? '',
      responsavelNome: raw.responsavel_nome ?? '',
      responsavelCpf: raw.responsavel_cpf ?? '',
      qtdDividas: (raw.dividas ?? []).length,
      qtdParcelas: parcelas.length,
      qtdPagas: parcelas.filter((p) => !!p.data_pagamento).length,
    };
  }

  /** Filtros do BackEndPy: entidade e responsável. */
  protected override toParams(filter: Record<string, unknown>): ApiParams {
    const params: ApiParams = {};
    if (filter['entidadeId']) params['entidade'] = String(filter['entidadeId']);
    if (filter['responsavelId']) params['responsavel'] = String(filter['responsavelId']);
    return params;
  }

  detalhe(id: string): Observable<AcordoDetalhe> {
    return this.http.get<any>(`${this.resourceUrl}/${id}/detalhe/`).pipe(
      map((raw) => ({
        id: raw.id,
        data: raw.data,
        valor: toNumber(raw.valor) ?? 0,
        entidadeId: raw.entidade,
        responsavelId: raw.responsavel,
        responsavelNome: raw.responsavel_nome,
        responsavelCpf: raw.responsavel_cpf,
        temBaixas: !!raw.tem_baixas,
        parcelas: (raw.parcelas ?? []).map((p: any) => ({
          id: p.id,
          vencimento: p.vencimento,
          valor: toNumber(p.valor) ?? 0,
          dataPagamento: p.data_pagamento ?? null,
          baixada: !!p.baixada,
        })),
        dividas: (raw.dividas ?? []).map((d: any) => ({
          id: d.id,
          entidadeId: d.entidade,
          entidadeNome: d.entidade_nome,
          responsavelId: d.responsavel,
          responsavelNome: d.responsavel_nome,
          numeroCobranca: d.numeroCobranca,
          parcela: d.parcela ?? null,
          dataVencimento: d.dataVencimento,
          valorCobranca: toNumber(d.valorCobranca) ?? 0,
          nomeAluno: d.nomeAluno ?? null,
        })),
      }))
    );
  }

  /**
   * Grava tudo de uma vez (uma transação no servidor):
   * acordo, parcelas e marcação das dívidas. Retorna o id do acordo.
   */
  salvar(id: string | null, dto: AcordoSave): Observable<string> {
    const body = {
      responsavelId: dto.responsavelId,
      data: dto.data,
      valorTotal: toDecimal(dto.valor, 2),
      parcelas: dto.parcelas.map((p) => ({
        dataVencimento: p.vencimento,
        valor: toDecimal(p.valor, 2),
        dataPagamento: p.dataPagamento || null,
      })),
      dividaIds: dto.dividaIds,
    };
    const request = id
      ? this.http.put<{ id: string }>(`${api}/atualizar-acordo/${id}/`, body)
      : this.http.post<{ id: string }>(`${api}/criar-acordo/`, body);
    return request.pipe(map((res) => res.id));
  }
}

// ═══════════════════════════════════════════════════════════
// Importação (tabelas de staging do BackEndPy)
// ═══════════════════════════════════════════════════════════

export interface LimparImportacaoResult {
  boletos_apagados: number;
  telefones_apagados: number;
  responsaveis_apagados: number;
}

export interface ImportarResult {
  total_recebidos: number;
  total_importados: number;
}

export interface ValidarResult {
  criados: number;
  atualizados: number;
  erros: number;
}

@Injectable({ providedIn: 'root' })
export class ImportacaoService {
  private readonly http = inject(HttpClient);

  /** Apaga boletos, telefones e responsáveis importados (staging). */
  limpar(): Observable<LimparImportacaoResult> {
    return this.http.post<LimparImportacaoResult>(`${api}/limpar-importacao/`, {});
  }

  /**
   * Busca responsáveis e boletos na API externa e grava no staging.
   * statusCobranca (opcional) é repassado à API externa como ?StatusCobranca=.
   */
  importar(): Observable<ImportarResult> {
    return this.http.post<ImportarResult>(`${api}/importar-responsaveis-com-boletos/`, {}, { });
  }

  importarStatus2(): Observable<ImportarResult> {
    return this.http.post<ImportarResult>(`${api}/importar-responsaveis-com-boletos-2/`, {}, { });
  }

  /** Cria/atualiza Responsáveis a partir do staging. */
  validarResponsaveis(): Observable<ValidarResult> {
    return this.http.post<ValidarResult>(`${api}/validar-responsaveis/`, {});
  }

  /** Cria/atualiza Dívidas a partir dos boletos do staging. */
  validarBoletos(): Observable<ValidarResult> {
    return this.http.post<ValidarResult>(`${api}/validar-boletos/`, {});
  }
}

// ═══════════════════════════════════════════════════════════
// Envios (e-mails disparados pelo BackEndPy)
// ═══════════════════════════════════════════════════════════

export interface EnvioEmailResult {
  enviados: number;
  destinatario: string;
  assunto: string;
}

@Injectable({ providedIn: 'root' })
export class EnviosService {
  private readonly http = inject(HttpClient);

  /** Envia as cobranças por e-mail (hoje: e-mail de teste fixo no BackEndPy). */
  enviarCobrancasEmail(): Observable<EnvioEmailResult> {
    return this.http.post<EnvioEmailResult>(`${api}/enviar-cobrancas-email/`, {});
  }
}
