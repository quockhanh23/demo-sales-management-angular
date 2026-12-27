import {Component, OnDestroy, OnInit} from '@angular/core';
import {getErrorMessage, getLastPageIfOutOfRange, getPreviousQueryParams, getPreviousUrl, getUploadedImagePath, trackById} from "../../shared/utils";
import {ActivatedRoute, Router} from "@angular/router";
import {ProductService} from "../../services/product.service";
import {ProductDTO} from "../../models/product-dto";
import {CommentService} from "../../services/comment.service";
import {Comment} from "../../models/comment";
import {StarService} from "../../services/star.service";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {UploadFileService} from "../../services/upload-file.service";
import {FileDetails} from "../../models/file-details";
import {OrderService} from "../../services/order.service";
import {CommentDTO} from "../../models/comment-dto";
import {
  IMAGE_TOO_LARGE_MESSAGE, MAX_IMAGE_SIZE, PRICE_VALIDATORS, quantityValidators, whitespaceValidator
} from "../../shared/validators";
import {ToastService} from "../../services/toast.service";
import {CategoryService} from "../../services/category.service";
import {Category} from "../../models/category";
import {Product} from "../../models/product";
import {AuthService} from "../../services/auth.service";
import {PageTitleStrategy} from "../../page-title.strategy";
import {Subject, takeUntil} from "rxjs";

