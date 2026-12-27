import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {ProductDTO} from "../models/product-dto";
import {ShoppingCartDTO} from "../models/ShoppingCartDTO";
import {ReorderResult} from "../models/reorder-result";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrlHttp + "/api/orders"

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  constructor(private http: HttpClient) {
  }

  addToCart(idUser: any, productDTO: ProductDTO): Observable<ProductDTO> {
    return this.http.post<ProductDTO>(API_URL + `/add-to-cart?idUser=${idUser}`, productDTO)
  }

  /** Mua lại: thêm các sản phẩm của đơn cũ vào giỏ hiện tại */
  reorder(idUser: any, idShoppingCart: any): Observable<ReorderResult> {
    return this.http.post<ReorderResult>(API_URL + `/reorder?idUser=${idUser}&idShoppingCart=${idShoppingCart}`, {})
  }

  removeFromCart(idUser: any, idProduct: any): Observable<any> {
    return this.http.delete<ProductDTO>(API_URL +
      `/remove-from-cart?idUser=${idUser}&idProduct=${idProduct}`)
  }

  increaseProduct(idUser: any, idProduct: any): Observable<any> {
    return this.http.put<any>(API_URL +
      `/increase-product?idUser=${idUser}&idProduct=${idProduct}`, {})
  }

  decreaseProduct(idUser: any, idProduct: any): Observable<any> {
    return this.http.put<any>(API_URL +
      `/decrease-product?idUser=${idUser}&idProduct=${idProduct}`, {})
  }

  getAllProductsInCartByUser(idUser: any): Observable<any> {
    return this.http.get<any>(API_URL + `/count-order?idUser=${idUser}`)
  }

  getDetailOrder(idUser: any): Observable<ShoppingCartDTO> {
    return this.http.get<ShoppingCartDTO>(API_URL + `/all-in-cart?idUser=${idUser}`)
  }

  getDetailShoppingCartById(idUser: any, idShoppingCart: any): Observable<ShoppingCartDTO> {
    return this.http.get<ShoppingCartDTO>(API_URL +
      `/get-detail-shopping-cart?idUser=${idUser}&idShoppingCart=${idShoppingCart}`)
  }
}
