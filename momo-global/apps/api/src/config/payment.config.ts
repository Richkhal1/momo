import { registerAs } from '@nestjs/config'

export default registerAs('payment', () => ({
  defaultProvider: process.env.PAYMENT_DEFAULT_PROVIDER || 'MTN_MOMO',

  mtnMomo: {
    apiKey: process.env.MTN_MOMO_API_KEY || '',
    apiSecret: process.env.MTN_MOMO_API_SECRET || '',
    subscriptionKey: process.env.MTN_MOMO_SUBSCRIPTION_KEY || '',
    environment: process.env.MTN_MOMO_ENVIRONMENT || 'sandbox',
    baseUrl: process.env.MTN_MOMO_BASE_URL || 'https://sandbox.mtnmomo.com',
    callbackHost: process.env.MTN_MOMO_CALLBACK_HOST || '',
    primaryKey: process.env.MTN_MOMO_PRIMARY_KEY || '',
  },

  telecelCash: {
    apiKey: process.env.TELECEL_CASH_API_KEY || '',
    apiSecret: process.env.TELECEL_CASH_API_SECRET || '',
    merchantId: process.env.TELECEL_CASH_MERCHANT_ID || '',
    environment: process.env.TELECEL_CASH_ENVIRONMENT || 'sandbox',
    baseUrl: process.env.TELECEL_CASH_BASE_URL || 'https://sandbox.telecelcash.com',
    callbackUrl: process.env.TELECEL_CASH_CALLBACK_URL || '',
  },

  airtelTigo: {
    apiKey: process.env.AIRTELTIGO_API_KEY || '',
    apiSecret: process.env.AIRTELTIGO_API_SECRET || '',
    clientId: process.env.AIRTELTIGO_CLIENT_ID || '',
    environment: process.env.AIRTELTIGO_ENVIRONMENT || 'sandbox',
    baseUrl: process.env.AIRTELTIGO_BASE_URL || 'https://openapi.airtel.africa',
  },
}))
