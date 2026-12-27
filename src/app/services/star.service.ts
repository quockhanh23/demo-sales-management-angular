import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {ProductRating} from "../models/ProductRating";
import {StarCount} from "../models/star-count";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrlHttp + "/api/stars"

@Injectable({
  providedIn: 'root'
})
export class StarService {

  constructor(private http: HttpClient) {
  }

  countStarByProduct(idProduct: any): Observable<StarCount[]> {
    return this.http.get<StarCount[]>(API_URL + '/get-star-count?idProduct=' + `${idProduct}`)
  }

  createProductRating(idProduct: any, idUser: any, type: any): Observable<any> {
    return this.http.post<any>(API_URL + `/create-star?idProduct=${idProduct}&idUser=${idUser}&type=${type}`, {})
  }

  getAllStarByProductAndUser(idProduct: any, idUser: any): Observable<ProductRating> {
    return this.http.get<ProductRating>(API_URL + '/get-star-by-user?idProduct=' + `${idProduct}&idUser=${idUser}`)
  }
}
