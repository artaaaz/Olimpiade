INSERT INTO "education_levels" ("id", "code", "name", "sort_order", "is_active", "created_at", "updated_at")
VALUES ('a4dd2a06-e0e4-46d7-aac2-8f6ef4c27da8', 'UNIVERSITAS', 'Universitas', 4, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO UPDATE
SET "name" = EXCLUDED."name",
    "sort_order" = EXCLUDED."sort_order",
    "is_active" = true,
    "updated_at" = CURRENT_TIMESTAMP;
