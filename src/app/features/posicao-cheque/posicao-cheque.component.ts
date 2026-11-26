import { Component, inject } from '@angular/core';
import {
  SimpleCrudComponent,
  SimpleCrudService,
} from '../../shared/components/simple-crud/simple-crud.component';
import { PosicaoChequeService } from '../../core/services/domain.services';

@Component({
  selector: 'app-posicao-cheque',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud [title]="'Posições de Cheque'" [service]="service" />`,
})
export class PosicaoChequeComponent {
  readonly service = inject(PosicaoChequeService) as unknown as SimpleCrudService;
}
