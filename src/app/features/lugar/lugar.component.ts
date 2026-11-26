import { Component, inject } from '@angular/core';
import {
  SimpleCrudComponent,
  SimpleCrudService,
} from '../../shared/components/simple-crud/simple-crud.component';
import { LugarService } from '../../core/services/domain.services';

@Component({
  selector: 'app-lugar',
  imports: [SimpleCrudComponent],
  template: `<app-simple-crud [title]="'Lugares'" [service]="service" />`,
})
export class LugarComponent {
  readonly service = inject(LugarService) as unknown as SimpleCrudService;
}
