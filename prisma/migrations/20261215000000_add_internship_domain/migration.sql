-- Additive only: new nullable column, existing rows keep NULL.
ALTER TABLE "users" ADD COLUMN "internshipDomain" TEXT;
ALTER TABLE "users" ADD CONSTRAINT "users_internshipDomain_check" CHECK ("internshipDomain" IS NULL OR "internshipDomain" IN ('DA', 'DE', 'PP', 'FDE'));
