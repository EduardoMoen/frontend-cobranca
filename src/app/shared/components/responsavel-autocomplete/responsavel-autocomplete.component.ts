import {
  Component,
  DestroyRef,
  OnInit,
  effect,
  forwardRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { ResponsavelOption } from '../../../core/models/entities.model';
import { ResponsavelService } from '../../../core/services/domain.services';

const MIN_CHARS = 3;

/**
 * Campo de autocomplete de responsável, reutilizável em qualquer Reactive Form.
 *
 * - Valor do controle: id (string) do responsável ou null.
 * - Busca na API quando o texto tiver mais de 2 caracteres (debounce 300 ms).
 * - Para exibir o nome ao carregar um registro existente, informe [initialOption].
 *
 * Uso:
 *   <app-responsavel-autocomplete formControlName="responsavelId"
 *       label="Responsável" [required]="true" [initialOption]="opcao" />
 */
@Component({
  selector: 'app-responsavel-autocomplete',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ResponsavelAutocompleteComponent),
      multi: true,
    },
  ],
  templateUrl: './responsavel-autocomplete.component.html',
  styleUrl: './responsavel-autocomplete.component.scss',
})
export class ResponsavelAutocompleteComponent implements ControlValueAccessor, OnInit {
  readonly label = input('Responsável');
  readonly required = input(false);
  /** Opção já selecionada (ex.: ao abrir um registro), para mostrar o nome sem nova busca. */
  readonly initialOption = input<ResponsavelOption | null>(null);
  /** Quando informado, a busca retorna só responsáveis desta entidade. */
  readonly entidadeId = input<string | null>(null);
  /** Texto exibido quando o campo está desabilitado (ex.: "Informe a entidade primeiro"). */
  readonly disabledHint = input('');

  private readonly service = inject(ResponsavelService);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchControl = new FormControl<string | ResponsavelOption>('', { nonNullable: true });
  readonly options = signal<ResponsavelOption[]>([]);
  readonly loading = signal(false);
  readonly minChars = MIN_CHARS;

  private selectedId: string | null = null;
  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // O rótulo (initialOption) pode chegar antes ou depois do valor do formulário
    effect(() => {
      const option = this.initialOption();
      untracked(() => this.setDisplayOption(option));
    });

    // Troca de entidade: as sugestões anteriores deixam de valer.
    // A seleção atual não é limpa aqui; quem usa o componente decide (evita
    // apagar o valor ao carregar um registro, quando valor e entidade mudam juntos).
    effect(() => {
      this.entidadeId();
      untracked(() => this.options.set([]));
    });
  }

  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(
        // Ao escolher uma opção o valor vira objeto; só buscamos quando é texto digitado
        tap((value) => {
          if (typeof value === 'string' && this.selectedId !== null) {
            // O usuário alterou o texto após selecionar: a seleção deixa de valer
            this.selectedId = null;
            this.onChange(null);
          }
        }),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((value) => {
          if (typeof value !== 'string' || value.trim().length < MIN_CHARS) {
            this.options.set([]);
            return of(null);
          }
          this.loading.set(true);
          return this.service
            .autocomplete(value.trim(), this.entidadeId())
            .pipe(catchError(() => of([])));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (result) this.options.set(result);
      });
  }

  displayFn = (value: string | ResponsavelOption | null): string => {
    if (!value) return '';
    return typeof value === 'string' ? value : `${value.nome} - ${value.cpf}`;
  };

  onSelected(event: MatAutocompleteSelectedEvent): void {
    const option = event.option.value as ResponsavelOption;
    this.selectedId = option.id;
    this.onChange(option.id);
    this.onTouched();
  }

  clear(): void {
    this.selectedId = null;
    this.searchControl.setValue('');
    this.options.set([]);
    this.onChange(null);
    this.onTouched();
  }

  onBlur(): void {
    this.onTouched();
    // Texto digitado sem escolher uma opção não é um valor válido
    if (this.selectedId === null && typeof this.searchControl.value === 'string') {
      this.searchControl.setValue('', { emitEvent: false });
    }
  }

  // ─── ControlValueAccessor ───────────────────────────────

  writeValue(id: string | null): void {
    this.selectedId = id ?? null;
    if (!id) {
      this.searchControl.setValue('', { emitEvent: false });
      return;
    }
    const initial = this.initialOption();
    this.searchControl.setValue(initial && initial.id === id ? initial : '', { emitEvent: false });
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) this.searchControl.disable({ emitEvent: false });
    else this.searchControl.enable({ emitEvent: false });
  }

  /** Atualiza o texto exibido quando o rótulo chega depois do valor. */
  setDisplayOption(option: ResponsavelOption | null): void {
    if (option && option.id === this.selectedId) {
      this.searchControl.setValue(option, { emitEvent: false });
    }
  }
}
