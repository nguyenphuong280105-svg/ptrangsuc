import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  data: T;
  meta: any;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map((res) => {
        // If the handler already formatted with data
        if (res && typeof res === 'object' && 'data' in res) {
          return {
            success: true,
            data: res.data,
            meta: (res as any).meta || null,
          };
        }
        return {
          success: true,
          data: res,
          meta: null,
        };
      }),
    );
  }
}
