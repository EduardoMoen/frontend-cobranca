import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateResponsavel,
  Responsavel,
  ResponsavelOption,
  UpdateResponsavel,
} from '../models/entities.model';
import { ApiParams, CrudService, refField, refId } from './crud.service';

const api = environment.apiUrl;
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
