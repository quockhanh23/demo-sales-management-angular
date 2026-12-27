import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {UserDTO} from "../models/user-dto";
import {environment} from "../../environments/environment";
import {Page} from "../models/page";
import {Dashboard} from "../models/dashboard";
import {PAGE_SIZE} from "../shared/utils";

const API_URL = environment.apiUrlHttp + "/api/admin"

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  constructor(private http: HttpClient) {
  }

  getDashboard(idAdmin: any): Observable<Dashboard> {
    return this.http.get<Dashboard>(API_URL + `/dashboard?idAdmin=${idAdmin}`)
  }

  /** status: 'ACTIVE' | 'BANED', rỗng thì lấy tất cả */
  getAllUser(idAdmin: any, page: number, keyword = '', status = ''): Observable<Page<UserDTO>> {
    return this.http.get<Page<UserDTO>>(API_URL + `/get-all-user?idAdmin=${idAdmin}&page=${page}&size=${PAGE_SIZE}` +
      `&keyword=${encodeURIComponent(keyword)}&status=${status}`)
  }

  userAction(idAdmin: any, idUser: any, type: string): Observable<any> {
    return this.http.post<any>(API_URL + `/user-action?idAdmin=${idAdmin}&idUser=${idUser}&type=${type}`, {})
  }

}
