import { HttpClient, HttpParams } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { DEFAULT_PAGE_SIZE, PagedResult } from '../models/common.model';

/** Página padrão do BackEndPy (StandardPagination.page_size). */
export const API_PAGE_SIZE = 100;

/** Limite máximo de itens por página aceito pelo BackEndPy (StandardPagination.max_page_size). */
export const MAX_API_PAGE_SIZE = 1000;

/** Resposta paginada do Django REST Framework (PageNumberPagination). */
export interface DrfPage<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type ApiParams = Record<string, string>;

/**
 * Serviço CRUD genérico para o BackEndPy (Django REST Framework).
 *
 * Traduz o contrato do DRF para o modelo usado pelas telas:
 * - URLs com barra final (/api/bancos/, /api/bancos/1/).
 * - Paginação: envia page e page_size diretamente ao DRF (StandardPagination, até 1000 por página).
 * - fromApi/toApi/toParams convertem nomes de campos, objetos aninhados e decimais.
 */
export abstract class CrudService<T, TCreate, TUpdate, TId = string> {
  protected abstract readonly resourceUrl: string;

  constructor(protected readonly http: HttpClient) {}

  // ─── Pontos de tradução (sobrescritos pelos serviços) ───

  /** JSON do backend → modelo da tela. */
  protected fromApi(raw: any): T {
    return raw as T;
  }

  /** Modelo da tela → JSON do backend. */
  protected toApi(dto: TCreate | TUpdate, _isCreate: boolean): unknown {
    return dto;
  }

  /** Filtros da tela → query params aceitos pelo django-filter. */
  protected toParams(filter: Record<string, unknown>): ApiParams {
    const params: ApiParams = {};
    for (const [key, value] of Object.entries(filter)) {
      if (key === 'page' || key === 'pageSize') continue;
      if (value === null || value === undefined || value === '') continue;
      params[key] = String(value);
    }
    return params;
  }

  /**
   * Filtros que o BackEndPy não oferece (ex.: código, ano do índice).
   * Quando retorna um predicado, a listagem busca todas as páginas e filtra no cliente.
   */
  protected clientFilter(_filter: Record<string, unknown>): ((item: T) => boolean) | null {
    return null;
  }

  /** Ordenação no cliente para listagens filtradas no cliente (o DRF não ordena). */
  protected clientSort(_a: T, _b: T): number {
    return 0;
  }

  // ─── Operações ──────────────────────────────────────────

  getAll(filter: Record<string, unknown> = {}): Observable<PagedResult<T>> {
    const predicate = this.clientFilter(filter);
    if (predicate) {
      const { page, pageSize } = this.pageOf(filter);
      return this.listAll(filter).pipe(
        map((all) => {
          const filtered = all.filter(predicate).sort((a, b) => this.clientSort(a, b));
          return this.toPaged(filtered.slice((page - 1) * pageSize, page * pageSize), filtered.length, page, pageSize);
        })
      );
    }
    return this.getPage(filter, (r) => this.fromApi(r));
  }

  /** Busca todas as páginas (seguindo "next"). Usado em combos e listas de apoio. */
  listAll(filter: Record<string, unknown> = {}): Observable<T[]> {
    return this.listAllRaw(filter).pipe(map((rows) => rows.map((r) => this.fromApi(r))));
  }

  getById(id: TId): Observable<T> {
    return this.http.get<unknown>(this.itemUrl(id)).pipe(map((r) => this.fromApi(r)));
  }

  create(dto: TCreate): Observable<T> {
    return this.http.post<unknown>(this.listUrl(), this.toApi(dto, true)).pipe(map((r) => this.fromApi(r)));
  }

  update(id: TId, dto: TUpdate): Observable<T> {
    return this.http.put<unknown>(this.itemUrl(id), this.toApi(dto, false)).pipe(map((r) => this.fromApi(r)));
  }

