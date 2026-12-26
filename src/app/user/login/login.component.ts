import {Component, OnInit} from '@angular/core';
import {getPreviousUrl} from "../../shared/utils";
import {UserService} from "../../services/user.service";
import {User} from "../../models/user";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {Router} from "@angular/router";
import {switchMap} from "rxjs";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {

  user!: User
  messageErrorLogin?: string;

  userForm: FormGroup = this.formBuilder.group({
    username: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required),
  });

  constructor(private userService: UserService,
              private router: Router,
              private formBuilder: FormBuilder) {
    // Không ghi đè previousUrl ở đây: lúc này URL đã là /login, ghi đè thì nút "Quay lại" luôn về trang chủ
  }

  ngOnInit(): void {
  }

  login() {
    let user = {
      username: this.userForm.value.username,
      password: this.userForm.value.password,
    }
    this.messageErrorLogin = undefined;
    // Chỉ chuyển trang khi đã lưu đủ id và role, vì các trang khác đọc chúng ngay lúc mở
    this.userService.login(user).pipe(
      switchMap(() => this.userService.findByUsername(user.username))
    ).subscribe(rs => {
      localStorage.setItem("user", user.username)
      localStorage.setItem("id", rs.id)
      localStorage.setItem("role", rs.role)
      this.router.navigate(["/"]).then();
    }, error => {
      this.messageErrorLogin = error?.error?.message ?? "Đăng nhập thất bại, vui lòng thử lại";
    })
  }

  readonly getPreviousUrl = getPreviousUrl;
}
