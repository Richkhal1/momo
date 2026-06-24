import { Injectable, LoggerService, Scope } from '@nestjs/common'
import { createLogger, format, transports, Logger } from 'winston'
import 'winston-daily-rotate-file'

const { combine, timestamp, errors, json, metadata } = format

@Injectable({ scope: Scope.TRANSIENT })
export class ProductionLogger implements LoggerService {
  private logger: Logger
  private context?: string

  constructor() {
    const isProduction = process.env.NODE_ENV === 'production'

    this.logger = createLogger({
      defaultMeta: { service: 'momo-global-api', environment: process.env.NODE_ENV || 'development' },
      format: combine(
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS Z' }),
        errors({ stack: true }),
        metadata({ fillExcept: ['message', 'level', 'timestamp', 'service', 'environment', 'context'] }),
      ),
      transports: [],
      exitOnError: false,
    })

    if (isProduction) {
      this.logger.add(
        new transports.DailyRotateFile({
          filename: 'logs/error-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          level: 'error',
          format: json(),
          maxFiles: '30d',
          zippedArchive: true,
        }),
      )
      this.logger.add(
        new transports.DailyRotateFile({
          filename: 'logs/combined-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          format: json(),
          maxFiles: '90d',
          zippedArchive: true,
        }),
      )
    } else {
      this.logger.add(
        new transports.Console({
          format: combine(
            format.colorize(),
            format.printf((info: Record<string, any>) => {
              const level = info.level
              const message = info.message
              const timestamp = info.timestamp
              const context = info.context
              const meta = { ...info }
              delete meta.level; delete meta.message; delete meta.timestamp; delete meta.context; delete meta.service; delete meta.environment
              const ctx = context ? ` [${context}]` : ''
              const extra = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : ''
              return `${timestamp} ${level}:${ctx} ${message}${extra}`
            }),
          ),
        }),
      )
    }
  }

  setContext(context: string) {
    this.context = context
  }

  log(message: any, ...optionalParams: any[]) {
    this.logger.info(message, { context: this.context, ...this.extractParams(optionalParams) })
  }

  error(message: any, ...optionalParams: any[]) {
    this.logger.error(message, { context: this.context, ...this.extractParams(optionalParams) })
  }

  warn(message: any, ...optionalParams: any[]) {
    this.logger.warn(message, { context: this.context, ...this.extractParams(optionalParams) })
  }

  debug(message: any, ...optionalParams: any[]) {
    this.logger.debug(message, { context: this.context, ...this.extractParams(optionalParams) })
  }

  verbose(message: any, ...optionalParams: any[]) {
    this.logger.verbose(message, { context: this.context, ...this.extractParams(optionalParams) })
  }

  private extractParams(params: any[]): Record<string, any> {
    if (params.length === 0) return {}
    if (params.length === 1 && typeof params[0] === 'object') return params[0]
    return { extra: params }
  }
}
