import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {Comment} from "../models/comment";
import {CommentDTO} from "../models/comment-dto";
import {environment} from "../../environments/environment";
import {Page} from "../models/page";
import {PAGE_SIZE} from "../shared/utils";

const API_URL = environment.apiUrlHttp + "/api/comments"

@Injectable({
  providedIn: 'root'
})
export class CommentService {

  constructor(private http: HttpClient) {
  }

  getAllCommentByProduct(idProduct: any, page: number): Observable<Page<Comment>> {
    return this.http.get<Page<Comment>>(API_URL +
      `/get-comment-by-product?idProduct=${idProduct}&page=${page}&size=${PAGE_SIZE}`)
  }

  createComment(commentDTO: CommentDTO): Observable<CommentDTO> {
    return this.http.post<CommentDTO>(API_URL + '/create', commentDTO)
  }

  deleteComment(idComment: any, idUser: any): Observable<any> {
    return this.http.delete<any>(API_URL + `/delete?idComment=${idComment}&idUser=${idUser}`)
  }
}
