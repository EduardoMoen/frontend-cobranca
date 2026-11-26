import { Directive, ElementRef, forwardRef, inject, input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** numeric(10,2): até 99.999.999,99 → 10 dígitos no total. */
const DEFAULT_MAX_DIGITS = 10;

/** Formata com símbolo da moeda: "R$ 1.234,56". */
const formatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Campo monetário com 2 casas decimais (formato pt-BR: R$ 1.234,56).
 *
 * - O símbolo "R$" só aparece quando há valor; campo vazio fica em branco.
 * - Digitação estilo caixa registradora: os dígitos entram pela direita (centavos).
 * - O controle do formulário recebe number (ex.: 1234.56) ou null quando vazio.
 * - Valores definidos por código (setValue/patchValue) são formatados automaticamente.
 *
 * Uso:
 *   <input matInput appMoney formControlName="valor" />
 */
@Directive({
  selector: 'input[appMoney]',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MoneyInputDirective),
      multi: true,
    },
  ],
  host: {
    type: 'text',
    inputmode: 'numeric',
    autocomplete: 'off',
    '[style.text-align]': "'right'",
    '(input)': 'onInput()',
    '(blur)': 'onTouched()',
  },
})
export class MoneyInputDirective implements ControlValueAccessor {
  /** Quantidade máxima de dígitos (inteiros + 2 centavos). */
  readonly maxDigits = input(DEFAULT_MAX_DIGITS);

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private onChange: (value: number | null) => void = () => {};
  onTouched: () => void = () => {};

  onInput(): void {
    const digits = this.el.value
      .replace(/\D/g, '')
      .replace(/^0+/, '')
      .slice(0, this.maxDigits());

    if (!digits) {
      this.el.value = '';
      this.onChange(null);
      return;
    }

    const value = Number(digits) / 100;
    this.el.value = formatter.format(value);
    // Cursor sempre no fim: a digitação acontece pelos centavos
    this.el.setSelectionRange(this.el.value.length, this.el.value.length);
    this.onChange(value);
  }

  writeValue(value: number | string | null): void {
    const numeric = typeof value === 'string' ? Number(value) : value;
    this.el.value = numeric === null || numeric === undefined || Number.isNaN(numeric)
      ? ''
      : formatter.format(numeric);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.el.disabled = isDisabled;
  }
}
