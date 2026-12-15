-- The Add Intern form now has "Others", so any degree name may be stored.
-- Only the rule is removed; no row is changed.
ALTER TABLE "users" DROP CONSTRAINT "users_degree_check";
