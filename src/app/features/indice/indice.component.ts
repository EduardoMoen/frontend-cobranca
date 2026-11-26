import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { DEFAULT_PAGE_SIZE } from '../../core/models/common.model';
import { Indice } from '../../core/models/entities.model';
import { IndiceService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-indice',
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
  templateUrl: './indice.component.html',
  styleUrl: './indice.component.scss',
})
export class IndiceComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(IndiceService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly displayedColumns = ['ano', 'mes', 'valorIndice', 'acoes'];
  readonly items = signal<Indice[]>([]);
  readonly totalCount = signal(0);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly pageIndex = signal(0);
  readonly editingId = signal<number | null>(null);
  readonly filterAno = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    ano: [new Date().getFullYear(), [Validators.required, Validators.min(1900), Validators.max(2100)]],
    mes: [1, [Validators.required, Validators.min(1), Validators.max(12)]],
    valorIndice: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service
      .getAll({
        ano: this.filterAno(),
        page: this.pageIndex() + 1,
        pageSize: this.pageSize(),
      })
      .subscribe((result) => {
        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
      });
  }

  searchByAno(value: string): void {
    this.filterAno.set(value ? Number(value) : null);
    this.pageIndex.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  edit(item: Indice): void {
    this.editingId.set(item.id);
    this.form.patchValue({ ano: item.ano, mes: item.mes, valorIndice: item.valorIndice });
    this.form.controls.ano.disable();
    this.form.controls.mes.disable();
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.form.enable();
    this.form.reset({ ano: new Date().getFullYear(), mes: 1, valorIndice: 0 });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.editingId();
    const value = this.form.getRawValue();

    const request = id !== null
      ? this.service.update(id, { valorIndice: value.valorIndice })
      : this.service.create(value);

    request.subscribe(() => {
      this.notification.success(id !== null ? 'Índice atualizado.' : 'Índice criado.');
      this.cancelEdit();
      this.load();
    });
  }

  remove(item: Indice): void {
    const data: ConfirmDialogData = {
      title: 'Confirmar exclusão',
      message: `Excluir o índice de ${String(item.mes).padStart(2, '0')}/${item.ano}?`,
      confirmText: 'Excluir',
    };

    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px' })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.service.delete(item.id).subscribe(() => {
            this.notification.success('Índice excluído.');
            this.load();
          });
        }
      });
  }
}
