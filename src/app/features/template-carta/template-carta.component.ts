import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DEFAULT_PAGE_SIZE } from '../../core/models/common.model';
import { TemplateCarta } from '../../core/models/entities.model';
import { TemplateCartaService } from '../../core/services/domain.services';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog.component';

interface VariavelTemplate {
  chave: string;
  descricao: string;
}

const TEXTO_PADRAO = `Prezado(a) Responsável,

Pela presente comunicamos V.Sa. que encontra-se em aberto o pagamento da(s) mensalidade(s) de seu filho(a) {{aluno_nome}}, matriculado(a) no(a) {{escola_nome}} no ano de {{ano}}, referente(s) ao(s) boleto(s) vencido(s):

{{boletos}}

Tendo esgotado o prazo para pagamento no Banco Credenciado, V.Sa. deverá, dentro do prazo de 5 (cinco) dias, entrar em contato com o Escritório Jurídico ({{escritorio_endereco}}), pelo telefone {{escritorio_fone}}.

Caso V. Sa. já tenha pago a(s) mensalidade(s) em questão, queira por gentileza desconsiderar esta comunicação.`;

@Component({
  selector: 'app-template-carta',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatTooltipModule,
  ],
  templateUrl: './template-carta.component.html',
  styleUrl: './template-carta.component.scss',
})
export class TemplateCartaComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(TemplateCartaService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  @ViewChild('textoInput') textoInput?: ElementRef<HTMLTextAreaElement>;

  readonly variaveis: VariavelTemplate[] = [
    { chave: 'responsavel_nome', descricao: 'Nome do responsável' },
    { chave: 'responsavel_cpf', descricao: 'CPF formatado do responsável' },
    { chave: 'responsavel_endereco', descricao: 'Endereço completo do responsável' },
    { chave: 'aluno_nome', descricao: 'Nome do aluno' },
    { chave: 'aluno_codigo', descricao: 'Código do aluno' },
    { chave: 'escola_nome', descricao: 'Nome da escola' },
    { chave: 'escola_codigo', descricao: 'Código da escola' },
    { chave: 'entidade_nome', descricao: 'Nome da entidade' },
    { chave: 'ano', descricao: 'Ano da dívida' },
    { chave: 'boletos', descricao: 'Lista de números dos boletos' },
    { chave: 'boletos_com_vencimento', descricao: 'Boletos com mês/ano de vencimento' },
    { chave: 'data_hoje', descricao: 'Data de emissão (DD/MM/AAAA)' },
    { chave: 'escritorio_nome', descricao: 'Nome do escritório' },
    { chave: 'escritorio_endereco', descricao: 'Endereço do escritório' },
    { chave: 'escritorio_fone', descricao: 'Telefone do escritório' },
    { chave: 'escritorio_email', descricao: 'E-mail do escritório' },
  ];

  readonly displayedColumns = ['nome', 'atualizadoEm', 'acoes'];
  readonly items = signal<TemplateCarta[]>([]);
  readonly totalCount = signal(0);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly pageIndex = signal(0);
  readonly editingId = signal<string | null>(null);
  readonly filterNome = signal('');

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(255)]],
    texto: ['', Validators.required],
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

  carregarPadrao(): void {
    this.form.controls.texto.setValue(TEXTO_PADRAO);
    this.form.controls.texto.markAsDirty();
  }

  inserirVariavel(chave: string): void {
    const token = `{{${chave}}}`;
    const el = this.textoInput?.nativeElement;
    const ctrl = this.form.controls.texto;
    const current = ctrl.value ?? '';

    if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${current.slice(0, start)}${token}${current.slice(end)}`;
      ctrl.setValue(next);
      ctrl.markAsDirty();
      setTimeout(() => {
        el.focus();
        const pos = start + token.length;
        el.setSelectionRange(pos, pos);
      });
      return;
    }

    ctrl.setValue(current ? `${current} ${token}` : token);
    ctrl.markAsDirty();
  }

  edit(item: TemplateCarta): void {
    this.editingId.set(item.id);
    this.form.patchValue({
      nome: item.nome,
      texto: item.texto,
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
      nome: v.nome.trim(),
      texto: v.texto,
    };

    const request = id !== null ? this.service.update(id, dto) : this.service.create(dto);

    request.subscribe(() => {
      this.notification.success(id !== null ? 'Template atualizado.' : 'Template criado.');
      this.cancelEdit();
      this.load();
    });
  }

  remove(item: TemplateCarta): void {
    const data: ConfirmDialogData = {
      title: 'Confirmar exclusão',
      message: `Deseja excluir o template "${item.nome}"?`,
      confirmText: 'Excluir',
    };

    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px' })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.service.delete(item.id).subscribe(() => {
            this.notification.success('Template excluído.');
            if (this.editingId() === item.id) this.cancelEdit();
            this.load();
          });
        }
      });
  }
}
