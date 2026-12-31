import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

const api = environment.apiUrl;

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
