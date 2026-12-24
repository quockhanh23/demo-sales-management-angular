import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {catchError, Observable, throwError} from "rxjs";
import {Address} from "../models/address";
import {LocationDTO} from "../models/location-dto";
import {environment} from "../../environments/environment";
import {Province} from "../models/province";
import {District} from "../models/district";
import {Ward} from "../models/Ward";

const API_URL = environment.apiUrlHttp + "/api/address"
const EXTERNAL_API_URL = "https://provinces.open-api.vn/api/v1";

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

  selectAddress(idUser: any, idAddress: any): Observable<Address> {
    return this.httpClient.put<Address>(API_URL + `/select-address?idUser=${idUser}&idAddress=${idAddress}`, {})
  }

  deleteAddress(idUser: any, idAddress: any): Observable<Address> {
    return this.httpClient.delete<Address>(API_URL + `/delete-address?idUser=${idUser}&idAddress=${idAddress}`)
  }

  getAllProvince() {
    return this.httpClient.get<Province[]>(
      'https://provinces.open-api.vn/api/v1/?depth=1'
    );
  }

  getAllDistrictByIdProvince(provinceId: string) {
    return this.httpClient.get<Province>(
      `https://provinces.open-api.vn/api/v1/p/${provinceId}?depth=2`
    );
  }

  getAllWardsByIdDistrict(districtId: string) {
    return this.httpClient.get<District>(
      `https://provinces.open-api.vn/api/v1/d/${districtId}?depth=2`
    );
  }

  private handleError(error: any): Observable<never> {
    if (error.status === 500) {
      console.error('Server error (500):', error);
      return throwError(() => new Error('Internal Server Error. Please try again later.'));
    } else if (error.status === 404) {
      console.error('Not Found (404):', error);
      return throwError(() => new Error('Resource not found.'));
    } else {
      console.error('An unexpected error occurred:', error);
      return throwError(() => new Error('Something went wrong; please try again later.'));
    }
  }
}
