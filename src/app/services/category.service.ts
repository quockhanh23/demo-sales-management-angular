import {Injectable} from '@angular/core';
import {environment} from "../../environments/environment";
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {Category} from "../models/category";

const API_URL = environment.apiUrlHttp + "/api/categories"

@Injectable({
  providedIn: 'root'
})
export class CategoryService {

  constructor(private http: HttpClient) {
  }

  getAllCategory(): Observable<any> {
    return this.http.get<any>(API_URL + '/get-all-category')
  }

  createCategory(category: Category, idUser: any): Observable<Category> {
    return this.http.post<Category>(API_URL + `/create-category?idUser=${idUser}`, category)
  }

  updateCategory(idCategory: any, category: Category, idUser: any): Observable<any> {
    return this.http.post<any>(API_URL + `/update-category?idCategory=${idCategory}&idUser=${idUser}`, category)
  }

  deleteCategory(idCategory: any, idUser: any): Observable<any> {
    return this.http.delete<any>(API_URL + `/delete-category?idCategory=${idCategory}&idUser=${idUser}`)
  }

}
