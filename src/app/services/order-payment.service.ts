import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {environment} from "../../environments/environment";
import {Page} from "../models/page";
import {PAGE_SIZE} from "../shared/utils";
import {Observable} from "rxjs";
import {OrderPayment} from "../models/order-payment";
import {OrderPaymentHistory} from "../models/order-payment-history";

const API_URL = environment.apiUrlHttp + "/api/payments"

@Injectable({
  providedIn: 'root'
})
export class OrderPaymentService {

  constructor(private http: HttpClient) {
  }

  createPayment(orderPayment: any): Observable<any> {
    return this.http.post<any>(API_URL + '/create-payment', orderPayment)
  }

  updateStatusPayment(idUser: any, idOrderPayment: any, status: string): Observable<any> {
    return this.http.put<any>(API_URL +
      `/update-status-payment?idUser=${idUser}&idOrderPayment=${idOrderPayment}&status=${status}`, {})
  }

  requestReturn(idUser: any, idOrderPayment: any, reason: string): Observable<OrderPayment> {
    return this.http.put<OrderPayment>(API_URL +
      `/request-return?idUser=${idUser}&idOrderPayment=${idOrderPayment}`, {reason})
  }

  rejectReturn(idUser: any, idOrderPayment: any, reason: string): Observable<OrderPayment> {
    return this.http.put<OrderPayment>(API_URL +
      `/reject-return?idUser=${idUser}&idOrderPayment=${idOrderPayment}`, {reason})
  }

  getAllReturnRequested(idUser: any, page: number): Observable<Page<OrderPayment>> {
    return this.http.get<Page<OrderPayment>>(API_URL +
      `/get-return-requested?idUser=${idUser}&page=${page}&size=${PAGE_SIZE}`)
  }

  getAllOrderPaymentByIdUserAndOrderPaymentStatus(idUser: any, orderPaymentStatus: any, page: number): Observable<Page<OrderPayment>> {
    return this.http.get<Page<OrderPayment>>(API_URL +
      `/get-all-order-payment?idUser=${idUser}&page=${page}&size=${PAGE_SIZE}&orderPaymentStatus=${orderPaymentStatus}`)
  }

  getAllOrderPaymentByOrderPaymentStatus(idUser: any, orderPaymentStatus: any, page: number): Observable<Page<OrderPayment>> {
    return this.http.get<Page<OrderPayment>>(API_URL +
      `/get-all-payment?idUser=${idUser}&page=${page}&size=${PAGE_SIZE}&orderPaymentStatus=${orderPaymentStatus}`)
  }

  getDetailOrderPayment(idUser: any, idOrderPayment: any): Observable<OrderPayment> {
    return this.http.get<OrderPayment>(API_URL +
      `/get-detail-order-payment?idUser=${idUser}&idOrderPayment=${idOrderPayment}`)
  }

  getAllHistoryOfOrderPayment(idUser: any, idOrderPayment: any): Observable<OrderPaymentHistory[]> {
    return this.http.get<OrderPaymentHistory[]>(API_URL +
      `/get-all-history-order-payment?idUser=${idUser}&idOrderPayment=${idOrderPayment}`)
  }
}
