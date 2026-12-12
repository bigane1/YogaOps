-- Politique d'annulation, crédits d'annulation, remboursements Stripe, preuves d'acceptation des CGV

-- Course : séance découverte
ALTER TABLE "Course" ADD COLUMN "isDiscovery" BOOLEAN NOT NULL DEFAULT false;

-- CreditPack : validité en mois + carte technique
ALTER TABLE "CreditPack" ADD COLUMN "validityMonths" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "CreditPack" ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false;

-- MemberCreditCard : origine, rappel d'expiration, remboursement
ALTER TABLE "MemberCreditCard" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'purchase';
ALTER TABLE "MemberCreditCard" ADD COLUMN "expiryReminderSentAt" DATETIME;
ALTER TABLE "MemberCreditCard" ADD COLUMN "refundedAt" DATETIME;
ALTER TABLE "MemberCreditCard" ADD COLUMN "refundedAmountEur" REAL;

-- Booking : paiement Stripe, annulation, remboursement
ALTER TABLE "Booking" ADD COLUMN "stripeSessionId" TEXT;
ALTER TABLE "Booking" ADD COLUMN "stripePaymentIntentId" TEXT;
ALTER TABLE "Booking" ADD COLUMN "amountPaidEur" REAL;
ALTER TABLE "Booking" ADD COLUMN "cancelledAt" DATETIME;
ALTER TABLE "Booking" ADD COLUMN "cancelledBy" TEXT;
ALTER TABLE "Booking" ADD COLUMN "cancellationOutcome" TEXT;
ALTER TABLE "Booking" ADD COLUMN "compensationCardId" TEXT;
ALTER TABLE "Booking" ADD COLUMN "refundedAt" DATETIME;
ALTER TABLE "Booking" ADD COLUMN "refundedAmountEur" REAL;

-- ConsentRecord
CREATE TABLE "ConsentRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "memberId" TEXT,
    "memberEmail" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "subjectId" TEXT,
    "cgvVersion" TEXT NOT NULL,
    "textShown" TEXT NOT NULL,
    "acceptedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConsentRecord_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- LegalDocumentVersion
CREATE TABLE "LegalDocumentVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
