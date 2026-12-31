import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/common.model';
import { AcordoDivida, Divida, DividaListItem, DividaSave } from '../models/entities.model';
import { AuthService } from './auth.service';
import { ApiParams, CrudService, refField, refId, toDecimal, toNumber, valorEfetivoDivida } from './crud.service';

const api = environment.apiUrl;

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

/** Documentos gerados pelo BackEndPy (GET autenticado). */
export type DividaDocumento =
  | 'extrato'
  | 'extrato-sem-honorarios'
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
    if (filter['soDevedores'] === true) params['so_devedores'] = 'true';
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

  /** Baixa um documento autenticado (enviando o JWT via interceptor). */
  baixarDocumento(
    tipo: DividaDocumento,
    id: string,
    templateId?: string | null
  ): Observable<HttpResponse<Blob>> {
    const options: {
      observe: 'response';
      responseType: 'blob';
      params?: Record<string, string>;
    } = {
      observe: 'response',
      responseType: 'blob',
    };
    if (templateId) {
      options.params = { template_id: templateId };
    }
    return this.http.get(this.documentoUrl(tipo, id), options);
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
      valorCobranca: valorEfetivoDivida(raw),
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
      valorCobranca: valorEfetivoDivida(raw),
      valorPago: toNumber(raw.valorPago),
      nomeAluno: raw.nomeAluno ?? null,
      responsavelId: refId<string>(raw.responsavel) ?? '',
      escolaId: refId<string>(raw.escola),
      statusAcordo: raw.statusAcordo ?? null,
      statusCancelado: raw.statusCancelado ?? null,
      statusPagoJw: raw.statusPagoJw ?? null,
      statusEstornado: raw.statusEstornado ?? null,
      statusNaoEnviarCarta: raw.statusNaoEnviarCarta ?? null,
    };
  }
}
