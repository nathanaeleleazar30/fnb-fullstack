import {
  pgTable,
  serial,
  varchar,
  text,
  boolean,
  numeric,
  timestamp,
  integer,
} from 'drizzle-orm/pg-core'
import { relations, sql } from 'drizzle-orm'

// ── TABLES ────────────────────────────────────────────────────────────────────

export const users = pgTable('users', {
  id:                serial('id').primaryKey(),
  name:              varchar('name', { length: 255 }).notNull(),
  email:             varchar('email', { length: 255 }).notNull().unique(),
  email_verified_at: timestamp('email_verified_at'),
  password:          varchar('password', { length: 255 }).notNull(),
  remember_token:    varchar('remember_token', { length: 100 }),
  created_at:        timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:        timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const tables = pgTable('tables', {
  id:           serial('id').primaryKey(),
  table_number: integer('table_number').notNull().unique(),
  qr_token:     varchar('qr_token', { length: 255 }).unique(),
  created_at:   timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:   timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const categories = pgTable('categories', {
  id:         serial('id').primaryKey(),
  name:       varchar('name', { length: 255 }).notNull(),
  created_at: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at: timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const menus = pgTable('menus', {
  id:           serial('id').primaryKey(),
  category_id:  integer('category_id').notNull(),
  name:         varchar('name', { length: 100 }).notNull(),
  description:  text('description'),
  price:        integer('price').notNull(),
  image_url:    varchar('image_url', { length: 500 }),
  is_available: boolean('is_available').default(true),
  created_at:   timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:   timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const orders = pgTable('orders', {
  id:                serial('id').primaryKey(),
  table_id:          integer('table_id').notNull(),
  customer_name:     varchar('customer_name', { length: 100 }),
  total_price:       numeric('total_price', { precision: 10, scale: 2 }).default('0'),
  status:            varchar('status', { length: 20 }).default('pending'),
  payment_status:    varchar('payment_status', { length: 20 }).default('unpaid'),
  midtrans_order_id: varchar('midtrans_order_id', { length: 255 }),
  snap_token:        text('snap_token'),
  created_at:        timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:        timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const orderItems = pgTable('order_items', {
  id:             serial('id').primaryKey(),
  order_id:       integer('order_id').notNull(),
  menu_id:        integer('menu_id').notNull(),
  quantity:       integer('quantity').notNull(),
  price_at_order: numeric('price_at_order', { precision: 10, scale: 2 }).notNull(),
  created_at:     timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:     timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

// ── RELATIONS ─────────────────────────────────────────────────────────────────

export const categoriesRelations = relations(categories, ({ many }) => ({
  menus: many(menus),
}))

export const menusRelations = relations(menus, ({ one, many }) => ({
  category:    one(categories, { fields: [menus.category_id], references: [categories.id] }),
  order_items: many(orderItems),
}))

export const tablesRelations = relations(tables, ({ many }) => ({
  orders: many(orders),
}))

export const ordersRelations = relations(orders, ({ one, many }) => ({
  table:       one(tables, { fields: [orders.table_id], references: [tables.id] }),
  order_items: many(orderItems),
}))

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.order_id], references: [orders.id] }),
  menu:  one(menus,  { fields: [orderItems.menu_id],  references: [menus.id]  }),
}))
