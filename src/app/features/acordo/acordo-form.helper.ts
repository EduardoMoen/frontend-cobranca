import { FormControl, FormGroup, Validators } from '@angular/forms';
import { AcordoDivida, AcordoSave } from '../../core/models/entities.model';

export type ParcelaGroup = FormGroup<{
  vencimento: FormControl<string | null>;
  valor: FormControl<number | null>;
  dataPagamento: FormControl<string | null>;
}>;

export const todayIso = (): string => new Date().toISOString().substring(0, 10);

/** Soma o número de meses a uma data 'yyyy-MM-dd' (mantém o dia quando possível). */
export function addMonthsIso(date: string, months: number): string {
  const [y, m, d] = date.substring(0, 10).split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().substring(0, 10);
}

export const round2 = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100;

export function createParcelaGroup(p: {
  vencimento: string | null;
  valor: number | null;
  dataPagamento: string | null;
}): ParcelaGroup {
  return new FormGroup({
    vencimento: new FormControl<string | null>(p.vencimento, Validators.required),
    valor: new FormControl<number | null>(p.valor, [Validators.required, Validators.min(0.01)]),
    dataPagamento: new FormControl<string | null>(p.dataPagamento),
  });
}

export function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function buildAcordoSaveDto(
  formValue: { responsavelId: string | null; data: string | null; valor: number | null },
  parcelas: { vencimento: string | null; valor: number | null; dataPagamento: string | null }[],
  dividas: AcordoDivida[]
): AcordoSave {
  return {
    responsavelId: formValue.responsavelId!,
    data: formValue.data!,
    valor: formValue.valor!,
    parcelas: parcelas.map((p) => ({
      vencimento: p.vencimento!,
      valor: p.valor!,
      dataPagamento: p.dataPagamento || null,
    })),
    dividaIds: dividas.map((d) => d.id),
  };
}
