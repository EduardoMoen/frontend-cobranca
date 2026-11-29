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
import { Entidade, Responsavel } from '../../core/models/entities.model';
import { EntidadeService, ResponsavelService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';

const ESTADOS_CIVIS = ['Solteiro', 'Casado', 'Divorciado', 'Viúvo', 'União Estável', 'Separado', 'Outro'];

@Component({
  selector: 'app-responsavel-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './responsavel-form-dialog.component.html',
  styleUrl: './responsavel-form-dialog.component.scss',
})
export class ResponsavelFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly responsavelService = inject(ResponsavelService);
  private readonly entidadeService = inject(EntidadeService);
  private readonly notification = inject(NotificationService);
  private readonly dialogRef = inject(MatDialogRef<ResponsavelFormDialogComponent>);
  readonly data = inject<Responsavel | null>(MAT_DIALOG_DATA);

  readonly entidades = signal<Entidade[]>([]);
  readonly estadosCivis = ESTADOS_CIVIS;
  readonly isEdit = signal(false);

  readonly form = this.fb.nonNullable.group({
    cpf: ['', [Validators.required, Validators.maxLength(14)]],
    nome: ['', [Validators.required, Validators.maxLength(255)]],
    entidadeId: ['', Validators.required],
    nascimento: [''],
    endereco: [''],
    complemento: [''],
    bairro: [''],
    cidade: [''],
    uf: ['', Validators.maxLength(2)],
    cep: ['', Validators.maxLength(9)],
    rg: ['', Validators.maxLength(20)],
    rgEmissao: [''],
    estadoCivil: [''],
    telefones: [''],
    email: ['', Validators.email],
    obs: [''],
  });

  ngOnInit(): void {
    this.entidadeService.getCombo().subscribe((list) => this.entidades.set(list));

    if (this.data) {
      this.isEdit.set(true);
      this.form.patchValue({
        cpf: this.data.cpf,
        nome: this.data.nome,
        entidadeId: this.data.entidadeId,
        nascimento: this.data.nascimento ?? '',
        endereco: this.data.endereco ?? '',
        complemento: this.data.complemento ?? '',
        bairro: this.data.bairro ?? '',
        cidade: this.data.cidade ?? '',
        uf: this.data.uf ?? '',
        cep: this.data.cep ?? '',
        rg: this.data.rg ?? '',
        rgEmissao: this.data.rgEmissao ?? '',
        estadoCivil: this.data.estadoCivil ?? '',
        telefones: this.data.telefones ?? '',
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
      cpf: v.cpf,
      nome: v.nome,
      entidadeId: v.entidadeId,
      nascimento: v.nascimento || null,
      endereco: v.endereco || null,
      complemento: v.complemento || null,
      bairro: v.bairro || null,
      cidade: v.cidade || null,
      uf: v.uf || null,
      cep: v.cep || null,
      rg: v.rg || null,
      rgEmissao: v.rgEmissao || null,
      estadoCivil: v.estadoCivil || null,
      telefones: v.telefones || null,
      email: v.email || null,
      obs: v.obs || null,
    };

    const request = this.data
      ? this.responsavelService.update(this.data.id, dto)
      : this.responsavelService.create(dto);

    request.subscribe(() => {
      this.notification.success(this.data ? 'Responsável atualizado.' : 'Responsável criado.');
      this.dialogRef.close(true);
    });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
