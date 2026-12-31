import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

const api = environment.apiUrl;

export interface LimparImportacaoResult {
  boletos_apagados: number;
  telefones_apagados: number;
  responsaveis_apagados: number;
}

export interface ImportarResult {
  status_cobranca?: number;
  paginas?: number;
  total_registros_api?: number;
  total_recebidos: number;
  total_importados: number;
  boletos_importados?: number;
  telefones_importados?: number;
  total_nao_obtidos?: number;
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
   */
  importar(): Observable<ImportarResult> {
    return this.http.post<ImportarResult>(`${api}/importar-responsaveis-com-boletos/`, {}, {});
  }

  importarStatus2(): Observable<ImportarResult> {
    return this.http.post<ImportarResult>(`${api}/importar-responsaveis-com-boletos-2/`, {}, {});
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
