import { HttpResponse } from '@angular/common/http';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { DividaSave } from '../../core/models/entities.model';
import { DividaDocumento } from '../../core/services/domain.services';

/** Valores iniciais de um registro novo (todas as chaves de DividaSave). */
export const EMPTY_DIVIDA: DividaSave = {
  entidadeId: '', responsavelId: '', tipoCobrancaId: 0, numeroCobranca: '',
  bancoId: null, agencia: null, conta: null, alineaId: null,
  dataVencimento: '', valorCobranca: 0, valorCobrancaAcao: null, statusValorAcao: null,
  parcela: null, valorMulta: null, valorJuro: null,
  dataAcertoMantenedora: null, valorPago: null, numeroContrato: null, responsavelAtualId: null,
  statusBolsista: null, statusEstornado: null, codigoAluno: null, nomeAluno: null, serie: null, ano: null,
  escolaId: null,
  dataInicioJuro: null, dataAcertoJw: null, numeroDias: null,
  mesInicioCorrecao: null, anoInicioCorrecao: null, indiceInicial: null,
  mesFimCorrecao: null, anoFimCorrecao: null, indiceFinal: null, valorCorrigido: null,
  percentualMulta: null, valorMultaJw: null, percentualJuros: null, valorJuroJw: null, valorSubtotal: null,
  percentualHonorarios: null, valorHonorarios: null, valorTotal: null,
  statusPagoJw: null, dataPagoJw: null, valorCobrado: null,
  numeroRecibo: null, nomeResponsavelCobranca: null,
  posicaoContratoId: null, posicaoChequeId: null, andamentoId: null, lugarId: null,
  statusAcao: null, statusSpcNaoEnviar: null, statusNaoEnviarCarta: null, statusAcordo: null,
  statusSpcBaixaManual: null, statusSpcBaixar: null,
  pasta: null, numeroVara: null, numeroProcesso: null, dataAcao: null,
  dataSpcEnvio: null, statusSpcEnvio: null, dataSpcBaixa: null, statusSpcBaixa: null,
  remessaSpcEnvio: null, remessaSpcBaixa: null, dataAcertoJwMantenedora: null,
  obsJw: null, obsResponsavel: null,
  dataResponsavelCobranca: null, statusCancelado: null,
};

/** Campos que não podem ser enviados vazios ('' vira null no envio). */
export const REQUIRED_KEYS: (keyof DividaSave)[] = [
  'entidadeId', 'responsavelId', 'tipoCobrancaId', 'numeroCobranca', 'dataVencimento', 'valorCobranca',
];

/** Percentuais padrão aplicados quando o campo recebe o foco vazio. */
export const DEFAULT_PERCENTUAL_MULTA = 2;
export const DEFAULT_PERCENTUAL_JUROS = 1;
export const DEFAULT_PERCENTUAL_HONORARIOS = 10;

/** Tamanho das listas de apoio (combos). */
export const COMBO_PAGE_SIZE = 1000;

export type DividaControls = { [K in keyof DividaSave]: FormControl<DividaSave[K] | null> };

export function buildDividaForm(): FormGroup<DividaControls> {
  const controls = {} as Record<keyof DividaSave, FormControl<unknown>>;
  for (const key of Object.keys(EMPTY_DIVIDA) as (keyof DividaSave)[]) {
    controls[key] = new FormControl<unknown>(EMPTY_DIVIDA[key]);
  }

  const group = new FormGroup(controls as unknown as DividaControls);
  const c = group.controls;
  for (const key of REQUIRED_KEYS) {
    c[key].addValidators(Validators.required);
  }
  c.numeroCobranca.addValidators(Validators.maxLength(20));
  c.agencia.addValidators(Validators.maxLength(10));
  c.conta.addValidators(Validators.maxLength(50));
  c.parcela.addValidators(Validators.maxLength(50));
  c.numeroContrato.addValidators(Validators.maxLength(50));
  c.nomeAluno.addValidators(Validators.maxLength(100));
  c.serie.addValidators(Validators.maxLength(50));
  c.nomeResponsavelCobranca.addValidators(Validators.maxLength(100));
  c.pasta.addValidators(Validators.maxLength(255));
  c.numeroVara.addValidators(Validators.maxLength(255));
  c.numeroProcesso.addValidators(Validators.maxLength(255));
  for (const mes of [c.mesInicioCorrecao, c.mesFimCorrecao]) {
    mes.addValidators([Validators.min(1), Validators.max(12)]);
  }
  // Registro novo começa sem entidade: responsáveis bloqueados até ela ser escolhida
  c.responsavelId.disable({ emitEvent: false });
  c.responsavelAtualId.disable({ emitEvent: false });
  c.escolaId.disable({ emitEvent: false });
  group.updateValueAndValidity();
  return group;
}

/** Converte o formulário no DTO: textos vazios viram null. */
export function toDividaPayload(form: FormGroup<DividaControls>): DividaSave {
  const raw = form.getRawValue() as Record<string, unknown>;
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      raw[key] = trimmed === '' ? null : trimmed;
    }
  }
  return raw as unknown as DividaSave;
}

/** 'yyyy-MM-dd' → milissegundos UTC (evita erro de fuso). */
export function parseIsoDateUtc(value: string | null): number | null {
  if (!value || value.length < 10) return null;
  const [y, m, d] = value.substring(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Abre PDF em nova aba ou dispara download do arquivo Word a partir da resposta HTTP. */
export function openDocumentResponse(response: HttpResponse<Blob>, tipo: DividaDocumento): void {
  const blob = response.body;
  if (!blob) return;

  const isWord = tipo.endsWith('-word');
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] ?? `${tipo}.${isWord ? 'docx' : 'pdf'}`;

  const url = URL.createObjectURL(blob);
  if (isWord) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  } else {
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