  delete(id: TId): Observable<void> {
    return this.http.delete<void>(this.itemUrl(id));
  }

  // ─── Auxiliares ─────────────────────────────────────────

  /**
   * Lê a página pedida pela tela diretamente do DRF usando page e page_size.
   */
  protected getPage<R>(filter: Record<string, unknown>, mapper: (raw: any) => R): Observable<PagedResult<R>> {
    const { page, pageSize } = this.pageOf(filter);

    // Página acima do limite do backend: busca tudo e recorta
    if (pageSize > MAX_API_PAGE_SIZE) {
      return this.listAllRaw(filter).pipe(
        map((all) =>
          this.toPaged(all.slice((page - 1) * pageSize, page * pageSize).map(mapper), all.length, page, pageSize)
        )
      );
    }

    const params = new HttpParams({
      fromObject: { ...this.toParams(filter), page: String(page), page_size: String(pageSize) },
    });

    return this.http.get<DrfPage<unknown>>(this.listUrl(), { params }).pipe(
      map((res) => this.toPaged(res.results.map(mapper), res.count, page, pageSize))
    );
  }

  protected listAllRaw(filter: Record<string, unknown> = {}): Observable<any[]> {
    const params = this.toParams(filter);
    const fetch = (page: number) =>
      this.http.get<DrfPage<unknown>>(this.listUrl(), {
        params: new HttpParams({
          fromObject: { ...params, page: String(page), page_size: String(MAX_API_PAGE_SIZE) },
        }),
      });

    return fetch(1).pipe(
      expand((res, index) => (res.next ? fetch(index + 2) : EMPTY)),
      reduce((acc, res) => acc.concat(res.results), [] as unknown[])
    );
  }

  private pageOf(filter: Record<string, unknown>): { page: number; pageSize: number } {
    return {
      page: Math.max(Number(filter['page'] ?? 1), 1),
      pageSize: Math.max(Number(filter['pageSize'] ?? DEFAULT_PAGE_SIZE), 1),
    };
  }

  protected listUrl(): string {
    return `${this.resourceUrl}/`;
  }

  protected itemUrl(id: TId | string): string {
    return `${this.resourceUrl}/${id}/`;
  }

  private toPaged<R>(items: R[], totalCount: number, page: number, pageSize: number): PagedResult<R> {
    return { items, totalCount, page, pageSize, totalPages: Math.ceil(totalCount / pageSize) };
  }
}

// ─── Conversores comuns ───────────────────────────────────

/** Decimal do DRF (string) → number. */
export const toNumber = (value: unknown): number | null =>
  value === null || value === undefined || value === '' ? null : Number(value);

/** number → string com casas fixas (o DRF recusa mais casas que o campo permite). */
export const toDecimal = (value: number | null | undefined, places: number): string | null =>
  value === null || value === undefined || Number.isNaN(value) ? null : Number(value).toFixed(places);

/** Id de relação que pode vir como valor ou como objeto aninhado. */
export const refId = <K extends string | number>(value: unknown): K | null => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'object') return ((value as { id?: K }).id ?? null) as K | null;
  return value as K;
};

/** Campo de um objeto aninhado (ex.: entidade.nome). */
export const refField = (value: unknown, field: string): string | null =>
  value && typeof value === 'object' ? ((value as Record<string, unknown>)[field] as string) ?? null : null;

/** Valor efetivo da dívida: usa valorCobrancaAcao quando statusValorAcao estiver marcado. */
export const valorEfetivoDivida = (raw: {
  valorCobranca?: unknown;
  valorCobrancaAcao?: unknown;
  statusValorAcao?: unknown;
}): number => {
  if (raw.statusValorAcao === true && raw.valorCobrancaAcao !== null && raw.valorCobrancaAcao !== undefined) {
    return toNumber(raw.valorCobrancaAcao) ?? 0;
  }
  return toNumber(raw.valorCobranca) ?? 0;
};
