import {Pipe, PipeTransform} from '@angular/core';

/**
 * Hiển thị giá dạng 1,500,000. Chấp nhận cả số, chuỗi số và chuỗi đã có dấu phẩy
 * (dữ liệu cũ), không làm thay đổi giá trị gốc gửi lên server.
 */
@Pipe({name: 'priceFormat'})
export class PriceFormatPipe implements PipeTransform {
  transform(value: unknown): string {
    if (value === null || value === undefined || value === '') return '';
    const num = Number(String(value).replace(/,/g, ''));
    return isNaN(num) ? String(value) : num.toLocaleString('en-US');
  }
}
