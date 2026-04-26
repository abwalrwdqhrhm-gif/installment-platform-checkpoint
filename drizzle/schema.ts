import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/**
 * جدول المستخدمين
 */
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  phone: text("phone"),
  role: text("role", { enum: ["admin", "customer", "office"] }).default("customer").notNull(),
  loginMethod: text("loginMethod"),
  lastSignedIn: integer("lastSignedIn", { mode: "timestamp" }),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * جدول العملاء (طالبي التقسيط)
 */
export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  idNumber: text("idNumber").notNull().unique(),
  birthDate: integer("birthDate", { mode: "timestamp" }),
  employer: text("employer"),
  salary: text("salary"),
  address: text("address"),
  city: text("city"),
  status: text("status", { enum: ["active", "suspended", "pending"] }).default("pending").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

/**
 * جدول المكاتب (جهات التقسيط)
 */
export const offices = sqliteTable("offices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  name: text("name").notNull(),
  commercialRegistration: text("commercialRegistration").notNull().unique(),
  licenseNumber: text("licenseNumber"),
  phone: text("phone"),
  address: text("address"),
  city: text("city"),
  status: text("status", { enum: ["pending", "approved", "rejected", "suspended"] }).default("pending").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Office = typeof offices.$inferSelect;
export type InsertOffice = typeof offices.$inferInsert;

/**
 * جدول طلبات التقسيط
 */
export const installmentRequests = sqliteTable("installmentRequests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  customerId: integer("customerId").notNull(),
  requestNumber: text("requestNumber").notNull().unique(),
  amount: text("amount").notNull(),
  purpose: text("purpose"),
  status: text("status", { enum: ["pending", "approved", "rejected", "cancelled", "completed"] }).default("pending").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type InstallmentRequest = typeof installmentRequests.$inferSelect;
export type InsertInstallmentRequest = typeof installmentRequests.$inferInsert;

/**
 * جدول عروض التقسيط
 */
export const offers = sqliteTable("offers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("requestId").notNull(),
  officeId: integer("officeId").notNull(),
  offerNumber: text("offerNumber").notNull().unique(),
  monthlyInstallment: text("monthlyInstallment").notNull(),
  duration: integer("duration").notNull(), // بالشهور
  interestRate: text("interestRate"),
  status: text("status", { enum: ["pending", "accepted", "rejected", "expired"] }).default("pending").notNull(),
  acceptedAt: integer("acceptedAt", { mode: "timestamp" }),
  rejectedAt: integer("rejectedAt", { mode: "timestamp" }),
  rejectionReason: text("rejectionReason"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Offer = typeof offers.$inferSelect;
export type InsertOffer = typeof offers.$inferInsert;

/**
 * جدول الاستعلامات
 */
export const inquiries = sqliteTable("inquiries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("requestId").notNull(),
  officeId: integer("officeId").notNull(),
  inquiryNumber: text("inquiryNumber").notNull().unique(),
  status: text("status", { enum: ["pending", "processing", "completed", "failed"] }).default("pending").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  completedAt: integer("completedAt", { mode: "timestamp" }),
});

export type Inquiry = typeof inquiries.$inferSelect;
export type InsertInquiry = typeof inquiries.$inferInsert;

/**
 * جدول الفواتير
 */
export const invoices = sqliteTable("invoices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  inquiryId: integer("inquiryId").notNull(),
  invoiceNumber: text("invoiceNumber").notNull().unique(),
  officeId: integer("officeId").notNull(),
  customerId: integer("customerId").notNull(),
  amount: text("amount").notNull(),
  inquiryFee: text("inquiryFee").notNull(),
  tax: text("tax").default("0"),
  totalAmount: text("totalAmount").notNull(),
  paymentMethod: text("paymentMethod", { enum: ["bank_transfer", "credit_card", "debit_card", "cash"] }),
  paymentStatus: text("paymentStatus", { enum: ["pending", "paid", "failed", "cancelled"] }).default("pending").notNull(),
  paidAt: integer("paidAt", { mode: "timestamp" }),
  dueDate: integer("dueDate", { mode: "timestamp" }),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;

/**
 * جدول الإشعارات
 */
export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  type: text("type", { enum: [
    "request_received",
    "offer_received",
    "offer_accepted",
    "offer_rejected",
    "request_approved",
    "request_rejected",
    "payment_received",
    "report_issued",
    "inquiry_completed",
    "office_approved",
    "office_rejected",
  ] }).notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  relatedId: integer("relatedId"),
  relatedType: text("relatedType"),
  isRead: integer("isRead", { mode: "boolean" }).default(false),
  readAt: integer("readAt", { mode: "timestamp" }),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * جدول سجل الأنشطة
 */
export const activityLog = sqliteTable("activityLog", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId"),
  action: text("action").notNull(),
  entityType: text("entityType").notNull(),
  entityId: integer("entityId"),
  details: text("details"),
  ipAddress: text("ipAddress"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type ActivityLog = typeof activityLog.$inferSelect;
export type InsertActivityLog = typeof activityLog.$inferInsert;

/**
 * جدول الإعدادات
 */
export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value"),
  description: text("description"),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = typeof settings.$inferInsert;

/**
 * جدول العلاقات بين المكاتب والطلبات
 */
export const requestDistribution = sqliteTable("requestDistribution", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("requestId").notNull(),
  officeId: integer("officeId").notNull(),
  sentAt: integer("sentAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  viewedAt: integer("viewedAt", { mode: "timestamp" }),
  responseStatus: text("responseStatus", { enum: ["pending", "viewed", "offered", "rejected"] }).default("pending"),
});

export type RequestDistribution = typeof requestDistribution.$inferSelect;
export type InsertRequestDistribution = typeof requestDistribution.$inferInsert;

/**
 * جدول الفروع
 */
export const branches = sqliteTable("branches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  province: text("province").notNull(),
  city: text("city").notNull(),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  manager: text("manager"),
  managerPhone: text("managerPhone"),
  isActive: integer("isActive", { mode: "boolean" }).default(true).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Branch = typeof branches.$inferSelect;
export type InsertBranch = typeof branches.$inferInsert;

/**
 * جدول التقارير
 */
export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("requestId").notNull(),
  officeId: integer("officeId").notNull(),
  reportNumber: text("reportNumber").notNull().unique(),
  content: text("content"),
  status: text("status", { enum: ["draft", "final"] }).default("draft").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type Report = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;
