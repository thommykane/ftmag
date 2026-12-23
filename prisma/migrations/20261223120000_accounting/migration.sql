-- CreateTable
CREATE TABLE "AccountingStatement" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "accountLabel" TEXT NOT NULL DEFAULT '',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "periodStart" TIMESTAMP(3),
    "periodEnd" TIMESTAMP(3),
    "transactionCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AccountingStatement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingTransaction" (
    "id" TEXT NOT NULL,
    "statementId" TEXT,
    "postedAt" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'uncategorized',
    "channel" TEXT NOT NULL DEFAULT 'other',
    "payee" TEXT NOT NULL DEFAULT '',
    "memo" TEXT NOT NULL DEFAULT '',
    "isSubscription" BOOLEAN NOT NULL DEFAULT false,
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingRule" (
    "id" TEXT NOT NULL,
    "pattern" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "payee" TEXT NOT NULL DEFAULT '',
    "channel" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountingRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AccountingTransaction_fingerprint_key" ON "AccountingTransaction"("fingerprint");

-- CreateIndex
CREATE INDEX "AccountingTransaction_postedAt_idx" ON "AccountingTransaction"("postedAt");

-- CreateIndex
CREATE INDEX "AccountingTransaction_category_idx" ON "AccountingTransaction"("category");

-- CreateIndex
CREATE INDEX "AccountingTransaction_channel_idx" ON "AccountingTransaction"("channel");

-- CreateIndex
CREATE INDEX "AccountingTransaction_payee_idx" ON "AccountingTransaction"("payee");

-- AddForeignKey
ALTER TABLE "AccountingTransaction" ADD CONSTRAINT "AccountingTransaction_statementId_fkey" FOREIGN KEY ("statementId") REFERENCES "AccountingStatement"("id") ON DELETE SET NULL ON UPDATE CASCADE;
