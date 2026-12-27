import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {Address} from "../models/address";
import {environment} from "../../environments/environment";
import {Province} from "../models/province";

const API_URL = environment.apiUrlHttp + "/api/address"
const PROVINCES_URL = "assets/data/provinces.json";

@Injectable({
  providedIn: 'root'
})
export class AddressService {

  constructor(private httpClient: HttpClient) {
  }

  getAllAddressByUser(idUser: any): Observable<Address[]> {
    return this.httpClient.get<Address[]>(API_URL + '/get-all-address-by-user?idUser=' + `${idUser}`)
  }

  getAddressInUse(idUser: any): Observable<Address> {
    return this.httpClient.get<Address>(API_URL + '/get-address-in-use?idUser=' + `${idUser}`)
  }

  getDetailAddress(idUser: any, idAddress: any): Observable<Address> {
    return this.httpClient.get<Address>(API_URL + `/get-detail-address?idUser=${idUser}&idAddress=${idAddress}`)
  }

  createAddress(idUser: any, address: Address): Observable<Address> {
    return this.httpClient.post<Address>(API_URL + `/create-address?idUser=${idUser}`, address)
  }

  updateAddress(idUser: any, idAddress: any, address: Address): Observable<any> {
    return this.httpClient.put<any>(API_URL + `/update-address?idUser=${idUser}&idAddress=${idAddress}`, address)
  }

  selectAddress(idUser: any, idAddress: any): Observable<Address> {
    return this.httpClient.put<Address>(API_URL + `/select-address?idUser=${idUser}&idAddress=${idAddress}`, {})
  }

  deleteAddress(idUser: any, idAddress: any): Observable<Address> {
    return this.httpClient.delete<Address>(API_URL + `/delete-address?idUser=${idUser}&idAddress=${idAddress}`)
  }

  getAllProvince(): Observable<Province[]> {
    return this.httpClient.get<Province[]>(PROVINCES_URL)
  }
}
