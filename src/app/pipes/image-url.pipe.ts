import {Pipe, PipeTransform} from '@angular/core';
import {environment} from "../../environments/environment";

export const NO_IMAGE_URL = environment.apiUrlHttp + '/images/no_image.png';

/**
 * Đổi đường dẫn ảnh backend trả về (ví dụ "/images/a.png") thành URL đầy đủ để dùng trong <img>.
 * Không có ảnh thì dùng ảnh mặc định.
 */
@Pipe({name: 'imageUrl'})
export class ImageUrlPipe implements PipeTransform {
  transform(path: string | null | undefined): string {
    return path ? environment.apiUrlHttp + path : NO_IMAGE_URL;
  }
}
