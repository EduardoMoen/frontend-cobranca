import { Component, inject } from '@angular/core';
import {
  SimpleCrudComponent,
  SimpleCrudService,
} from '../../shared/components/simple-crud/simple-crud.component';
import { PosicaoContratoService } from '../../core/services/domain.services';

@Component({
  selector: 'app-posicao-contrato',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud [title]="'Posições de Contrato'" [service]="service" />`,
})
export class PosicaoContratoComponent {
  readonly service = inject(PosicaoContratoService) as unknown as SimpleCrudService;
}
