import { Component, inject } from '@angular/core';
import {
  SimpleCrudComponent,
  SimpleCrudService,
} from '../../shared/components/simple-crud/simple-crud.component';
import { AndamentoService } from '../../core/services/domain.services';

@Component({
  selector: 'app-andamento',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud [title]="'Andamentos'" [service]="service" />`,
})
export class AndamentoComponent {
  readonly service = inject(AndamentoService) as unknown as SimpleCrudService;
}
