import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common'
import { Observable, tap } from 'rxjs'
import { v4 as uuidv4 } from 'uuid'
import { Request, Response } from 'express'

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Audit')

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>()
    const correlationId = request.headers['x-correlation-id'] || uuidv4()
    ;(request as any)['correlationId'] = correlationId

    const startTime = Date.now()
    const { method, url, ip } = request

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse<Response>()
          const duration = Date.now() - startTime
          this.logger.log(`[${correlationId}] ${method} ${url} ${response.statusCode} ${duration}ms`)
        },
        error: (error: Error) => {
          const duration = Date.now() - startTime
          this.logger.error(`[${correlationId}] ${method} ${url} ${error.message} ${duration}ms`)
        },
      }),
    )
  }
}
