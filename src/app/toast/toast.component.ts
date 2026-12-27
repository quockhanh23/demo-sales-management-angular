import {Component} from '@angular/core';
import {ToastService} from "../services/toast.service";

@Component({
  selector: 'app-toast',
  template: `
    <div id="snackbar" role="status" aria-live="polite" [class.show]="toast.visible" [class.error]="toast.isError">
      <span class="material-icons" aria-hidden="true">{{toast.isError ? 'error' : 'check_circle'}}</span>
      <span>{{toast.message}}</span>
    </div>`
})
export class ToastComponent {
  constructor(public toast: ToastService) {
  }
}
