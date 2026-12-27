import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {ProductDTO} from "../models/product-dto";
import {Product} from "../models/product";
import {PageImpl} from "../models/page-impl";
import {Page} from "../models/page";
import {PAGE_SIZE} from "../shared/utils";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrlHttp + "/api/products"

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  constructor(private http: HttpClient) {
  }

  getAllProduct(productName: string, stock: string, page: number, size: number): Observable<PageImpl> {
    return this.http.get<PageImpl>(API_URL +
      `/getAllProduct?productName=${encodeURIComponent(productName)}&stock=${stock}&page=${page}&size=${size}`);
  }

  detailProduct(idProduct: any): Observable<ProductDTO> {
    return this.http.get<ProductDTO>(API_URL + '/detailProduct?idProduct=' + `${idProduct}`)
  }

  createProduct(product: Product, idUser: any): Observable<Product> {
    return this.http.post<Product>(API_URL + '/create-product?idUser=' + `${idUser}`, product)
  }

  updateProduct(product: Product, idProduct: any, idUser: any): Observable<Product> {
    return this.http.put<Product>(API_URL + `/update-product?idProduct=${idProduct}&idUser=${idUser}`, product)
  }

  updateStatusProduct(idProduct: any, idUser: any, status: 'ACTIVE' | 'INACTIVE'): Observable<any> {
    return this.http.delete<any>(API_URL + `/update-status-product?idProduct=${idProduct}&idUser=${idUser}&status=${status}`)
  }

  deleteProduct(idProduct: any, idUser: any): Observable<any> {
    return this.http.delete<any>(API_URL + `/delete-product?idProduct=${idProduct}&idUser=${idUser}`)
  }

  /** Mọi sản phẩm chưa xóa, cho trang quản lý */
  searchForAdmin(idUser: any, productName: string, filter: string, page: number): Observable<Page<ProductDTO>> {
    return this.http.get<Page<ProductDTO>>(API_URL + `/get-admin-product?idUser=${idUser}` +
      `&productName=${encodeURIComponent(productName)}&filter=${filter}&page=${page}&size=${PAGE_SIZE}`)
  }

  /** originalQuantity: số lượng lúc mở ô sửa, để backend phát hiện tồn kho đã thay đổi */
  updatePriceAndQuantity(idProduct: any, idUser: any,
                         value: { price: string, quantity: number, originalQuantity?: number }): Observable<any> {
    return this.http.put<any>(API_URL + `/update-price-quantity?idProduct=${idProduct}&idUser=${idUser}`, value)
  }

  getAllInactiveProduct(idUser: any): Observable<ProductDTO[]> {
    return this.http.get<ProductDTO[]>(API_URL + `/get-inactive-product?idUser=${idUser}`)
  }
}
