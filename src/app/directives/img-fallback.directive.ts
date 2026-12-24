import {Directive, ElementRef, HostListener} from '@angular/core';
import {NO_IMAGE_URL} from "../pipes/image-url.pipe";

/** Ảnh sản phẩm bị thiếu file trên server thì hiện ảnh mặc định thay cho ảnh lỗi. */
@Directive({selector: 'img[appImgFallback]'})
export class ImgFallbackDirective {
  constructor(private el: ElementRef<HTMLImageElement>) {
  }

  @HostListener('error')
  onError() {
    const img = this.el.nativeElement;
    if (img.src !== NO_IMAGE_URL) img.src = NO_IMAGE_URL; // tránh lặp vô hạn nếu ảnh mặc định cũng lỗi
  }
}