const QUANTITY_VALIDATORS = quantityValidators(0);
const RELATED_PRODUCTS = 4;

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.css']
})
export class ProductDetailComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;

  product?: ProductDTO
  /** Sản phẩm khác cùng danh mục, còn hàng */
  relatedProducts: ProductDTO[] = []
  /** Chuyển sang sản phẩm khác trên cùng trang: bỏ kết quả về chậm của sản phẩm trước */
  private readonly productChange = new Subject<void>()
  categories?: Category[]
  categoryLoadError?: string
  comments?: Comment[]
  /** Trang bình luận đang hiển thị */
  commentPage = 0
  /** Trang vừa yêu cầu; tải lỗi thì nút Thử lại tải trang này */
  requestedCommentPage = 0
  commentTotalPages = 0
  commentTotal = 0
  /** Số thứ tự lần tải bình luận gần nhất, để bỏ qua kết quả về chậm của lần tải trước */
  private lastCommentRequest = 0
  commentsLoadError?: string
  starsLoadError?: string
  // starCounts[n] = số đánh giá n sao (n = 1..5)
  starCounts = [0, 0, 0, 0, 0, 0]
  selected: any = -1
  rating: any
  check = false
  isLoading: boolean = true;
  messageLoadError?: string
  /** Server trả lời là không có sản phẩm này; còn lại (mất mạng, lỗi server) thì cho thử lại */
  productNotFound = false
  private destroyed = false
  file?: File
  fileDetail?: FileDetails
  uploading = false
  isUpdating = false
  /** Đang ẩn / mở bán / xóa sản phẩm */
  isChangingProduct = false
  isAddingToCart = false
  isCommenting = false
  isRating = false
  isDeletingComment = false
  idProduct?: string | null
  idUser?: string | null
  role?: string | null
  isAdmin?: boolean
  checkUpdateProduct = false
  countProductOfUser = 0
  // Nút "Quay lại": mở từ chi tiết đơn thì về đúng đơn đó, còn lại về trang trước
  backLink: any[] = [getPreviousUrl()]
  backQueryParams: Record<string, string> = getPreviousQueryParams()

  productForm: FormGroup = this.formBuilder.group({
    productName: new FormControl(''),
    idCategory: new FormControl(''),
    price: new FormControl(''),
    quantity: new FormControl('', QUANTITY_VALIDATORS),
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
              private categoryService: CategoryService,
              private toast: ToastService,
              private pageTitle: PageTitleStrategy,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
    this.role = this.auth.role
    const fromOrder = this.activatedRoute.snapshot.queryParamMap.get('fromOrder');
    if (fromOrder) {
      this.backLink = ['/orderPaymentDetail', fromOrder];
      this.backQueryParams = {};
    }
  }

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe(param => {
      this.productChange.next();
      this.idProduct = param.get('id');
      this.isLoading = true;
      this.messageLoadError = undefined;
      this.relatedProducts = [];
      if (this.checkUpdateProduct) this.closeUpdateForm();
      this.commentForm.reset({content: ''});
      window.scrollTo({top: 0});
      this.detailProduct();
      this.loadStars()
      // Bỏ bình luận của sản phẩm trước (khi chuyển sang sản phẩm khác trên cùng trang)
      this.comments = undefined;
      this.commentsLoadError = undefined;
      this.commentPage = 0;
      this.commentTotalPages = 0;
      this.commentTotal = 0;
      this.starCounts = [0, 0, 0, 0, 0, 0];
      this.getAllCommentByProduct(0)
    })
    this.isAdmin = this.role == "ROLE_ADMIN";
    this.getAllProductsInCartByUser();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.productChange.next();
  }

  loadStars() {
    this.starsLoadError = undefined;
    this.countStarByProduct(this.idProduct)
    this.getAllStarByProductAndUser()
  }

  private showStarsError(error: any) {
    this.starsLoadError = getErrorMessage(error, "Không thể tải đánh giá, vui lòng thử lại");
  }

  addToCart() {
    if (this.isAddingToCart) return;
    this.isAddingToCart = true;
    let productDto = {
      id: this.product?.id,
      productName: this.product?.productName,
      price: this.product?.price,
      quantity: this.product?.quantity,
      description: this.product?.description,
    }
    this.orderService.addToCart(this.idUser, productDto).subscribe(() => {
      this.isAddingToCart = false;
      this.toast.show("Thêm sản phẩm vào giỏ hàng thành công")
      // Thêm vào giỏ không đổi tồn kho (kho chỉ trừ khi đặt hàng) nên không cần tải lại sản phẩm
      this.getAllProductsInCartByUser()
    }, error => {
      this.isAddingToCart = false;
      // Ví dụ: sản phẩm vừa hết hàng, ngừng bán hoặc đã đủ số lượng trong giỏ
      this.toast.error(getErrorMessage(error, "Không thể thêm sản phẩm vào giỏ hàng"))
    })
  }

  getAllProductsInCartByUser() {
    if (this.idUser == null || this.idUser == '') return;
    this.orderService.getAllProductsInCartByUser(this.idUser).subscribe(rs => {
      this.countProductOfUser = rs
    })
  }

  openUpdateForm() {
    this.checkUpdateProduct = true;
    this.getAllCategory();
  }

  getAllCategory() {
    this.categoryService.getAllCategory().subscribe(rs => {
      this.categories = rs;
      this.categoryLoadError = undefined;
    }, error => {
      this.categoryLoadError = getErrorMessage(error, "Không thể tải danh sách thể loại");
    })
  }

  closeUpdateForm() {
    this.checkUpdateProduct = false;
    // Bỏ nội dung đã gõ và ảnh đã chọn, lần sửa sau bắt đầu lại từ dữ liệu đang có
    this.clearSelectedFile();
    this.initProductForm();
  }

  private clearSelectedFile() {
    this.file = undefined;
    this.fileDetail = undefined;
    this.uploading = false;
  }

  private initProductForm() {
    this.productForm = new FormGroup({
      productName: new FormControl(this.product?.productName),
      idCategory: new FormControl(this.product?.idCategory ?? ''),
      // Dữ liệu cũ có thể có dấu phẩy ("12,000"), ô kiểu number không hiển thị được
      price: new FormControl(this.product?.price?.replace(/,/g, ''), PRICE_VALIDATORS),
      quantity: new FormControl(this.product?.quantity, QUANTITY_VALIDATORS),
      image: new FormControl(this.product?.imageUrl),
      description: new FormControl(this.product?.description),
    });
  }

  updateProduct() {
    if (this.isUpdating || this.productForm.invalid) return;
    this.isUpdating = true;
    let product: Product = {
      productName: this.productForm.value.productName,
      // Bỏ dấu phẩy ngăn cách hàng nghìn (giống form tạo sản phẩm), backend chỉ nhận số
      price: String(this.productForm.value.price ?? '').replace(/,/g, ''),
      quantity: this.productForm.value.quantity,
      originalQuantity: this.product?.quantity,
      description: this.productForm.value.description,
      image: getUploadedImagePath(this.fileDetail)
    }
    // Chỉ gửi thể loại khi có đổi: không gửi thì backend giữ thể loại cũ (kể cả thể loại đã bị xóa)
    const idCategory = String(this.productForm.value.idCategory ?? '');
    if (idCategory && idCategory != String(this.product?.idCategory ?? '')) product.idCategory = idCategory;
    const idProduct = this.idProduct;
    this.productService.updateProduct(product, idProduct, this.idUser).subscribe(() => {
      this.isUpdating = false
      this.toast.show("Cập nhật sản phẩm thành công")
      if (idProduct != this.idProduct) return; // đã sang sản phẩm khác trong lúc chờ
      this.clearSelectedFile();
      this.detailProduct()
      this.checkUpdateProduct = false;
    }, error => {
      this.isUpdating = false
      this.toast.error(getErrorMessage(error, "Không thể cập nhật sản phẩm"))
    })
  }

  changeProductStatus(status: 'ACTIVE' | 'INACTIVE') {
    if (this.isChangingProduct) return;
    if (status == 'INACTIVE' && !confirm("Ẩn sản phẩm này? Khách sẽ không thấy trong danh sách và không đặt mua được.")) return;
    this.isChangingProduct = true;
    const idProduct = this.idProduct;
    this.productService.updateStatusProduct(idProduct, this.idUser, status).subscribe(() => {
      this.isChangingProduct = false;
      if (this.product && idProduct == this.idProduct) this.product.status = status;
      this.toast.show(status == 'INACTIVE' ? "Đã ẩn sản phẩm" : "Đã mở bán lại sản phẩm")
    }, error => {
      this.isChangingProduct = false;
      this.toast.error(getErrorMessage(error, "Không thể cập nhật trạng thái sản phẩm"))
    })
  }

  deleteProduct() {
    if (this.isChangingProduct || !confirm("Xóa sản phẩm này? Sản phẩm đã xóa không khôi phục được.")) return;
    this.isChangingProduct = true;
    const idProduct = this.idProduct;
    this.productService.deleteProduct(idProduct, this.idUser).subscribe(() => {
      this.toast.show("Đã xóa sản phẩm")
      if (this.destroyed) return; // đã sang trang khác trong lúc chờ
      if (idProduct != this.idProduct) {
        // Đã sang sản phẩm khác: ở lại, chỉ tải lại danh sách cùng loại (có thể còn sản phẩm vừa xóa)
        this.isChangingProduct = false;
        this.loadRelatedProducts();
        return;
      }
      this.router.navigate(this.backLink, {queryParams: this.backQueryParams}).then();
    }, error => {
      this.isChangingProduct = false;
      this.toast.error(getErrorMessage(error, "Không thể xóa sản phẩm"))
    })
  }

  getStarValue(value: any) {
    this.selected = value;
  }

  private loadRelatedProducts() {
    const idCategory = this.product?.idCategory;
    if (idCategory == null) {
      this.relatedProducts = [];
      return;
    }
    // Lấy dư 1 vì kết quả có thể gồm chính sản phẩm đang xem. Lỗi thì chỉ ẩn mục này
    this.productService.getAllProduct({stock: '1', idCategory: String(idCategory)}, 0, RELATED_PRODUCTS + 1)
      .pipe(takeUntil(this.productChange))
      .subscribe({
        next: rs => this.relatedProducts = (rs.content as ProductDTO[])
          .filter(p => String(p.id) != String(this.idProduct)).slice(0, RELATED_PRODUCTS),
        error: () => this.relatedProducts = [],
      });
  }

  detailProduct() {
    this.productService.detailProduct(this.idProduct).pipe(takeUntil(this.productChange)).subscribe(rs => {
      this.product = rs;
      if (!this.destroyed) this.pageTitle.setPageTitle(rs.productName);
      this.loadRelatedProducts();
      this.messageLoadError = undefined;
      this.initProductForm();
      this.isLoading = false;
    }, error => {
      // Sản phẩm không tồn tại / đã xoá, hoặc không kết nối được server
      this.product = undefined;
      this.productNotFound = error?.status == 400;
      this.messageLoadError = getErrorMessage(error, "Không thể tải sản phẩm, vui lòng thử lại");
      this.isLoading = false;
    })
  }

  // Chọn ảnh là tải lên luôn; chưa chọn ảnh thì backend giữ ảnh cũ
  selectFile(event: any) {
    const file: File | null = event.target.files.item(0);
    this.clearSelectedFile();
    if (file == null) return;
    if (file.size > MAX_IMAGE_SIZE) {
      event.target.value = '';
      this.toast.error(IMAGE_TOO_LARGE_MESSAGE);
      return;
    }
    this.file = file;
    this.uploading = true;
    this.uploadFileService.upload(file).subscribe(rs => {
      if (file !== this.file) return; // đã huỷ hoặc chọn ảnh khác trong lúc chờ
      this.fileDetail = rs
      this.uploading = false
    }, error => {
      if (file !== this.file) return;
      this.uploading = false
      event.target.value = ''
      this.toast.error(getErrorMessage(error, "Không thể tải ảnh lên"))
    })
  }

  createComment() {
    if (this.isCommenting) return;
    this.isCommenting = true;
    let commentDTO = {
      content: this.commentForm.value.content,
      idUser: this.idUser,
      idProduct: this.idProduct
    } as CommentDTO
    this.commentService.createComment(commentDTO).subscribe(() => {
      this.isCommenting = false;
      if (commentDTO.idProduct != this.idProduct) return; // đã sang sản phẩm khác, giữ nội dung đang gõ
      this.commentForm.reset({content: ''});
      this.getAllCommentByProduct(0) // bình luận mới nằm ở trang đầu
    }, error => {
      this.isCommenting = false;
      this.toast.error(getErrorMessage(error, "Không thể gửi bình luận"))
    })
  }

  deleteComment(idComment: any) {
    if (this.isDeletingComment) return;
    // Admin xóa bình luận của người khác thì hỏi lại
    const owner = this.comments?.find(c => c.id === idComment)?.user;
    if (this.isAdmin && owner?.id != this.idUser
      && !confirm(`Xóa bình luận của ${owner?.username ?? 'người dùng này'}?`)) return;
    this.isDeletingComment = true;
    this.commentService.deleteComment(idComment, this.idUser).subscribe(() => {
      this.isDeletingComment = false;
      // Bỏ ngay khỏi màn hình để không bấm xóa lại được trong lúc tải lại
      this.comments = this.comments?.filter(c => c.id !== idComment);
      this.getAllCommentByProduct()
    }, error => {
      this.isDeletingComment = false;
      this.toast.error(getErrorMessage(error, "Không thể xóa bình luận"))
      // Bình luận có thể đã bị xóa ở nơi khác
      if (error?.status) this.getAllCommentByProduct();
    })
  }

  /** Đã chọn sao và khác với số sao đã lưu thì mới cho gửi */
  get canSubmitRating(): boolean {
    return this.idUser != null && !this.starsLoadError && this.selected != -1 && !(this.check && this.selected === Number(this.rating));
  }

  createStar() {
    if (this.isRating) return;
    this.isRating = true;
    // Giữ số sao đã gửi: người dùng có thể bấm sao khác trong lúc chờ
    const sent = Number(this.selected);
    const idProduct = this.idProduct;
    this.starService.createProductRating(this.idProduct, this.idUser, sent).subscribe(() => {
      this.isRating = false;
      if (idProduct != this.idProduct) return; // đã sang sản phẩm khác trong lúc chờ
      // Cập nhật ngay trên màn hình, không cần gọi lại 2 API đánh giá
      // Đánh giá lại: bỏ lượt đếm của số sao cũ
      if (this.check) this.starCounts[Number(this.rating)]--;
      this.rating = String(sent);
      this.check = true;
      this.starCounts[sent]++;
    }, error => {
      this.isRating = false;
      // Ví dụ: chưa nhận hàng thì chưa được đánh giá -> trở về số sao đã lưu (chưa có thì bỏ chọn)
      if (idProduct == this.idProduct) this.selected = this.check ? Number(this.rating) : -1;
      this.toast.error(getErrorMessage(error, "Không thể gửi đánh giá"))
    })
  }

  getAllStarByProductAndUser() {
    // Xóa đánh giá của sản phẩm trước (khi chuyển sang sản phẩm khác trên cùng trang)
    this.rating = undefined;
    this.check = false;
    this.selected = -1;
    // Chưa đăng nhập thì không có đánh giá riêng, không gọi API (tránh lỗi 400 với idUser=null)
    if (this.idUser == null || this.idUser == '') return;
    this.starService.getAllStarByProductAndUser(this.idProduct, this.idUser).pipe(takeUntil(this.productChange)).subscribe(rs => {
      this.rating = rs?.numberOfRate
      this.check = ['1', '2', '3', '4', '5'].includes(this.rating)
      if (this.check) this.selected = Number(this.rating);
    }, error => this.showStarsError(error))
  }

  getAllCommentByProduct(page = this.commentPage) {
    const request = ++this.lastCommentRequest;
    this.requestedCommentPage = page;
    this.commentService.getAllCommentByProduct(this.idProduct, page).subscribe(rs => {
      if (request !== this.lastCommentRequest) return;
      // Ví dụ: vừa xóa bình luận cuối cùng của trang cuối
      const lastPage = getLastPageIfOutOfRange(page, rs.page.totalPages);
      if (lastPage !== undefined) {
        this.getAllCommentByProduct(lastPage);
        return;
      }
      this.commentsLoadError = undefined;
      this.comments = rs.content;
      this.commentPage = page;
      this.commentTotalPages = rs.page.totalPages;
      this.commentTotal = rs.page.totalElements;
    }, error => {
      if (request !== this.lastCommentRequest) return;
      this.commentsLoadError = getErrorMessage(error, "Không thể tải bình luận, vui lòng thử lại");
    })
  }

  countStarByProduct(id: any) {
    this.starService.countStarByProduct(id).pipe(takeUntil(this.productChange)).subscribe(rs => {
      this.starCounts = [0, 0, 0, 0, 0, 0];
      rs.forEach(s => {
        const n = Number(s.star);
        if (n >= 1 && n <= 5) this.starCounts[n] = s.count;
      });
    }, error => this.showStarsError(error))
  }

}
