import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {ProductService} from "../../services/product.service";
import {ProductDTO} from "../../models/product-dto";
import {CommentService} from "../../services/comment.service";
import {Comment} from "../../models/comment";
import {StarService} from "../../services/star.service";
import {ProductRating} from "../../models/ProductRating";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {UploadFileService} from "../../services/upload-file.service";
import {FileDetails} from "../../models/file-details";
import {environment} from "../../../environments/environment";
import {OrderService} from "../../services/order.service";
import {CommentDTO} from "../../models/comment-dto";
import {whitespaceValidator} from "../../category/category-create/category-create.component";
import {ToastService} from "../../services/toast.service";

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.css']
})
export class ProductDetailComponent implements OnInit {

  product?: ProductDTO
  comments?: Comment[]
  stars?: ProductRating[]
  star?: ProductRating

  stars1: number = 0
  stars2: number = 0
  stars3: number = 0
  stars4: number = 0
  stars5: number = 0
  selected: any = -1
  rating: any
  check = false
  created = false
  isLoading: boolean = true;
  fileDetail?: FileDetails
  checkUploadImage = false
  checkFile = false
  file!: File;
  idProduct?: string | null
  idUser?: string | null
  role?: string | null
  isAdmin?: boolean
  checkUpdateProduct = false
  countProductOfUser = 0

  productForm: FormGroup = this.formBuilder.group({
    productName: new FormControl(''),
    price: new FormControl(''),
    quantity: new FormControl(''),
    image: new FormControl(''),
    description: new FormControl(''),
  });

  commentForm: FormGroup = this.formBuilder.group({
    content: new FormControl('', [Validators.required, whitespaceValidator()]),
  });

