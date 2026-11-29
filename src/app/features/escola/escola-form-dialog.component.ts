import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Entidade, Escola } from '../../core/models/entities.model';
import { EntidadeService, EscolaService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-escola-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './escola-form-dialog.component.html',
  styleUrl: './escola-form-dialog.component.scss',
})
export class EscolaFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly escolaService = inject(EscolaService);
  private readonly entidadeService = inject(EntidadeService);
  private readonly notification = inject(NotificationService);
  private readonly dialogRef = inject(MatDialogRef<EscolaFormDialogComponent>);
  readonly data = inject<Escola | null>(MAT_DIALOG_DATA);

  readonly entidades = signal<Entidade[]>([]);
  readonly isEdit = signal(false);

  readonly form = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.maxLength(255)]],
    nome: ['', [Validators.required, Validators.maxLength(255)]],
    entidadeId: ['', Validators.required],
    endereco: [''],
    bairro: [''],
    cidade: [''],
    uf: ['', Validators.maxLength(2)],
    cep: ['', Validators.maxLength(9)],
    email: ['', Validators.email],
    obs: [''],
  });

  ngOnInit(): void {
    this.entidadeService.getCombo().subscribe((list) => this.entidades.set(list));

    if (this.data) {
      this.isEdit.set(true);
      this.form.patchValue({
        codigo: this.data.codigo,
        nome: this.data.nome,
        entidadeId: this.data.entidadeId,
        endereco: this.data.endereco ?? '',
        bairro: this.data.bairro ?? '',
        cidade: this.data.cidade ?? '',
        uf: this.data.uf ?? '',
        cep: this.data.cep ?? '',
        email: this.data.email ?? '',
        obs: this.data.obs ?? '',
      });
      // Na edição a entidade não pode ser trocada (getRawValue ainda envia o valor original)
      this.form.controls.entidadeId.disable();
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const dto = {
      codigo: v.codigo,
      nome: v.nome,
      entidadeId: v.entidadeId,
      endereco: v.endereco || null,
      bairro: v.bairro || null,
      cidade: v.cidade || null,
      uf: v.uf || null,
      cep: v.cep || null,
      email: v.email || null,
      obs: v.obs || null,
    };

    const request = this.data
      ? this.escolaService.update(this.data.id, dto)
      : this.escolaService.create(dto);

    request.subscribe(() => {
      this.notification.success(this.data ? 'Escola atualizada.' : 'Escola criada.');
      this.dialogRef.close(true);
    });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
