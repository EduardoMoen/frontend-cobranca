import { Component, inject } from '@angular/core';
import {
  SimpleCrudComponent,
  SimpleCrudService,
} from '../../shared/components/simple-crud/simple-crud.component';
import { TipoCobrancaService } from '../../core/services/domain.services';

@Component({
  selector: 'app-tipo-cobranca',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud [title]="'Tipos de Cobrança'" [service]="service" [requiresCodigo]="true" />`,
})
export class TipoCobrancaComponent {
  readonly service = inject(TipoCobrancaService) as unknown as SimpleCrudService;
}
