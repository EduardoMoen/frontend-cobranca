import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { ApiParams, CrudService, refId, toDecimal, toNumber } from './crud.service';
import {
  Alinea,
  Andamento,
  Banco,
  CodigoNomeDto,
  CreateEscritorio,
  Escritorio,
  Indice,
  Lugar,
  PosicaoCheque,
  PosicaoContrato,
  TipoCobranca,
  UpdateEscritorio,
} from '../models/entities.model';

const api = environment.apiUrl;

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
// Índice (filtro ano/mes e ordenação -ano/-mes no servidor)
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

  protected override toParams(filter: Record<string, unknown>): ApiParams {
    const params: ApiParams = {};
    if (filter['ano']) params['ano'] = String(filter['ano']);
    if (filter['mes']) params['mes'] = String(filter['mes']);
    return params;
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
// Tabelas do escritório (o escritório é definido pelo servidor)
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
