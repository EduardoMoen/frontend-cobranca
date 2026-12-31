import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AcordoDetalhe, AcordoResumo, AcordoSave } from '../models/entities.model';
import { ApiParams, CrudService, refId, toDecimal, toNumber, valorEfetivoDivida } from './crud.service';

const api = environment.apiUrl;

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
          valorCobranca: valorEfetivoDivida(d),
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
