import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { v4 as uuidv4 } from 'uuid'
import { PaymentError } from '../interfaces'

export abstract class BasePaymentProvider {
  protected readonly logger: Logger
  protected readonly http: HttpClient

  constructor(
    protected readonly configService: ConfigService,
    providerName: string,
    httpClient?: HttpClient,
  ) {
    this.logger = new Logger(providerName)
    this.http = httpClient || new DefaultHttpClient()
  }

  protected abstract getBaseUrl(): string

  protected abstract getAuthHeaders(): Promise<Record<string, string>>

  protected abstract getCommonHeaders(): Record<string, string>

  protected generateIdempotencyKey(): string {
    return uuidv4()
  }

  protected async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
  ): Promise<T> {
    const url = `${this.getBaseUrl()}${path}`
    const authHeaders = await this.getAuthHeaders()
    const headers = {
      ...this.getCommonHeaders(),
      ...authHeaders,
      ...extraHeaders,
    }

    this.logger.debug(`${method} ${url}`)

    try {
      const response = await this.http.request<T>(method, url, body, headers)
      return response
    } catch (error: any) {
      this.logger.error(`Provider request failed: ${method} ${url} — ${error.message}`)

      if (error instanceof PaymentError) throw error

      const isRetryable =
        error.response?.status >= 500 ||
        error.code === 'ECONNRESET' ||
        error.code === 'ETIMEDOUT'

      throw new PaymentError(
        error.message || 'Provider communication failed',
        'UNKNOWN',
        error.response?.status?.toString(),
        isRetryable,
      )
    }
  }

  protected parseAmount(amount: number): string {
    return amount.toFixed(2)
  }

  protected safelyParseJson(data: string): Record<string, unknown> | null {
    try {
      return JSON.parse(data) as Record<string, unknown>
    } catch {
      return null
    }
  }
}

export interface HttpClient {
  request<T>(method: string, url: string, body?: unknown, headers?: Record<string, string>): Promise<T>
}

export class DefaultHttpClient implements HttpClient {
  async request<T>(method: string, url: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
    const fetchOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...headers,
      } as Record<string, string>,
    }

    if (body && method !== 'GET') {
      fetchOptions.body = JSON.stringify(body)
    }

    const response = await fetch(url, fetchOptions)
    const text = await response.text()

    if (!response.ok) {
      const parsed = this.tryParseJson(text)
      const message = parsed && typeof parsed === 'object'
        ? JSON.stringify(parsed)
        : text
      throw new PaymentError(
        message,
        response.status.toString(),
        parsed && typeof parsed === 'object' && 'code' in parsed ? String(parsed.code) : undefined,
        response.status >= 500,
      )
    }

    if (!text) return undefined as T

    const parsed = this.tryParseJson(text)
    return parsed as T
  }

  private tryParseJson(text: string): unknown {
    try {
      return JSON.parse(text)
    } catch {
      return text
    }
  }
}
