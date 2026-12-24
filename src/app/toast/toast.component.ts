import {Component} from '@angular/core';
import {ToastService} from "../services/toast.service";

@Component({
  selector: 'app-toast',
  template: `<div id="snackbar" role="status" aria-live="polite" [class.show]="toast.visible">{{toast.message}}</div>`
})
export class ToastComponent {
  constructor(public toast: ToastService) {
  }
}
