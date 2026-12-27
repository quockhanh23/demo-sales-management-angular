import {Component, OnDestroy, OnInit} from '@angular/core';
import {getErrorMessage, getLoginBackUrl, getReturnUrl} from "../../shared/utils";
import {UserService} from "../../services/user.service";
import {User} from "../../models/user";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {ActivatedRoute, Router} from "@angular/router";
import {Subscription, switchMap} from "rxjs";
import {AuthService} from "../../services/auth.service";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit, OnDestroy {

  user!: User
  messageErrorLogin?: string;
  private loginRequest?: Subscription;

  userForm: FormGroup = this.formBuilder.group({
    username: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required),
  });

  constructor(private userService: UserService,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private formBuilder: FormBuilder,
              private auth: AuthService) {
    // Không ghi đè previousUrl ở đây: lúc này URL đã là /login, ghi đè thì nút "Quay lại" luôn về trang chủ
  }

  ngOnInit(): void {
  }

  ngOnDestroy(): void {
    // Đã sang trang khác trong lúc chờ: coi như thôi đăng nhập, không kéo người dùng về
    this.loginRequest?.unsubscribe();
  }

  login() {
    let user = {
      username: this.userForm.value.username,
      password: this.userForm.value.password,
    }
    this.messageErrorLogin = undefined;
    // Chỉ chuyển trang khi đã lưu đủ id và role, vì các trang khác đọc chúng ngay lúc mở
    this.loginRequest?.unsubscribe();
    this.loginRequest = this.userService.login(user).pipe(
      switchMap(() => this.userService.findByUsername(user.username))
    ).subscribe(rs => {
      this.auth.save(rs);
      const returnUrl = getReturnUrl(this.activatedRoute.snapshot.queryParamMap.get('returnUrl'));
      // replaceUrl: bấm Back sau khi đăng nhập không quay lại trang đăng nhập
      this.router.navigateByUrl(returnUrl, {replaceUrl: true}).then();
    }, error => {
      this.messageErrorLogin = getErrorMessage(error, "Đăng nhập thất bại, vui lòng thử lại");
    })
  }

  goBack() {
    this.router.navigateByUrl(getLoginBackUrl(this.activatedRoute.snapshot.queryParamMap.get('returnUrl'))).then();
  }
}
