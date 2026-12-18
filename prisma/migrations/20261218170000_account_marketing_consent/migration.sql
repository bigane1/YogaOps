-- Consentement aux actualités, et trace d'un refus ou d'un retrait.
ALTER TABLE "Member" ADD COLUMN "marketingOptIn" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ConsentRecord" ADD COLUMN "granted" BOOLEAN NOT NULL DEFAULT true;
