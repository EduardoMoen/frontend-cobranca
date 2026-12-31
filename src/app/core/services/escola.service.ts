import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { CreateEscola, Escola, UpdateEscola } from '../models/entities.model';
import { ApiParams, CrudService, refField, refId } from './crud.service';

const api = environment.apiUrl;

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
    if (filter['codigo']) params['codigo'] = String(filter['codigo']);
    if (filter['entidadeId']) params['entidade'] = String(filter['entidadeId']);
    return params;
  }
}
