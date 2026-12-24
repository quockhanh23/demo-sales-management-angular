import {Component, OnInit} from '@angular/core';
import {Router} from "@angular/router";

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit {

  username?: string | null
  role?: string | null

  constructor(private router: Router) {
  }

  ngOnInit(): void {
    this.username = localStorage.getItem("user")
    this.role = localStorage.getItem("role")
  }

  get isAdmin(): boolean {
    return this.role == "ROLE_ADMIN";
  }

  logOut() {
    localStorage.clear();
    this.router.navigate(['/login']).then()
  }
}
