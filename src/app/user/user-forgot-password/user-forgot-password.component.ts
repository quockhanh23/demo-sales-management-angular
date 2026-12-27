import {Component, OnInit} from '@angular/core';
import {getErrorMessage} from "../../shared/utils";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {UserService} from "../../services/user.service";
import {Router} from "@angular/router";
import {whitespaceValidator} from "../../shared/validators";
import {User} from "../../models/user";

@Component({
  selector: 'app-user-forgot-password',
  templateUrl: './user-forgot-password.component.html',
  styleUrls: ['./user-forgot-password.component.css']
})
export class UserForgotPasswordComponent implements OnInit {

  user?: User
  messageError?: string
  isSubmitting = false
  userForm: FormGroup = this.formBuilder.group({
    username: new FormControl('', [Validators.required, whitespaceValidator()]),
    pin: new FormControl('', [Validators.required, whitespaceValidator()]),
  });

  constructor(private userService: UserService,
              private router: Router,
              private formBuilder: FormBuilder) {
  }

  ngOnInit(): void {
  }

  sendPinCode() {
    // Bấm đúp sẽ đặt lại mật khẩu 2 lần, mật khẩu hiện ra có thể không phải cái cuối cùng
    if (this.isSubmitting) return;
    this.isSubmitting = true
    let user = {
      username: this.userForm.value.username,
      pin: this.userForm.value.pin,
    }
    this.messageError = undefined
    this.user = undefined
    this.userService.resetPassword(user).subscribe(rs => {
      this.isSubmitting = false
      this.user = rs
    }, error => {
      this.isSubmitting = false
      this.messageError = getErrorMessage(error, "Có lỗi xảy ra, vui lòng thử lại")
    });
  }

}