  constructor(private router: Router,
              private activatedRoute: ActivatedRoute,
              private commentService: CommentService,
              private starService: StarService,
              private formBuilder: FormBuilder,
              private uploadFileService: UploadFileService,
              private orderService: OrderService,
              private productService: ProductService,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
    this.role = localStorage.getItem("role")
  }

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe(param => {
      this.idProduct = param.get('id');
      this.detailProduct();
      this.getAllStarByProduct(this.idProduct)
      this.getAllStarByProductAndUser()
      this.getAllCommentByProduct()
    })
    this.checkRoleAdmin();
    this.getAllProductsInCartByUser();
    this.selected = -1;
  }

  addToCart() {
    let productDto = {
      id: this.product?.id,
      productName: this.product?.productName,
      price: this.product?.price,
      quantity: this.product?.quantity,
      description: this.product?.description,
    }
    this.orderService.addToCart(this.idUser, productDto).subscribe(() => {
      this.toast.show("Thêm sản phẩm vào giỏ hàng thành công")
      this.getAllProductsInCartByUser()
      this.detailProduct();
    }, error => {
      // Ví dụ: sản phẩm vừa hết hàng, ngừng bán hoặc đã đủ số lượng trong giỏ
      this.toast.show(error?.error?.message ?? "Không thể thêm sản phẩm vào giỏ hàng")
    })
  }

  getAllProductsInCartByUser() {
    if (this.idUser == null || this.idUser == '') return;
    this.orderService.getAllProductsInCartByUser(this.idUser).subscribe(rs => {
      this.countProductOfUser = rs
    })
  }

  checkRoleAdmin() {
    this.isAdmin = !(this.role == null || this.role == "" || this.role != "ROLE_ADMIN");
  }

  openUpdateForm() {
    this.checkUpdateProduct = true;
  }

  closeUpdateForm() {
    this.checkUpdateProduct = false;
  }

  updateProduct() {
    let product = {
      productName: this.productForm.value.productName,
      price: this.productForm.value.price,
      quantity: this.productForm.value.quantity,
      description: this.productForm.value.description,
      image: this.fileDetail?.filename
    }
    this.productService.updateProduct(product, this.idProduct, this.idUser, "ACTIVE").subscribe(() => {
      this.detailProduct()
      this.checkUpdateProduct = false;
      this.toast.show("Cập nhật sản phẩm thành công")
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể cập nhật sản phẩm")
    })
  }

  getStarValue(value: any) {
    this.selected = value;
    console.log("selected: " + value)
  }

  detailProduct() {
    this.productService.detailProduct(this.idProduct).subscribe(rs => {
      this.product = rs;
      if (this.product?.imageUrl != null) {
        this.checkUploadImage = true
      }
      this.productForm = new FormGroup({
        productName: new FormControl(this.product.productName),
        price: new FormControl(this.product.price),
        quantity: new FormControl(this.product.quantity),
        image: new FormControl(this.product.imageUrl),
        description: new FormControl(this.product.description),
      });
      this.isLoading = false;
    }, () => {
      this.isLoading = false;
    })
  }

  selectFile(event: any) {
    this.file = event.target.files.item(0);
    if (this.file != null) {
      this.checkFile = false;
    }
  }

  uploadFile() {
    if (this.file == null) {
      this.checkFile = true;
      return
    }
    this.uploadFileService.upload(this.file).subscribe(rs => {
      this.fileDetail = rs
      this.checkUploadImage = true
    }, error => {
      console.log("Lỗi uploadFile: " + JSON.stringify(error))
    })
  }

  createComment() {
    let commentDTO = {
      content: this.commentForm.value.content,
      idUser: this.idUser,
      idProduct: this.idProduct
    } as CommentDTO
    this.commentService.createComment(commentDTO).subscribe(() => {
      this.commentForm.reset({content: ''});
      this.getAllCommentByProduct()
      if (this.selected != -1) this.createStar()
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể gửi bình luận")
      console.log("Lỗi createComment: " + JSON.stringify(error))
    })
  }

  deleteComment(idComment: any) {
    this.commentService.deleteComment(idComment, this.idUser).subscribe(() => {
      this.getAllCommentByProduct()
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể xóa bình luận")
    })
  }

  createStar() {
    this.starService.createProductRating(this.idProduct, this.idUser, this.selected).subscribe(() => {
      this.created = true;
      this.getAllStarByProduct(this.idProduct)
      this.getAllStarByProductAndUser()
    }, error => {
      // Ví dụ: chưa nhận hàng thì chưa được đánh giá -> bỏ chọn sao vì chưa được lưu
      this.selected = -1;
      this.toast.show(error?.error?.message ?? "Không thể gửi đánh giá")
    })
  }

  getAllStarByProductAndUser() {
    // Xóa đánh giá của sản phẩm trước (khi chuyển sang sản phẩm khác trên cùng trang)
    this.star = undefined;
    this.rating = undefined;
    this.check = false;
    this.selected = -1;
    // Chưa đăng nhập thì không có đánh giá riêng, không gọi API (tránh lỗi 400 với idUser=null)
    if (this.idUser == null || this.idUser == '') return;
    this.starService.getAllStarByProductAndUser(this.idProduct, this.idUser).subscribe(rs => {
      this.star = rs
      this.rating = this.star?.numberOfRate
      if (this.rating === '1' || this.rating === '2'
        || this.rating === '3' || this.rating === '4' || this.rating === '5') this.check = true
    })
  }

  getAllCommentByProduct() {
    this.commentService.getAllCommentByProduct(this.idProduct).subscribe(rs => {
      this.comments = rs;
    })
  }

  getAllStarByProduct(id: any) {
    this.starService.getAllStarByProduct(id).subscribe(rs => {
      this.stars = rs;
      this.stars1 = 0;
      this.stars2 = 0;
      this.stars3 = 0;
      this.stars4 = 0;
      this.stars5 = 0;
      for (let i = 0; i < this.stars.length; i++) {
        if (this.stars[i].numberOfRate === '1') {
          this.stars1 = this.stars1 + 1;
        }
        if (this.stars[i].numberOfRate === '2') {
          this.stars2 = this.stars2 + 1;
        }
        if (this.stars[i].numberOfRate === '3') {
          this.stars3 = this.stars3 + 1;
        }
        if (this.stars[i].numberOfRate === '4') {
          this.stars4 = this.stars4 + 1;
        }
        if (this.stars[i].numberOfRate === '5') {
          this.stars5 = this.stars5 + 1;
        }
      }
    })
  }

  getPreviousUrl() {
    if (environment.previousUrl == '') {
      return "/"
    } else {
      return environment.previousUrl
    }
  }
}
