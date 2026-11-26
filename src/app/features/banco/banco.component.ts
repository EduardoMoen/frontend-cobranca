import { Component, inject } from '@angular/core';
import {
  SimpleCrudComponent,
  SimpleCrudService,
} from '../../shared/components/simple-crud/simple-crud.component';
import { BancoService } from '../../core/services/domain.services';

@Component({
  selector: 'app-banco',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud [title]="'Bancos'" [service]="service" [requiresCodigo]="true" />`,
})
export class BancoComponent {
  readonly service = inject(BancoService) as unknown as SimpleCrudService;
}
