import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { CrudService } from '../../../core/services/crud.service';
import { NotificationService } from '../../../core/services/notification.service';
import { DEFAULT_PAGE_SIZE } from '../../../core/models/common.model';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../confirm-dialog/confirm-dialog.component';

interface SimpleEntity {
  id: number | string;
  nome: string;
}

type SimpleDto = { id?: number; nome: string };

export type SimpleCrudService = CrudService<SimpleEntity, SimpleDto, SimpleDto, number | string>;

/**
 * CRUD genérico para entidades que possuem apenas o campo "nome".
 * Reutilizado por Alinea, Banco, TipoCobranca, Andamento, Lugar,
 * PosicaoCheque e PosicaoContrato.
 */
@Component({
  selector: 'app-simple-crud',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
  ],
  templateUrl: './simple-crud.component.html',
  styleUrl: './simple-crud.component.scss',
})
export class SimpleCrudComponent implements OnInit {
  readonly title = input.required<string>();
  readonly service = input.required<SimpleCrudService>();

  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  /**
   * Exibe o campo "Código" (id inteiro informado pelo usuário).
   * Necessário para Banco, Tipo de cobrança e Alínea, cuja chave não é gerada pelo BackEndPy.
   */
  readonly requiresCodigo = input(false);

  readonly displayedColumns = computed(() =>
    this.requiresCodigo() ? ['codigo', 'nome', 'acoes'] : ['nome', 'acoes']
  );
  readonly items = signal<SimpleEntity[]>([]);
  readonly totalCount = signal(0);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly pageIndex = signal(0);
  readonly editingId = signal<number | string | null>(null);
  readonly searchTerm = signal('');

  readonly form = this.fb.group({
    codigo: this.fb.control<number | null>(null),
    nome: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(255)]),
  });

  ngOnInit(): void {
    if (this.requiresCodigo()) {
      this.form.controls.codigo.addValidators([Validators.required, Validators.min(1)]);
      this.form.controls.codigo.updateValueAndValidity();
    }
    this.load();
  }

  load(): void {
    this.service()
      .getAll({
        nome: this.searchTerm(),
        page: this.pageIndex() + 1,
        pageSize: this.pageSize(),
      })
      .subscribe((result) => {
        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
      });
  }

  search(term: string): void {
    this.searchTerm.set(term);
    this.pageIndex.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  edit(item: SimpleEntity): void {
    this.editingId.set(item.id);
    this.form.patchValue({ codigo: typeof item.id === 'number' ? item.id : null, nome: item.nome });
    // O código é a chave do registro: não muda na edição
    this.form.controls.codigo.disable();
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.form.reset();
    this.form.controls.codigo.enable();
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { codigo, nome } = this.form.getRawValue();
    const dto: SimpleDto = this.requiresCodigo() && codigo !== null ? { id: codigo, nome } : { nome };
    const id = this.editingId();

    const request = id !== null
      ? this.service().update(id, dto)
      : this.service().create(dto);

    request.subscribe(() => {
      this.notification.success(id !== null ? 'Registro atualizado.' : 'Registro criado.');
      this.cancelEdit();
      this.load();
    });
  }

  remove(item: SimpleEntity): void {
    const data: ConfirmDialogData = {
      title: 'Confirmar exclusão',
      message: `Deseja realmente excluir "${item.nome}"?`,
      confirmText: 'Excluir',
    };

    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px' })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.service().delete(item.id).subscribe(() => {
            this.notification.success('Registro excluído.');
            this.load();
          });
        }
      });
  }
}
