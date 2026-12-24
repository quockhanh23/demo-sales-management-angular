import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';
import {AppModule} from '../app.module';

/** Khai báo dùng chung cho test component: toàn bộ app, nhưng HTTP và router là bản giả. */
export const TEST_IMPORTS = [AppModule, HttpClientTestingModule, RouterTestingModule];
