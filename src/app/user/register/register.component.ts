import {Component, OnDestroy, OnInit} from '@angular/core';
import {getErrorMessage, getLoginBackUrl} from "../../shared/utils";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {UserService} from "../../services/user.service";
import {ActivatedRoute, Router} from "@angular/router";
import {User} from "../../models/user";
import {ToastService} from "../../services/toast.service";
import {whitespaceValidator} from "../../shared/validators";

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit, OnDestroy {

  messageErrorRegister?: string
  isSubmitting = false
  private destroyed = false
  userForm: FormGroup = this.formBuilder.group({
    username: new FormControl('', [Validators.required, whitespaceValidator()]),
    password: new FormControl('', [Validators.required, whitespaceValidator()]),
    confirmPassword: new FormControl('', [Validators.required, whitespaceValidator()]),
    phone: new FormControl('', [Validators.required, whitespaceValidator()]),
    pin: new FormControl('', [Validators.required, whitespaceValidator()]),
    fullName: new FormControl('', [Validators.required, whitespaceValidator()]),
    dateOfBirth: new FormControl(''),
  });

  constructor(private userService: UserService,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private formBuilder: FormBuilder,
              private toast: ToastService) {
  }

  ngOnInit(): void {
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  register() {
    if (this.isSubmitting) return;
    if (this.userForm.value.password !== this.userForm.value.confirmPassword) {
      this.messageErrorRegister = "Mật khẩu xác nhận không khớp"
      return
    }
    this.messageErrorRegister = undefined
    let userRequest = {} as User
    userRequest.username = this.userForm.value.username
    userRequest.password = this.userForm.value.password
    userRequest.confirmPassword = this.userForm.value.confirmPassword
    userRequest.phone = this.userForm.value.phone
    userRequest.pin = this.userForm.value.pin
    userRequest.fullName = this.userForm.value.fullName
    if (this.userForm.value.dateOfBirth) userRequest.dateOfBirth = this.userForm.value.dateOfBirth

    this.isSubmitting = true
    this.userService.register(userRequest).subscribe(() => {
      // Đã sang trang khác trong lúc chờ: chỉ báo ngắn, không kéo người dùng về trang đăng nhập
      if (this.destroyed) {
        this.toast.show("Đăng ký thành công, bạn có thể đăng nhập");
        return;
      }
      alert("Đăng ký thành công, chuyển đến trang đăng nhập")
      this.router.navigate(["/login"], {queryParamsHandling: "preserve"}).then();
    }, errorObject => {
      this.isSubmitting = false
      this.messageErrorRegister = getErrorMessage(errorObject, "Có lỗi xảy ra, vui lòng thử lại")
    })
  }

  goBack() {
    this.router.navigateByUrl(getLoginBackUrl(this.activatedRoute.snapshot.queryParamMap.get('returnUrl'))).then();
  }
}
