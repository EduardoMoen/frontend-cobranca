import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateEntidade, Entidade, UpdateEntidade } from '../models/entities.model';
import { AuthService } from './auth.service';
import { ApiParams, CrudService, refField, refId } from './crud.service';

const api = environment.apiUrl;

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
    const params: ApiParams = {};
    if (filter['nome']) params['nome'] = String(filter['nome']);
    if (filter['codigo']) params['codigo'] = String(filter['codigo']);
    return params;
  }

  /** Todas as entidades do escritório (combos). */
  getCombo(): Observable<Entidade[]> {
    return this.listAll().pipe(map((list) => list.sort((a, b) => a.nome.localeCompare(b.nome))));
  }
}
