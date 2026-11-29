import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { DEFAULT_PAGE_SIZE } from '../../core/models/common.model';
import { Entidade, Escola } from '../../core/models/entities.model';
import { EntidadeService, EscolaService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EscolaFormDialogComponent } from './escola-form-dialog.component';

@Component({
  selector: 'app-escola',
  imports: [
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
  ],
  templateUrl: './escola.component.html',
  styleUrl: './escola.component.scss',
})
export class EscolaComponent implements OnInit {
  private readonly service = inject(EscolaService);
  private readonly entidadeService = inject(EntidadeService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly displayedColumns = ['codigo', 'nome', 'entidadeNome', 'cidade', 'acoes'];
  readonly items = signal<Escola[]>([]);
  readonly entidades = signal<Entidade[]>([]);
  readonly totalCount = signal(0);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly pageIndex = signal(0);

  filterEntidadeId = '';
  filterNome = '';
  filterCodigo = '';

  ngOnInit(): void {
    this.entidadeService.getCombo().subscribe((list) => this.entidades.set(list));
    this.load();
  }

  load(): void {
    this.service
      .getAll({
        entidadeId: this.filterEntidadeId,
        nome: this.filterNome,
        codigo: this.filterCodigo,
        page: this.pageIndex() + 1,
        pageSize: this.pageSize(),
      })
      .subscribe((result) => {
        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
      });
  }

  search(): void {
    this.pageIndex.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  openForm(escola: Escola | null): void {
    this.dialog
      .open(EscolaFormDialogComponent, { data: escola, width: '640px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.load();
      });
  }

  remove(item: Escola): void {
    const data: ConfirmDialogData = {
      title: 'Confirmar exclusão',
      message: `Deseja excluir a escola "${item.nome}"?`,
      confirmText: 'Excluir',
    };

    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px' })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.service.delete(item.id).subscribe(() => {
            this.notification.success('Escola excluída.');
            this.load();
          });
        }
      });
  }
}
