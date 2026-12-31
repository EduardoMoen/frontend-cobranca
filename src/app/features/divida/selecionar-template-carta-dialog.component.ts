import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { TemplateCarta } from '../../core/models/entities.model';

export interface SelecionarTemplateCartaDialogData {
  titulo: string;
  templates: TemplateCarta[];
}

export interface SelecionarTemplateCartaDialogResult {
  confirmed: boolean;
  templateId: string | null;
}

@Component({
  selector: 'app-selecionar-template-carta-dialog',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>{{ data.titulo }}</h2>
    <mat-dialog-content>
      <p class="hint">Escolha qual template será usado no corpo da carta:</p>
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>Template</mat-label>
        <mat-select [value]="selectedId()" (selectionChange)="selectedId.set($event.value)">
          <mat-option [value]="null">Padrão do sistema</mat-option>
          @for (t of data.templates; track t.id) {
            <mat-option [value]="t.id">{{ t.nome }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="cancel()">Cancelar</button>
      <button mat-flat-button color="primary" (click)="confirm()">Gerar carta</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .hint {
        margin: 0 0 12px;
        color: rgba(0, 0, 0, 0.7);
      }
      .full-width {
        width: 100%;
        min-width: 320px;
      }
    `,
  ],
})
export class SelecionarTemplateCartaDialogComponent {
  readonly data = inject<SelecionarTemplateCartaDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(
    MatDialogRef<SelecionarTemplateCartaDialogComponent, SelecionarTemplateCartaDialogResult>
  );

  readonly selectedId = signal<string | null>(null);

  cancel(): void {
    this.dialogRef.close({ confirmed: false, templateId: null });
  }

  confirm(): void {
    this.dialogRef.close({ confirmed: true, templateId: this.selectedId() });
  }
}
