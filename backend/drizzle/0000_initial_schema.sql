CREATE TYPE "public"."menu_category" AS ENUM('Mains', 'Sides', 'Drinks');--> statement-breakpoint
CREATE TYPE "public"."menu_image_key" AS ENUM('chicken-wrap', 'falafel-bowl', 'smash-burger', 'zaatar-fries', 'mint-lemonade');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('received', 'preparing', 'ready');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('customer', 'admin');--> statement-breakpoint
CREATE TABLE "menu_items" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" varchar(500) NOT NULL,
	"category" "menu_category" NOT NULL,
	"price_cents" integer NOT NULL,
	"featured_order" integer,
	"image_key" "menu_image_key",
	CONSTRAINT "menu_items_id_slug" CHECK ("menu_items"."id" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "menu_items_name_nonempty" CHECK (length(btrim("menu_items"."name")) > 0),
	CONSTRAINT "menu_items_description_nonempty" CHECK (length(btrim("menu_items"."description")) > 0),
	CONSTRAINT "menu_items_price_in_range" CHECK ("menu_items"."price_cents" between 1 and 1000000),
	CONSTRAINT "menu_items_featured_order_in_range" CHECK ("menu_items"."featured_order" between 1 and 100)
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"menu_item_id" varchar(64),
	"name" varchar(100) NOT NULL,
	"price_cents" integer NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "order_items_order_menu_unique" UNIQUE("order_id","menu_item_id"),
	CONSTRAINT "order_items_name_nonempty" CHECK (length(btrim("order_items"."name")) > 0),
	CONSTRAINT "order_items_price_in_range" CHECK ("order_items"."price_cents" between 1 and 1000000),
	CONSTRAINT "order_items_quantity_in_range" CHECK ("order_items"."quantity" between 1 and 9)
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "order_status" DEFAULT 'received' NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"total_cents" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_user_request_unique" UNIQUE("user_id","request_id"),
	CONSTRAINT "orders_request_hash_format" CHECK ("orders"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "orders_total_in_range" CHECK ("orders"."total_cents" between 1 and 450000000)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sessions_expiry_after_creation" CHECK ("sessions"."expires_at" > "sessions"."created_at")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(254) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" DEFAULT 'customer' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_name_nonempty" CHECK (length(btrim("users"."name")) > 0),
	CONSTRAINT "users_email_normalized" CHECK ("users"."email" <> '' and "users"."email" = lower(btrim("users"."email")))
);
--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_menu_item_id_menu_items_id_fk" FOREIGN KEY ("menu_item_id") REFERENCES "public"."menu_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_items_menu_idx" ON "order_items" USING btree ("menu_item_id");--> statement-breakpoint
CREATE INDEX "orders_user_recent_idx" ON "orders" USING btree ("user_id","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "orders_recent_idx" ON "orders" USING btree ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expiry_idx" ON "sessions" USING btree ("expires_at");