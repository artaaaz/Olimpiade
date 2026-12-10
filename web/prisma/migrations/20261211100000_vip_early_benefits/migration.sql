CREATE TABLE "vip_early_benefits" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "registration_id" UUID NOT NULL,
  "ordinal" INTEGER NOT NULL,
  "eligible" BOOLEAN NOT NULL,
  "benefit_type" TEXT NOT NULL DEFAULT 'EARLY_VIP_GUIDEBOOK',
  "granted_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vip_early_benefits_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "vip_early_benefits_positive_ordinal_check" CHECK ("ordinal" > 0),
  CONSTRAINT "vip_early_benefits_eligibility_check" CHECK ("eligible" = ("ordinal" <= 300)),
  CONSTRAINT "vip_early_benefits_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "vip_early_benefits_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "vip_early_benefits_registration_id_key" ON "vip_early_benefits"("registration_id");
CREATE UNIQUE INDEX "vip_early_benefits_ordinal_key" ON "vip_early_benefits"("ordinal");
CREATE INDEX "vip_early_benefits_user_id_created_at_idx" ON "vip_early_benefits"("user_id", "created_at");
CREATE INDEX "vip_early_benefits_eligible_ordinal_idx" ON "vip_early_benefits"("eligible", "ordinal");
