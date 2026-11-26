import { Component, inject } from '@angular/core';
import {
  SimpleCrudComponent,
  SimpleCrudService,
} from '../../shared/components/simple-crud/simple-crud.component';
import { AlineaService } from '../../core/services/domain.services';

@Component({
  selector: 'app-alinea',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud [title]="'Alíneas'" [service]="service" [requiresCodigo]="true" />`,
})
export class AlineaComponent {
  readonly service = inject(AlineaService) as unknown as SimpleCrudService;
}
