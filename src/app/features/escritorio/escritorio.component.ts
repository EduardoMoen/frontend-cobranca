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
import { Escritorio } from '../../core/models/entities.model';
import { EscritorioService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-escritorio',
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
  templateUrl: './escritorio.component.html',
  styleUrl: './escritorio.component.scss',
})
export class EscritorioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(EscritorioService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly displayedColumns = ['nome', 'email', 'fone', 'acoes'];
  readonly items = signal<Escritorio[]>([]);
  readonly totalCount = signal(0);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly pageIndex = signal(0);
  readonly editingId = signal<string | null>(null);
  readonly filterNome = signal('');

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.email, Validators.maxLength(255)]],
    endereco: ['', Validators.maxLength(255)],
    fone: ['', Validators.maxLength(50)],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service
      .getAll({ nome: this.filterNome(), page: this.pageIndex() + 1, pageSize: this.pageSize() })
      .subscribe((result) => {
        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
      });
  }

  search(nome: string): void {
    this.filterNome.set(nome);
    this.pageIndex.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  edit(item: Escritorio): void {
    this.editingId.set(item.id);
    this.form.patchValue({
      nome: item.nome,
      email: item.email ?? '',
      endereco: item.endereco ?? '',
      fone: item.fone ?? '',
    });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.form.reset();
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.editingId();
    const v = this.form.getRawValue();
    const dto = {
      nome: v.nome,
      email: v.email || null,
      endereco: v.endereco || null,
      fone: v.fone || null,
    };

    const request = id !== null ? this.service.update(id, dto) : this.service.create(dto);

    request.subscribe(() => {
      this.notification.success(id !== null ? 'Escritório atualizado.' : 'Escritório criado.');
      this.cancelEdit();
      this.load();
    });
  }

  remove(item: Escritorio): void {
    const data: ConfirmDialogData = {
      title: 'Confirmar exclusão',
      message: `Deseja excluir o escritório "${item.nome}"?`,
      confirmText: 'Excluir',
    };

    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px' })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.service.delete(item.id).subscribe(() => {
            this.notification.success('Escritório excluído.');
            this.load();
          });
        }
      });
  }
}
