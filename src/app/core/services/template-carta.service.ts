import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  CreateTemplateCarta,
  TemplateCarta,
  UpdateTemplateCarta,
} from '../models/entities.model';
import { AuthService } from './auth.service';
import { ApiParams, CrudService, refId } from './crud.service';

const api = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class TemplateCartaService extends CrudService<
  TemplateCarta,
  CreateTemplateCarta,
  UpdateTemplateCarta
> {
  protected readonly resourceUrl = `${api}/templates-carta`;
  private readonly auth = inject(AuthService);
  constructor(http: HttpClient) {
    super(http);
  }

  protected override fromApi(raw: any): TemplateCarta {
    return {
      id: raw.id,
      nome: raw.nome,
      texto: raw.texto,
      escritorioId: refId<string>(raw.escritorio) ?? '',
      criadoEm: raw.criado_em ?? '',
      atualizadoEm: raw.atualizado_em ?? '',
    };
  }

  protected override toApi(dto: CreateTemplateCarta): unknown {
    return {
      nome: dto.nome,
      texto: dto.texto,
      escritorio: this.auth.escritorioId(),
    };
  }

  protected override toParams(filter: Record<string, unknown>): ApiParams {
    return filter['nome'] ? { nome: String(filter['nome']) } : {};
  }
}
