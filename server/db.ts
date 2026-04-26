import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import { eq, and, sql } from "drizzle-orm";
import * as schema from "../drizzle/schema";
import {
  users,
  customers,
  offices,
  installmentRequests,
  offers,
  notifications,
  inquiries,
  invoices,
  reports,
  activityLog,
  branches,
  InsertUser
} from "../drizzle/schema";

const client = createClient({ url: "file:sqlite.db" });
export const db = drizzle(client, { schema });

export async function getDb() {
  return db;
}

/**
 * إنشاء أو تحديث مستخدم
 */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }
  try {
    const existing = await db.select().from(users).where(eq(users.openId, user.openId)).limit(1);
    if (existing.length > 0) {
      await db.update(users).set({
        ...user,
        updatedAt: new Date()
      }).where(eq(users.openId, user.openId));
    } else {
      await db.insert(users).values({
        ...user,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createCustomer(data: any) {
  return await db.insert(customers).values(data);
}

export async function getCustomerByIdNumber(idNumber: string) {
  const result = await db.select().from(customers).where(eq(customers.idNumber, idNumber)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getCustomerByUserId(userId: number) {
  const result = await db.select().from(customers).where(eq(customers.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createOffice(data: any) {
  return await db.insert(offices).values(data);
}

export async function getOfficeByUserId(userId: number) {
  const result = await db.select().from(offices).where(eq(offices.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getOfficeById(id: number) {
  const result = await db.select().from(offices).where(eq(offices.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getApprovedOffices() {
  return await db.select().from(offices).where(eq(offices.status, "approved"));
}

export async function createInstallmentRequest(data: any) {
  const requestNumber = `REQ-${Date.now()}`;
  return await db.insert(installmentRequests).values({
    ...data,
    requestNumber,
    status: "pending"
  });
}

export async function getInstallmentRequestById(id: number) {
  const result = await db.select().from(installmentRequests).where(eq(installmentRequests.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createOffer(data: any) {
  const offerNumber = `OFF-${Date.now()}`;
  return await db.insert(offers).values({
    ...data,
    offerNumber,
    status: "pending"
  });
}

export async function getOffersByRequestId(requestId: number) {
  return await db.select().from(offers).where(eq(offers.requestId, requestId));
}

export async function createNotification(data: any) {
  return await db.insert(notifications).values(data);
}

export async function getUserNotifications(userId: number, limit: number = 20) {
  return await db.select().from(notifications).where(eq(notifications.userId, userId)).limit(limit);
}

export async function logActivity(userId: number | null, action: string, entityType: string, entityId: number | null, details: any = null) {
  try {
    await db.insert(activityLog).values({
      userId,
      action,
      entityType,
      entityId,
      details: details ? JSON.stringify(details) : null,
    });
  } catch (error) {
    console.error("[Database] Failed to log activity:", error);
  }
}

export async function createInquiry(data: any) {
  const inquiryNumber = `INQ-${Date.now()}`;
  return await db.insert(inquiries).values({
    ...data,
    inquiryNumber,
    status: "pending"
  });
}

export async function getInquiryById(id: number) {
  const result = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createInvoice(data: any) {
  const invoiceNumber = `INV-${Date.now()}`;
  return await db.insert(invoices).values({
    ...data,
    invoiceNumber,
    paymentStatus: "pending"
  });
}

export async function getInvoiceById(id: number) {
  const result = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createReport(data: any) {
  const reportNumber = `RPT-${Date.now()}`;
  return await db.insert(reports).values({
    ...data,
    reportNumber
  });
}

export async function getReportById(id: number) {
  const result = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateInstallmentRequestStatus(id: number, status: string) {
  await db.update(installmentRequests).set({ status: status as any }).where(eq(installmentRequests.id, id));
}

export async function updateOfferStatus(id: number, status: string, reason?: string) {
  const updateData: any = { status: status as any };
  if (status === "accepted") {
    updateData.acceptedAt = new Date();
  } else if (status === "rejected") {
    updateData.rejectedAt = new Date();
    if (reason) updateData.rejectionReason = reason;
  }
  await db.update(offers).set(updateData).where(eq(offers.id, id));
}

export async function updateInquiryStatus(id: number, status: string) {
  await db.update(inquiries).set({ status: status as any }).where(eq(inquiries.id, id));
}

export async function updateInvoiceStatus(id: number, status: string) {
  const updateData: any = { paymentStatus: status as any };
  if (status === "paid") {
    updateData.paidAt = new Date();
  }
  await db.update(invoices).set(updateData).where(eq(invoices.id, id));
}

export * from "../drizzle/schema";
