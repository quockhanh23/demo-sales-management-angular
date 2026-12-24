import {Component, OnInit} from '@angular/core';
import {UserService} from "../../services/user.service";
import {User} from "../../models/user";
import {FormBuilder, FormControl, FormGroup} from "@angular/forms";
import {Router} from "@angular/router";
import {switchMap} from "rxjs";
import {environment} from "../../../environments/environment";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {

  user!: User
  messageErrorLogin?: string;

  userForm: FormGroup = this.formBuilder.group({
    username: new FormControl(''),
    password: new FormControl(''),
  });

  constructor(private userService: UserService,
              private router: Router,
              private formBuilder: FormBuilder) {
    environment.previousUrl = window.location.pathname;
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

  reload() {
    setTimeout(() => {
      window.location.reload()
    }, 50)
  }

  getPreviousUrl() {
    if (environment.previousUrl == '' || environment.previousUrl == "/login") {
      return "/"
    } else {
      return environment.previousUrl
    }
  }
}
