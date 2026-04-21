import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  decimal,
  datetime,
  unique,
} from 'drizzle-orm/mysql-core'
import { relations } from 'drizzle-orm'
import { sql } from 'drizzle-orm'

// ── TABLES ────────────────────────────────────────────────────────────────────

export const users = mysqlTable('users', {
  id:                int('id').primaryKey().autoincrement(),
  name:              varchar('name', { length: 255 }).notNull(),
  email:             varchar('email', { length: 255 }).notNull(),
  email_verified_at: datetime('email_verified_at'),
  password:          varchar('password', { length: 255 }).notNull(),
  remember_token:    varchar('remember_token', { length: 100 }),
  created_at:        datetime('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:        datetime('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const tables = mysqlTable('tables', {
  id:           int('id').primaryKey().autoincrement(),
  table_number: int('table_number').notNull(),
  qr_token:     varchar('qr_token', { length: 255 }),
  created_at:   datetime('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:   datetime('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const categories = mysqlTable('categories', {
  id:         int('id').primaryKey().autoincrement(),
  name:       varchar('name', { length: 255 }).notNull(),
  created_at: datetime('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at: datetime('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const menus = mysqlTable('menus', {
  id:           int('id').primaryKey().autoincrement(),
  category_id:  int('category_id').notNull(),
  name:         varchar('name', { length: 100 }).notNull(),
  description:  text('description'),
  price:        int('price').notNull(),
  image_url:    varchar('image_url', { length: 500 }),
  is_available: boolean('is_available').default(true),
  created_at:   datetime('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:   datetime('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const orders = mysqlTable('orders', {
  id:                int('id').primaryKey().autoincrement(),
  table_id:          int('table_id').notNull(),
  customer_name:     varchar('customer_name', { length: 100 }),
  total_price:       decimal('total_price', { precision: 10, scale: 2 }).default('0'),
  status:            varchar('status', { length: 20 }).default('pending'),
  payment_status:    varchar('payment_status', { length: 20 }).default('unpaid'),
  midtrans_order_id: varchar('midtrans_order_id', { length: 255 }),
  snap_token:        text('snap_token'),
  created_at:        datetime('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:        datetime('updated_at').default(sql`CURRENT_TIMESTAMP`),
})

export const orderItems = mysqlTable('order_items', {
  id:             int('id').primaryKey().autoincrement(),
  order_id:       int('order_id').notNull(),
  menu_id:        int('menu_id').notNull(),
  quantity:       int('quantity').notNull(),
  price_at_order: decimal('price_at_order', { precision: 10, scale: 2 }).notNull(),
  created_at:     datetime('created_at').default(sql`CURRENT_TIMESTAMP`),
  updated_at:     datetime('updated_at').default(sql`CURRENT_TIMESTAMP`),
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
