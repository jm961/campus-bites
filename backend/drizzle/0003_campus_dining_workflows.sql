CREATE TYPE "public"."order_payment_method" AS ENUM('demo', 'meal_swipe');--> statement-breakpoint
ALTER TYPE "public"."order_status" ADD VALUE 'collected';--> statement-breakpoint
ALTER TYPE "public"."order_status" ADD VALUE 'cancelled';--> statement-breakpoint
CREATE TABLE "order_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"kind" varchar(24) NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pickup_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"is_paused" boolean DEFAULT false NOT NULL,
	"lead_minutes" integer DEFAULT 30 NOT NULL,
	"capacity" integer DEFAULT 8 NOT NULL,
	"weekly_hours" jsonb DEFAULT '[{"day":1,"opensAt":"11:00","closesAt":"15:00"},{"day":2,"opensAt":"11:00","closesAt":"15:00"},{"day":3,"opensAt":"11:00","closesAt":"15:00"},{"day":4,"opensAt":"11:00","closesAt":"15:00"},{"day":5,"opensAt":"11:00","closesAt":"15:00"}]'::jsonb NOT NULL,
	"closed_dates" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "pickup_settings_singleton" CHECK ("pickup_settings"."id" = 1),
	CONSTRAINT "pickup_settings_lead_range" CHECK ("pickup_settings"."lead_minutes" between 0 and 1440),
	CONSTRAINT "pickup_settings_capacity_range" CHECK ("pickup_settings"."capacity" between 1 and 100)
);
--> statement-breakpoint
CREATE TABLE "group_lines" (
	"group_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"menu_item_id" varchar(64) NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "group_lines_group_id_user_id_menu_item_id_pk" PRIMARY KEY("group_id","user_id","menu_item_id"),
	CONSTRAINT "group_lines_quantity_in_range" CHECK ("group_lines"."quantity" between 1 and 9)
);
--> statement-breakpoint
CREATE TABLE "group_members" (
	"group_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "group_members_group_id_user_id_pk" PRIMARY KEY("group_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "group_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_user_id" uuid NOT NULL,
	"invite_code" varchar(22) NOT NULL,
	"name" varchar(80) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"placed_order_id" uuid,
	CONSTRAINT "group_orders_invite_code_unique" UNIQUE("invite_code"),
	CONSTRAINT "group_orders_placed_order_id_unique" UNIQUE("placed_order_id"),
	CONSTRAINT "group_orders_name_nonempty" CHECK (length(btrim("group_orders"."name")) > 0),
	CONSTRAINT "group_orders_expires_after_creation" CHECK ("group_orders"."expires_at" > "group_orders"."created_at")
);
--> statement-breakpoint
CREATE TABLE "meal_plan_accounts" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"balance" integer DEFAULT 5 NOT NULL,
	CONSTRAINT "meal_plan_accounts_balance_in_range" CHECK ("meal_plan_accounts"."balance" between 0 and 5)
);
--> statement-breakpoint
CREATE TABLE "meal_plan_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"swipes" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"refunded_at" timestamp with time zone,
	CONSTRAINT "meal_plan_ledger_order_id_unique" UNIQUE("order_id"),
	CONSTRAINT "meal_plan_ledger_single_swipe" CHECK ("meal_plan_ledger"."swipes" = 1),
	CONSTRAINT "meal_plan_ledger_refund_after_debit" CHECK ("meal_plan_ledger"."refunded_at" >= "meal_plan_ledger"."created_at")
);
--> statement-breakpoint
CREATE TABLE "support_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"issue" varchar(25) NOT NULL,
	"message" text NOT NULL,
	"reply" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "support_tickets_issue_per_order" UNIQUE("order_id","issue"),
	CONSTRAINT "support_tickets_message_length" CHECK (length(btrim("support_tickets"."message")) between 1 and 1000),
	CONSTRAINT "support_tickets_resolution_pair" CHECK (("support_tickets"."reply" is null) = ("support_tickets"."resolved_at" is null))
);
--> statement-breakpoint
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_order_menu_unique";--> statement-breakpoint
ALTER TABLE "menu_items" ADD COLUMN "nutrition" jsonb;--> statement-breakpoint
ALTER TABLE "menu_items" ADD COLUMN "modifier_groups" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "modifiers" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "configuration_key" varchar(64) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "note" varchar(280);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_method" "order_payment_method" DEFAULT 'demo' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "pickup_slot_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "pickup_code" varchar(6) DEFAULT upper(left(gen_random_uuid()::text, 6)) NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "preparing_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "ready_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "checked_in_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "collected_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delayed_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "receive_order_updates" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "order_notifications" ADD CONSTRAINT "order_notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_notifications" ADD CONSTRAINT "order_notifications_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_lines" ADD CONSTRAINT "group_lines_group_id_user_id_group_members_group_id_user_id_fk" FOREIGN KEY ("group_id","user_id") REFERENCES "public"."group_members"("group_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_members" ADD CONSTRAINT "group_members_group_id_group_orders_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_members" ADD CONSTRAINT "group_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_orders" ADD CONSTRAINT "group_orders_host_user_id_users_id_fk" FOREIGN KEY ("host_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_orders" ADD CONSTRAINT "group_orders_placed_order_id_orders_id_fk" FOREIGN KEY ("placed_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_accounts" ADD CONSTRAINT "meal_plan_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_ledger" ADD CONSTRAINT "meal_plan_ledger_user_id_meal_plan_accounts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."meal_plan_accounts"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_ledger" ADD CONSTRAINT "meal_plan_ledger_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_customer_id_users_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_notifications_user_recent_idx" ON "order_notifications" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "group_members_user_idx" ON "group_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "group_orders_host_idx" ON "group_orders" USING btree ("host_user_id");--> statement-breakpoint
CREATE INDEX "meal_plan_ledger_user_recent_idx" ON "meal_plan_ledger" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "support_tickets_customer_recent_idx" ON "support_tickets" USING btree ("customer_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "orders_pickup_slot_idx" ON "orders" USING btree ("pickup_slot_at","status");--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_configuration_unique" UNIQUE("order_id","menu_item_id","configuration_key");--> statement-breakpoint
UPDATE "orders" SET "pickup_slot_at" = "pickup_at" WHERE "pickup_at" IS NOT NULL;--> statement-breakpoint
UPDATE "menu_items" SET "modifier_groups" = '[
  {"id":"sauce","label":"Sauce","minSelections":1,"maxSelections":1,"options":[{"id":"house-sauce","label":"House sauce","priceCents":0},{"id":"no-sauce","label":"No sauce","priceCents":0}]},
  {"id":"extras","label":"Extras","minSelections":0,"maxSelections":2,"options":[{"id":"extra-cheese","label":"Extra cheese","priceCents":100},{"id":"extra-patty","label":"Extra patty","priceCents":200}]}
]'::jsonb WHERE "id" = 'smash-burger';--> statement-breakpoint
-- Sample recipes for the classroom café.
UPDATE "menu_items" AS m SET "nutrition" = sample.nutrition
FROM (VALUES
  ('chicken-wrap', '{"serving":"1 wrap","calories":540,"proteinGrams":31,"ingredients":["Chicken","Flatbread","Harissa","Greens","Yogurt","Lemon"],"allergens":["Wheat","Milk"],"dietaryTags":[]}'::jsonb),
  ('falafel-bowl', '{"serving":"1 bowl","calories":510,"proteinGrams":16,"ingredients":["Chickpeas","Cucumber","Tomato","Tahini","Herbs"],"allergens":["Sesame"],"dietaryTags":["Plant-based"]}'::jsonb),
  ('smash-burger', '{"serving":"1 burger","calories":680,"proteinGrams":34,"ingredients":["Beef","Burger bun","Cheese","Pickles","House sauce"],"allergens":["Wheat","Milk","Egg"],"dietaryTags":[]}'::jsonb),
  ('zaatar-fries', '{"serving":"1 side","calories":320,"proteinGrams":4,"ingredients":["Potatoes","Za’atar","Sesame","Yogurt dip"],"allergens":["Sesame","Milk"],"dietaryTags":["Vegetarian"]}'::jsonb),
  ('mint-lemonade', '{"serving":"1 cup","calories":135,"proteinGrams":0,"ingredients":["Lemon","Mint","Sugar","Water"],"allergens":[],"dietaryTags":["Plant-based"]}'::jsonb)
) AS sample(id, nutrition) WHERE m.id = sample.id;
