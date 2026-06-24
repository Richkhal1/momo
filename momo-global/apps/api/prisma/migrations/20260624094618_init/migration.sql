-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "audit";

-- CreateEnum
CREATE TYPE "public"."KycTier" AS ENUM ('UNVERIFIED', 'BASIC', 'VERIFIED', 'PREMIUM');

-- CreateEnum
CREATE TYPE "public"."OtpPurpose" AS ENUM ('PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL');

-- CreateEnum
CREATE TYPE "public"."TransactionStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'REVERSED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "public"."EntryType" AS ENUM ('DEBIT', 'CREDIT');

-- CreateEnum
CREATE TYPE "public"."TransactionType" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'CARD_TOPUP', 'CARD_PURCHASE', 'CARD_REFUND', 'SUBSCRIPTION_PAYMENT', 'REFERRAL_REWARD', 'REFUND', 'REVERSAL', 'FEE', 'COMMISSION_PAYOUT');

-- CreateEnum
CREATE TYPE "public"."SubscriptionInterval" AS ENUM ('WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "public"."CardStatus" AS ENUM ('ACTIVE', 'FROZEN', 'CLOSED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "public"."CardType" AS ENUM ('SINGLE_USE', 'REUSABLE', 'SUBSCRIPTION');

-- CreateEnum
CREATE TYPE "public"."CardTransactionType" AS ENUM ('PURCHASE', 'REFUND', 'FEE', 'TOPUP', 'WITHDRAWAL', 'REVERSAL');

-- CreateEnum
CREATE TYPE "public"."CardProviderName" AS ENUM ('STRIPE_ISSUING', 'MARQETA');

-- CreateEnum
CREATE TYPE "public"."NotificationChannel" AS ENUM ('PUSH', 'SMS', 'EMAIL', 'WHATSAPP', 'IN_APP');

-- CreateEnum
CREATE TYPE "public"."NotificationStatus" AS ENUM ('PENDING', 'SCHEDULED', 'SENT', 'FAILED', 'READ');

-- CreateEnum
CREATE TYPE "public"."TicketPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "public"."TicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "public"."ReferralRewardType" AS ENUM ('BONUS', 'DISCOUNT', 'CASHBACK', 'COMMISSION');

-- CreateEnum
CREATE TYPE "public"."BankAccountStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'REMOVED');

-- CreateEnum
CREATE TYPE "public"."ReferralStatus" AS ENUM ('PENDING', 'ACTIVE', 'CONVERTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "public"."PayoutStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "public"."FraudSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "public"."FraudAction" AS ENUM ('ALLOW', 'FLAG', 'BLOCK', 'REQUIRE_OTP', 'REQUIRE_2FA');

-- CreateEnum
CREATE TYPE "public"."QueueStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'DEAD');

-- CreateEnum
CREATE TYPE "public"."WebhookDeliveryStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'RETRYING');

-- CreateEnum
CREATE TYPE "public"."FraudCheckType" AS ENUM ('VELOCITY', 'AMOUNT_THRESHOLD', 'NEW_DEVICE', 'NEW_LOCATION', 'RAPID_SUCCESSIVE', 'WEEKEND_OFF_HOURS', 'KNOWN_BAD_ACTOR', 'MERCHANT_BLACKLIST', 'BEHAVIORAL_ANOMALY');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" UUID NOT NULL,
    "email" TEXT,
    "phone" TEXT NOT NULL,
    "phoneVerifiedAt" TIMESTAMP(3),
    "emailVerifiedAt" TIMESTAMP(3),
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "kycTier" "public"."KycTier" NOT NULL DEFAULT 'UNVERIFIED',
    "isTwoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorSecret" TEXT,
    "referralCode" TEXT NOT NULL,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."wallets" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "holdBalance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "dailyLimit" DECIMAL(15,2) NOT NULL DEFAULT 50000,
    "monthlyLimit" DECIMAL(15,2) NOT NULL DEFAULT 500000,
    "dailyVolume" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "monthlyVolume" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "lastActivityAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ledger_entries" (
    "id" UUID NOT NULL,
    "walletId" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "entryType" "public"."EntryType" NOT NULL,
    "type" "public"."TransactionType" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "balanceBefore" DECIMAL(15,2) NOT NULL,
    "balanceAfter" DECIMAL(15,2) NOT NULL,
    "counterpartyWalletId" UUID,
    "counterpartyEntryId" UUID,
    "reference" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."virtual_cards" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "providerId" UUID NOT NULL,
    "providerCardId" TEXT,
    "lastFour" TEXT NOT NULL,
    "panCiphertext" TEXT NOT NULL,
    "panKmsKeyVersion" TEXT NOT NULL,
    "cvvCiphertext" TEXT NOT NULL,
    "cvvKmsKeyVersion" TEXT NOT NULL,
    "expiryMonth" INTEGER NOT NULL,
    "expiryYear" INTEGER NOT NULL,
    "brand" TEXT NOT NULL,
    "cardType" "public"."CardType" NOT NULL DEFAULT 'REUSABLE',
    "name" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "spendingLimit" DECIMAL(15,2),
    "monthlyLimit" DECIMAL(15,2),
    "status" "public"."CardStatus" NOT NULL DEFAULT 'ACTIVE',
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "frozenAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "lastActivityAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "virtual_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."card_providers" (
    "id" UUID NOT NULL,
    "name" "public"."CardProviderName" NOT NULL,
    "config" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "card_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."card_topups" (
    "id" UUID NOT NULL,
    "cardId" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "exchangeRate" DECIMAL(10,4) NOT NULL,
    "amountUsd" DECIMAL(15,2) NOT NULL,
    "feeAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "reference" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "card_topups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."card_transactions" (
    "id" UUID NOT NULL,
    "cardId" UUID NOT NULL,
    "type" "public"."CardTransactionType" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "merchant" TEXT,
    "merchantCategory" TEXT,
    "merchantId" TEXT,
    "providerRef" TEXT NOT NULL,
    "description" TEXT,
    "runningBalance" DECIMAL(15,2) NOT NULL,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "card_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."card_billing_addresses" (
    "id" UUID NOT NULL,
    "cardId" UUID NOT NULL,
    "addressId" UUID NOT NULL,

    CONSTRAINT "card_billing_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."addresses" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "line1" TEXT NOT NULL,
    "line2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT,
    "postalCode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'GH',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."bank_accounts" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "accountHolderName" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "accountNumberMask" TEXT NOT NULL,
    "routingNumber" TEXT,
    "swiftCode" TEXT,
    "bankCode" TEXT,
    "branchCode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'GH',
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "status" "public"."BankAccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."momo_accounts" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "phone" TEXT NOT NULL,
    "network" TEXT NOT NULL,
    "operator" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "momo_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."transactions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "public"."TransactionType" NOT NULL,
    "status" "public"."TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "feeAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "reference" TEXT NOT NULL,
    "description" TEXT,
    "providerRef" TEXT,
    "reversedById" UUID,
    "callbackUrl" TEXT,
    "callbackStatus" TEXT,
    "metadata" JSONB,
    "queueStatus" "public"."QueueStatus",
    "queueAttempts" INTEGER NOT NULL DEFAULT 0,
    "queueLastError" TEXT,
    "queuedAt" TIMESTAMP(3),
    "processingAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "fraudScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fraudAction" "public"."FraudAction",
    "fraudReviewedAt" TIMESTAMP(3),
    "fraudReviewerId" UUID,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."payment_requests" (
    "id" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "providerRef" TEXT,
    "momoMsisdn" TEXT,
    "network" TEXT,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "status" "public"."TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "callbackUrl" TEXT,
    "callbackData" JSONB,
    "callbackReceivedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."subscriptions" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "interval" "public"."SubscriptionInterval" NOT NULL,
    "trialDays" INTEGER NOT NULL DEFAULT 0,
    "features" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_subscriptions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "subscriptionId" UUID NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3) NOT NULL,
    "trialEndDate" TIMESTAMP(3),
    "isPaused" BOOLEAN NOT NULL DEFAULT false,
    "autoRenew" BOOLEAN NOT NULL DEFAULT true,
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."subscription_payments" (
    "id" UUID NOT NULL,
    "userSubscriptionId" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."subscription_reminders" (
    "id" UUID NOT NULL,
    "userSubscriptionId" UUID NOT NULL,
    "reminderDate" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3),
    "channel" "public"."NotificationChannel" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."otp_requests" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "recipient" TEXT NOT NULL,
    "purpose" "public"."OtpPurpose" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."referrals" (
    "id" UUID NOT NULL,
    "referrerId" UUID NOT NULL,
    "refereeId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "status" "public"."ReferralStatus" NOT NULL DEFAULT 'PENDING',
    "rewardGiven" BOOLEAN NOT NULL DEFAULT false,
    "referralLinkId" UUID,
    "convertedAt" TIMESTAMP(3),
    "attributionExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "referrals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."referral_rewards" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "referralId" UUID NOT NULL,
    "type" "public"."ReferralRewardType" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "description" TEXT,
    "claimedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_rewards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."referral_links" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "uniqueClicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "referral_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."referral_link_clicks" (
    "id" UUID NOT NULL,
    "linkId" UUID NOT NULL,
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_link_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."referral_tiers" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "minReferrals" INTEGER NOT NULL DEFAULT 0,
    "minVolume" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "multiplier" DECIMAL(5,2) NOT NULL DEFAULT 1.00,
    "color" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "referral_tiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."commission_rules" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "transactionType" "public"."TransactionType" NOT NULL,
    "percentage" DECIMAL(5,2) NOT NULL,
    "fixedAmount" DECIMAL(15,2),
    "maxAmount" DECIMAL(15,2),
    "minAmount" DECIMAL(15,2),
    "level" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commission_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."referral_payouts" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "status" "public"."PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "approvedBy" UUID,
    "approvedAt" TIMESTAMP(3),
    "processedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "referral_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."referral_payout_items" (
    "id" UUID NOT NULL,
    "payoutId" UUID NOT NULL,
    "referralId" UUID NOT NULL,
    "rewardId" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_payout_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."roles" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."permissions" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."role_permissions" (
    "roleId" UUID NOT NULL,
    "permissionId" UUID NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "public"."user_roles" (
    "userId" UUID NOT NULL,
    "roleId" UUID NOT NULL,
    "assignedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("userId","roleId")
);

-- CreateTable
CREATE TABLE "public"."admins" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "isSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
    "permissions" JSONB,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."support_tickets" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priority" "public"."TicketPriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "public"."TicketStatus" NOT NULL DEFAULT 'OPEN',
    "assignedTo" UUID,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."support_ticket_messages" (
    "id" UUID NOT NULL,
    "ticketId" UUID NOT NULL,
    "senderId" UUID NOT NULL,
    "message" TEXT NOT NULL,
    "attachments" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_ticket_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."notifications" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "channel" "public"."NotificationChannel" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "subject" TEXT,
    "status" "public"."NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "metadata" JSONB,
    "sentAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "tenantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "templateId" UUID,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."notification_templates" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "channel" "public"."NotificationChannel" NOT NULL,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "variables" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "tenantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."notification_deliveries" (
    "id" UUID NOT NULL,
    "notificationId" UUID NOT NULL,
    "channel" "public"."NotificationChannel" NOT NULL,
    "status" "public"."NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT,
    "providerMessageId" TEXT,
    "providerResponse" JSONB,
    "errorMessage" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "nextRetryAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."devices" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "deviceId" TEXT NOT NULL,
    "deviceType" TEXT,
    "deviceName" TEXT,
    "os" TEXT,
    "osVersion" TEXT,
    "appVersion" TEXT,
    "pushToken" TEXT,
    "isTrusted" BOOLEAN NOT NULL DEFAULT false,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "deviceId" TEXT,
    "deviceType" TEXT NOT NULL DEFAULT 'unknown',
    "deviceName" TEXT,
    "os" TEXT,
    "osVersion" TEXT,
    "appVersion" TEXT,
    "pushToken" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "revokedAt" TIMESTAMP(3),
    "revocationReason" TEXT,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."exchange_rates" (
    "id" UUID NOT NULL,
    "fromCurrency" TEXT NOT NULL DEFAULT 'GHS',
    "toCurrency" TEXT NOT NULL DEFAULT 'USD',
    "rate" DECIMAL(10,4) NOT NULL,
    "provider" TEXT NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validTo" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."idempotency_keys" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "transactionId" UUID,
    "response" JSONB,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."fraud_rules" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "checkType" "public"."FraudCheckType" NOT NULL,
    "parameters" JSONB NOT NULL,
    "action" "public"."FraudAction" NOT NULL DEFAULT 'FLAG',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "silentMode" BOOLEAN NOT NULL DEFAULT false,
    "cooldownSeconds" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fraud_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."fraud_checks" (
    "id" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "ruleId" UUID,
    "checkType" "public"."FraudCheckType" NOT NULL,
    "score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "action" "public"."FraudAction" NOT NULL,
    "reason" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fraud_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."fraud_flags" (
    "id" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "flagReason" TEXT NOT NULL,
    "severity" "public"."FraudSeverity" NOT NULL DEFAULT 'MEDIUM',
    "assignedTo" UUID,
    "resolvedAt" TIMESTAMP(3),
    "resolution" TEXT,
    "resolvedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fraud_flags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."webhook_endpoints" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "events" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "retryCount" INTEGER NOT NULL DEFAULT 3,
    "timeoutMs" INTEGER NOT NULL DEFAULT 5000,
    "lastDeliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_endpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."webhook_deliveries" (
    "id" UUID NOT NULL,
    "endpointId" UUID NOT NULL,
    "transactionId" UUID,
    "event" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "public"."WebhookDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "httpStatus" INTEGER,
    "responseBody" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "nextRetryAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."system_settings" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "group" TEXT NOT NULL DEFAULT 'general',
    "description" TEXT,
    "isEncrypted" BOOLEAN NOT NULL DEFAULT false,
    "updatedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."analytics_events" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "event" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "label" TEXT,
    "value" DOUBLE PRECISION,
    "properties" JSONB,
    "ip" TEXT,
    "userAgent" TEXT,
    "sessionId" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."daily_metrics" (
    "id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "metric" TEXT NOT NULL,
    "dimension" TEXT NOT NULL DEFAULT 'total',
    "value" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "count" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."hourly_metrics" (
    "id" UUID NOT NULL,
    "hour" TIMESTAMP(3) NOT NULL,
    "metric" TEXT NOT NULL,
    "dimension" TEXT NOT NULL DEFAULT 'total',
    "value" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "count" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hourly_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "sessionId" TEXT NOT NULL,
    "ip" TEXT,
    "userAgent" TEXT,
    "deviceInfo" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "duration" INTEGER,
    "eventCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."retention_cohorts" (
    "id" UUID NOT NULL,
    "cohortDate" DATE NOT NULL,
    "period" INTEGER NOT NULL,
    "totalUsers" INTEGER NOT NULL DEFAULT 0,
    "retainedUsers" INTEGER NOT NULL DEFAULT 0,
    "retentionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "retention_cohorts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit"."audit_logs" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "oldValues" JSONB,
    "newValues" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "correlationId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "public"."users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_referralCode_key" ON "public"."users"("referralCode");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "public"."users"("email");

-- CreateIndex
CREATE INDEX "users_phone_idx" ON "public"."users"("phone");

-- CreateIndex
CREATE INDEX "users_referralCode_idx" ON "public"."users"("referralCode");

-- CreateIndex
CREATE INDEX "users_kycTier_idx" ON "public"."users"("kycTier");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_userId_key" ON "public"."wallets"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_entries_counterpartyEntryId_key" ON "public"."ledger_entries"("counterpartyEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_entries_reference_key" ON "public"."ledger_entries"("reference");

-- CreateIndex
CREATE INDEX "ledger_entries_walletId_idx" ON "public"."ledger_entries"("walletId");

-- CreateIndex
CREATE INDEX "ledger_entries_transactionId_idx" ON "public"."ledger_entries"("transactionId");

-- CreateIndex
CREATE INDEX "ledger_entries_reference_idx" ON "public"."ledger_entries"("reference");

-- CreateIndex
CREATE INDEX "ledger_entries_counterpartyWalletId_idx" ON "public"."ledger_entries"("counterpartyWalletId");

-- CreateIndex
CREATE INDEX "ledger_entries_entryType_idx" ON "public"."ledger_entries"("entryType");

-- CreateIndex
CREATE UNIQUE INDEX "virtual_cards_providerCardId_key" ON "public"."virtual_cards"("providerCardId");

-- CreateIndex
CREATE INDEX "virtual_cards_userId_idx" ON "public"."virtual_cards"("userId");

-- CreateIndex
CREATE INDEX "virtual_cards_status_idx" ON "public"."virtual_cards"("status");

-- CreateIndex
CREATE INDEX "virtual_cards_expiresAt_idx" ON "public"."virtual_cards"("expiresAt");

-- CreateIndex
CREATE INDEX "virtual_cards_cardType_idx" ON "public"."virtual_cards"("cardType");

-- CreateIndex
CREATE UNIQUE INDEX "card_providers_name_key" ON "public"."card_providers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "card_topups_transactionId_key" ON "public"."card_topups"("transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "card_topups_reference_key" ON "public"."card_topups"("reference");

-- CreateIndex
CREATE INDEX "card_topups_cardId_idx" ON "public"."card_topups"("cardId");

-- CreateIndex
CREATE INDEX "card_topups_createdAt_idx" ON "public"."card_topups"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "card_transactions_providerRef_key" ON "public"."card_transactions"("providerRef");

-- CreateIndex
CREATE INDEX "card_transactions_cardId_idx" ON "public"."card_transactions"("cardId");

-- CreateIndex
CREATE INDEX "card_transactions_transactionDate_idx" ON "public"."card_transactions"("transactionDate");

-- CreateIndex
CREATE INDEX "card_transactions_type_idx" ON "public"."card_transactions"("type");

-- CreateIndex
CREATE UNIQUE INDEX "card_billing_addresses_cardId_key" ON "public"."card_billing_addresses"("cardId");

-- CreateIndex
CREATE INDEX "addresses_userId_idx" ON "public"."addresses"("userId");

-- CreateIndex
CREATE INDEX "bank_accounts_userId_idx" ON "public"."bank_accounts"("userId");

-- CreateIndex
CREATE INDEX "bank_accounts_status_idx" ON "public"."bank_accounts"("status");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_userId_accountNumber_key" ON "public"."bank_accounts"("userId", "accountNumber");

-- CreateIndex
CREATE INDEX "momo_accounts_userId_idx" ON "public"."momo_accounts"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "momo_accounts_userId_phone_network_key" ON "public"."momo_accounts"("userId", "phone", "network");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_reference_key" ON "public"."transactions"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_reversedById_key" ON "public"."transactions"("reversedById");

-- CreateIndex
CREATE INDEX "transactions_userId_idx" ON "public"."transactions"("userId");

-- CreateIndex
CREATE INDEX "transactions_reference_idx" ON "public"."transactions"("reference");

-- CreateIndex
CREATE INDEX "transactions_status_idx" ON "public"."transactions"("status");

-- CreateIndex
CREATE INDEX "transactions_createdAt_idx" ON "public"."transactions"("createdAt");

-- CreateIndex
CREATE INDEX "transactions_type_idx" ON "public"."transactions"("type");

-- CreateIndex
CREATE UNIQUE INDEX "payment_requests_transactionId_key" ON "public"."payment_requests"("transactionId");

-- CreateIndex
CREATE INDEX "payment_requests_providerRef_idx" ON "public"."payment_requests"("providerRef");

-- CreateIndex
CREATE INDEX "payment_requests_status_idx" ON "public"."payment_requests"("status");

-- CreateIndex
CREATE INDEX "payment_requests_expiresAt_idx" ON "public"."payment_requests"("expiresAt");

-- CreateIndex
CREATE INDEX "subscriptions_isActive_idx" ON "public"."subscriptions"("isActive");

-- CreateIndex
CREATE INDEX "user_subscriptions_userId_idx" ON "public"."user_subscriptions"("userId");

-- CreateIndex
CREATE INDEX "user_subscriptions_endDate_idx" ON "public"."user_subscriptions"("endDate");

-- CreateIndex
CREATE INDEX "user_subscriptions_autoRenew_idx" ON "public"."user_subscriptions"("autoRenew");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_payments_transactionId_key" ON "public"."subscription_payments"("transactionId");

-- CreateIndex
CREATE INDEX "subscription_payments_userSubscriptionId_idx" ON "public"."subscription_payments"("userSubscriptionId");

-- CreateIndex
CREATE INDEX "subscription_reminders_reminderDate_idx" ON "public"."subscription_reminders"("reminderDate");

-- CreateIndex
CREATE INDEX "subscription_reminders_sentAt_idx" ON "public"."subscription_reminders"("sentAt");

-- CreateIndex
CREATE INDEX "otp_requests_userId_purpose_idx" ON "public"."otp_requests"("userId", "purpose");

-- CreateIndex
CREATE INDEX "otp_requests_expiresAt_idx" ON "public"."otp_requests"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "referrals_refereeId_key" ON "public"."referrals"("refereeId");

-- CreateIndex
CREATE INDEX "referrals_referrerId_idx" ON "public"."referrals"("referrerId");

-- CreateIndex
CREATE INDEX "referrals_code_idx" ON "public"."referrals"("code");

-- CreateIndex
CREATE INDEX "referrals_level_idx" ON "public"."referrals"("level");

-- CreateIndex
CREATE INDEX "referrals_status_idx" ON "public"."referrals"("status");

-- CreateIndex
CREATE INDEX "referral_rewards_userId_idx" ON "public"."referral_rewards"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "referral_links_code_key" ON "public"."referral_links"("code");

-- CreateIndex
CREATE INDEX "referral_links_userId_idx" ON "public"."referral_links"("userId");

-- CreateIndex
CREATE INDEX "referral_links_code_idx" ON "public"."referral_links"("code");

-- CreateIndex
CREATE INDEX "referral_link_clicks_linkId_idx" ON "public"."referral_link_clicks"("linkId");

-- CreateIndex
CREATE INDEX "referral_link_clicks_linkId_ip_idx" ON "public"."referral_link_clicks"("linkId", "ip");

-- CreateIndex
CREATE INDEX "referral_link_clicks_createdAt_idx" ON "public"."referral_link_clicks"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "referral_tiers_name_key" ON "public"."referral_tiers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "referral_tiers_level_key" ON "public"."referral_tiers"("level");

-- CreateIndex
CREATE INDEX "commission_rules_transactionType_isActive_idx" ON "public"."commission_rules"("transactionType", "isActive");

-- CreateIndex
CREATE INDEX "commission_rules_level_idx" ON "public"."commission_rules"("level");

-- CreateIndex
CREATE INDEX "referral_payouts_userId_status_idx" ON "public"."referral_payouts"("userId", "status");

-- CreateIndex
CREATE INDEX "referral_payouts_status_idx" ON "public"."referral_payouts"("status");

-- CreateIndex
CREATE INDEX "referral_payouts_periodStart_periodEnd_idx" ON "public"."referral_payouts"("periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "referral_payout_items_payoutId_idx" ON "public"."referral_payout_items"("payoutId");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "public"."roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "roles_slug_key" ON "public"."roles"("slug");

-- CreateIndex
CREATE INDEX "roles_slug_idx" ON "public"."roles"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_name_key" ON "public"."permissions"("name");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_slug_key" ON "public"."permissions"("slug");

-- CreateIndex
CREATE INDEX "permissions_group_idx" ON "public"."permissions"("group");

-- CreateIndex
CREATE INDEX "permissions_slug_idx" ON "public"."permissions"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "admins_userId_key" ON "public"."admins"("userId");

-- CreateIndex
CREATE INDEX "support_tickets_userId_idx" ON "public"."support_tickets"("userId");

-- CreateIndex
CREATE INDEX "support_tickets_status_idx" ON "public"."support_tickets"("status");

-- CreateIndex
CREATE INDEX "support_tickets_priority_idx" ON "public"."support_tickets"("priority");

-- CreateIndex
CREATE INDEX "support_ticket_messages_ticketId_idx" ON "public"."support_ticket_messages"("ticketId");

-- CreateIndex
CREATE INDEX "notifications_userId_status_idx" ON "public"."notifications"("userId", "status");

-- CreateIndex
CREATE INDEX "notifications_status_createdAt_idx" ON "public"."notifications"("status", "createdAt");

-- CreateIndex
CREATE INDEX "notifications_scheduledAt_status_idx" ON "public"."notifications"("scheduledAt", "status");

-- CreateIndex
CREATE INDEX "notifications_tenantId_idx" ON "public"."notifications"("tenantId");

-- CreateIndex
CREATE INDEX "notification_templates_channel_isActive_idx" ON "public"."notification_templates"("channel", "isActive");

-- CreateIndex
CREATE INDEX "notification_templates_tenantId_idx" ON "public"."notification_templates"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "notification_templates_name_channel_key" ON "public"."notification_templates"("name", "channel");

-- CreateIndex
CREATE INDEX "notification_deliveries_notificationId_idx" ON "public"."notification_deliveries"("notificationId");

-- CreateIndex
CREATE INDEX "notification_deliveries_status_nextRetryAt_idx" ON "public"."notification_deliveries"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "notification_deliveries_status_attemptCount_idx" ON "public"."notification_deliveries"("status", "attemptCount");

-- CreateIndex
CREATE INDEX "devices_userId_idx" ON "public"."devices"("userId");

-- CreateIndex
CREATE INDEX "devices_pushToken_idx" ON "public"."devices"("pushToken");

-- CreateIndex
CREATE UNIQUE INDEX "devices_userId_deviceId_key" ON "public"."devices"("userId", "deviceId");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_tokenHash_key" ON "public"."sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "sessions_userId_isActive_idx" ON "public"."sessions"("userId", "isActive");

-- CreateIndex
CREATE INDEX "sessions_tokenHash_idx" ON "public"."sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "sessions_lastActivityAt_idx" ON "public"."sessions"("lastActivityAt");

-- CreateIndex
CREATE INDEX "exchange_rates_fromCurrency_toCurrency_validTo_idx" ON "public"."exchange_rates"("fromCurrency", "toCurrency", "validTo");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_keys_key_key" ON "public"."idempotency_keys"("key");

-- CreateIndex
CREATE INDEX "idempotency_keys_key_idx" ON "public"."idempotency_keys"("key");

-- CreateIndex
CREATE INDEX "idempotency_keys_expiresAt_idx" ON "public"."idempotency_keys"("expiresAt");

-- CreateIndex
CREATE INDEX "fraud_rules_checkType_isActive_idx" ON "public"."fraud_rules"("checkType", "isActive");

-- CreateIndex
CREATE INDEX "fraud_rules_priority_idx" ON "public"."fraud_rules"("priority");

-- CreateIndex
CREATE INDEX "fraud_checks_transactionId_idx" ON "public"."fraud_checks"("transactionId");

-- CreateIndex
CREATE INDEX "fraud_checks_checkType_idx" ON "public"."fraud_checks"("checkType");

-- CreateIndex
CREATE INDEX "fraud_checks_createdAt_idx" ON "public"."fraud_checks"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "fraud_flags_transactionId_key" ON "public"."fraud_flags"("transactionId");

-- CreateIndex
CREATE INDEX "fraud_flags_transactionId_idx" ON "public"."fraud_flags"("transactionId");

-- CreateIndex
CREATE INDEX "fraud_flags_severity_idx" ON "public"."fraud_flags"("severity");

-- CreateIndex
CREATE INDEX "fraud_flags_resolvedAt_idx" ON "public"."fraud_flags"("resolvedAt");

-- CreateIndex
CREATE INDEX "webhook_endpoints_userId_idx" ON "public"."webhook_endpoints"("userId");

-- CreateIndex
CREATE INDEX "webhook_endpoints_isActive_idx" ON "public"."webhook_endpoints"("isActive");

-- CreateIndex
CREATE INDEX "webhook_deliveries_endpointId_status_idx" ON "public"."webhook_deliveries"("endpointId", "status");

-- CreateIndex
CREATE INDEX "webhook_deliveries_nextRetryAt_idx" ON "public"."webhook_deliveries"("nextRetryAt");

-- CreateIndex
CREATE INDEX "webhook_deliveries_transactionId_idx" ON "public"."webhook_deliveries"("transactionId");

-- CreateIndex
CREATE INDEX "webhook_deliveries_status_attemptCount_idx" ON "public"."webhook_deliveries"("status", "attemptCount");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_key_key" ON "public"."system_settings"("key");

-- CreateIndex
CREATE INDEX "system_settings_group_idx" ON "public"."system_settings"("group");

-- CreateIndex
CREATE INDEX "system_settings_key_idx" ON "public"."system_settings"("key");

-- CreateIndex
CREATE INDEX "analytics_events_event_timestamp_idx" ON "public"."analytics_events"("event", "timestamp");

-- CreateIndex
CREATE INDEX "analytics_events_category_timestamp_idx" ON "public"."analytics_events"("category", "timestamp");

-- CreateIndex
CREATE INDEX "analytics_events_userId_timestamp_idx" ON "public"."analytics_events"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "analytics_events_timestamp_idx" ON "public"."analytics_events"("timestamp");

-- CreateIndex
CREATE INDEX "analytics_events_sessionId_idx" ON "public"."analytics_events"("sessionId");

-- CreateIndex
CREATE INDEX "daily_metrics_date_idx" ON "public"."daily_metrics"("date");

-- CreateIndex
CREATE INDEX "daily_metrics_metric_idx" ON "public"."daily_metrics"("metric");

-- CreateIndex
CREATE UNIQUE INDEX "daily_metrics_date_metric_dimension_key" ON "public"."daily_metrics"("date", "metric", "dimension");

-- CreateIndex
CREATE INDEX "hourly_metrics_hour_idx" ON "public"."hourly_metrics"("hour");

-- CreateIndex
CREATE INDEX "hourly_metrics_metric_idx" ON "public"."hourly_metrics"("metric");

-- CreateIndex
CREATE UNIQUE INDEX "hourly_metrics_hour_metric_dimension_key" ON "public"."hourly_metrics"("hour", "metric", "dimension");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_sessionId_key" ON "public"."user_sessions"("sessionId");

-- CreateIndex
CREATE INDEX "user_sessions_userId_idx" ON "public"."user_sessions"("userId");

-- CreateIndex
CREATE INDEX "user_sessions_sessionId_idx" ON "public"."user_sessions"("sessionId");

-- CreateIndex
CREATE INDEX "user_sessions_startedAt_idx" ON "public"."user_sessions"("startedAt");

-- CreateIndex
CREATE INDEX "retention_cohorts_cohortDate_idx" ON "public"."retention_cohorts"("cohortDate");

-- CreateIndex
CREATE INDEX "retention_cohorts_period_idx" ON "public"."retention_cohorts"("period");

-- CreateIndex
CREATE UNIQUE INDEX "retention_cohorts_cohortDate_period_key" ON "public"."retention_cohorts"("cohortDate", "period");

-- CreateIndex
CREATE INDEX "audit_logs_userId_idx" ON "audit"."audit_logs"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_action_entity_idx" ON "audit"."audit_logs"("action", "entity");

-- CreateIndex
CREATE INDEX "audit_logs_entity_entityId_idx" ON "audit"."audit_logs"("entity", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_correlationId_idx" ON "audit"."audit_logs"("correlationId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit"."audit_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."wallets" ADD CONSTRAINT "wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ledger_entries" ADD CONSTRAINT "ledger_entries_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "public"."wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ledger_entries" ADD CONSTRAINT "ledger_entries_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "public"."transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ledger_entries" ADD CONSTRAINT "ledger_entries_counterpartyEntryId_fkey" FOREIGN KEY ("counterpartyEntryId") REFERENCES "public"."ledger_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."virtual_cards" ADD CONSTRAINT "virtual_cards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."virtual_cards" ADD CONSTRAINT "virtual_cards_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "public"."card_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."card_topups" ADD CONSTRAINT "card_topups_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."virtual_cards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."card_topups" ADD CONSTRAINT "card_topups_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "public"."transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."card_transactions" ADD CONSTRAINT "card_transactions_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."virtual_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."card_billing_addresses" ADD CONSTRAINT "card_billing_addresses_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."virtual_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."card_billing_addresses" ADD CONSTRAINT "card_billing_addresses_addressId_fkey" FOREIGN KEY ("addressId") REFERENCES "public"."addresses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."addresses" ADD CONSTRAINT "addresses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."bank_accounts" ADD CONSTRAINT "bank_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."momo_accounts" ADD CONSTRAINT "momo_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."transactions" ADD CONSTRAINT "transactions_reversedById_fkey" FOREIGN KEY ("reversedById") REFERENCES "public"."transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."transactions" ADD CONSTRAINT "transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payment_requests" ADD CONSTRAINT "payment_requests_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "public"."transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_subscriptions" ADD CONSTRAINT "user_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_subscriptions" ADD CONSTRAINT "user_subscriptions_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "public"."subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subscription_payments" ADD CONSTRAINT "subscription_payments_userSubscriptionId_fkey" FOREIGN KEY ("userSubscriptionId") REFERENCES "public"."user_subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subscription_payments" ADD CONSTRAINT "subscription_payments_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "public"."transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subscription_reminders" ADD CONSTRAINT "subscription_reminders_userSubscriptionId_fkey" FOREIGN KEY ("userSubscriptionId") REFERENCES "public"."user_subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."otp_requests" ADD CONSTRAINT "otp_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referrals" ADD CONSTRAINT "referrals_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referrals" ADD CONSTRAINT "referrals_refereeId_fkey" FOREIGN KEY ("refereeId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referrals" ADD CONSTRAINT "referrals_referralLinkId_fkey" FOREIGN KEY ("referralLinkId") REFERENCES "public"."referral_links"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_rewards" ADD CONSTRAINT "referral_rewards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_rewards" ADD CONSTRAINT "referral_rewards_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "public"."referrals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_links" ADD CONSTRAINT "referral_links_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_link_clicks" ADD CONSTRAINT "referral_link_clicks_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "public"."referral_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_payouts" ADD CONSTRAINT "referral_payouts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_payout_items" ADD CONSTRAINT "referral_payout_items_payoutId_fkey" FOREIGN KEY ("payoutId") REFERENCES "public"."referral_payouts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_payout_items" ADD CONSTRAINT "referral_payout_items_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "public"."referrals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."referral_payout_items" ADD CONSTRAINT "referral_payout_items_rewardId_fkey" FOREIGN KEY ("rewardId") REFERENCES "public"."referral_rewards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "public"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "public"."permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_roles" ADD CONSTRAINT "user_roles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_roles" ADD CONSTRAINT "user_roles_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "public"."roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."admins" ADD CONSTRAINT "admins_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."support_tickets" ADD CONSTRAINT "support_tickets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "public"."support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications" ADD CONSTRAINT "notifications_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "public"."notification_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notification_deliveries" ADD CONSTRAINT "notification_deliveries_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "public"."notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."devices" ADD CONSTRAINT "devices_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."fraud_checks" ADD CONSTRAINT "fraud_checks_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "public"."transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."fraud_checks" ADD CONSTRAINT "fraud_checks_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "public"."fraud_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."fraud_flags" ADD CONSTRAINT "fraud_flags_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "public"."transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."webhook_endpoints" ADD CONSTRAINT "webhook_endpoints_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."webhook_deliveries" ADD CONSTRAINT "webhook_deliveries_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "public"."webhook_endpoints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."webhook_deliveries" ADD CONSTRAINT "webhook_deliveries_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "public"."transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_sessions" ADD CONSTRAINT "user_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
