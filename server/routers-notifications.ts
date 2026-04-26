/**
 * إجراءات نظام الإشعارات والمدفوعات
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "./_core/trpc";
import {
  getUserNotifications,
  createNotification,
  logActivity,
  getDb,
  updateInvoiceStatus,
  getInvoiceById,
  getInquiryById,
  updateInquiryStatus,
  createReport,
} from "./db";
import { eq } from "drizzle-orm";
import { notifications } from "../drizzle/schema";

export const notificationsRouter = router({
  /**
   * الحصول على إشعارات المستخدم
   */
  getNotifications: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) return [];

        const userNotifications = await db
          .select()
          .from(notifications)
          .where(eq(notifications.userId, ctx.user.id))
          .orderBy((t) => t.id)
          .limit(input.limit)
          .offset(input.offset);

        return userNotifications;
      } catch (error) {
        console.error("Error getting notifications:", error);
        throw error;
      }
    }),

  /**
   * الحصول على عدد الإشعارات غير المقروءة
   */
  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    try {
      const db = await getDb();
      if (!db) return 0;

      const result = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, ctx.user.id));

      const unreadCount = result.filter((n) => !n.isRead).length;
      return unreadCount;
    } catch (error) {
      console.error("Error getting unread count:", error);
      throw error;
    }
  }),

  /**
   * تحديد الإشعار كمقروء
   */
  markAsRead: protectedProcedure
    .input(z.object({ notificationId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const notification = await db
          .select()
          .from(notifications)
          .where(eq(notifications.id, input.notificationId))
          .limit(1);

        if (!notification || notification.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        if (notification[0].userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db
          .update(notifications)
          .set({
            isRead: true,
            readAt: new Date(),
          })
          .where(eq(notifications.id, input.notificationId));

        return {
          success: true,
          message: "تم تحديد الإشعار كمقروء",
        };
      } catch (error) {
        console.error("Error marking notification as read:", error);
        throw error;
      }
    }),

  /**
   * تحديد جميع الإشعارات كمقروءة
   */
  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      await db
        .update(notifications)
        .set({
          isRead: true,
          readAt: new Date(),
        })
        .where(eq(notifications.userId, ctx.user.id));

      return {
        success: true,
        message: "تم تحديد جميع الإشعارات كمقروءة",
      };
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      throw error;
    }
  }),

  /**
   * حذف الإشعار
   */
  deleteNotification: protectedProcedure
    .input(z.object({ notificationId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const notification = await db
          .select()
          .from(notifications)
          .where(eq(notifications.id, input.notificationId))
          .limit(1);

        if (!notification || notification.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        if (notification[0].userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db.delete(notifications).where(eq(notifications.id, input.notificationId));

        return {
          success: true,
          message: "تم حذف الإشعار",
        };
      } catch (error) {
        console.error("Error deleting notification:", error);
        throw error;
      }
    }),

  /**
   * حذف جميع الإشعارات
   */
  deleteAllNotifications: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      await db.delete(notifications).where(eq(notifications.userId, ctx.user.id));

      return {
        success: true,
        message: "تم حذف جميع الإشعارات",
      };
    } catch (error) {
      console.error("Error deleting all notifications:", error);
      throw error;
    }
  }),
});

/**
 * دوال مساعدة لإرسال الإشعارات
 */

/**
 * إرسال إشعار عند تقديم طلب تقسيط جديد
 */
export async function notifyNewRequest(
  officeUserId: number,
  requestId: number,
  loanAmount: number,
  period: number,
  companyName: string
) {
  await createNotification({
    userId: officeUserId,
    type: "request_received",
    title: "طلب تقسيط جديد",
    message: `تم استقبال طلب تقسيط جديد بمبلغ ${loanAmount} ريال للمدة ${period} شهر`,
    relatedId: requestId,
    relatedType: "installmentRequest",
  });
}

/**
 * إرسال إشعار عند استقبال عرض جديد
 */
export async function notifyNewOffer(
  customerUserId: number,
  offerId: number,
  monthlyInstallment: number,
  companyName: string
) {
  await createNotification({
    userId: customerUserId,
    type: "offer_received",
    title: "عرض تقسيط جديد",
    message: `تلقيت عرض تقسيط جديد من ${companyName} بقسط شهري ${monthlyInstallment} ريال`,
    relatedId: offerId,
    relatedType: "offer",
  });
}

/**
 * إرسال إشعار عند قبول العرض
 */
export async function notifyOfferAccepted(
  officeUserId: number,
  offerId: number,
  customerName: string
) {
  await createNotification({
    userId: officeUserId,
    type: "offer_accepted",
    title: "تم قبول عرضك",
    message: `تم قبول عرضك من قبل العميل. يرجى التواصل معه لإتمام العملية.`,
    relatedId: offerId,
    relatedType: "offer",
  });
}

/**
 * إرسال إشعار عند رفض العرض
 */
export async function notifyOfferRejected(
  officeUserId: number,
  offerId: number,
  reason?: string
) {
  await createNotification({
    userId: officeUserId,
    type: "offer_rejected",
    title: "تم رفض عرضك",
    message: `تم رفض عرضك من قبل العميل. ${reason ? `السبب: ${reason}` : ""}`,
    relatedId: offerId,
    relatedType: "offer",
  });
}

/**
 * إرسال إشعار عند موافقة الأدمن على تسجيل المكتب
 */
export async function notifyOfficeApproved(
  officeUserId: number,
  officeId: number,
  companyName: string,
  activationCode: string
) {
  await createNotification({
    userId: officeUserId,
    type: "office_approved",
    title: "تم قبول طلب التسجيل",
    message: `تم قبول طلب تسجيل مكتبك ${companyName}. يرجى تفعيل الحساب باستخدام الكود: ${activationCode}`,
    relatedId: officeId,
    relatedType: "office",
  });
}

/**
 * إرسال إشعار عند رفض الأدمن لتسجيل المكتب
 */
export async function notifyOfficeRejected(
  officeUserId: number,
  officeId: number,
  companyName: string,
  reason: string
) {
  await createNotification({
    userId: officeUserId,
    type: "office_rejected",
    title: "تم رفض طلب التسجيل",
    message: `تم رفض طلب تسجيل مكتبك ${companyName}. السبب: ${reason}`,
    relatedId: officeId,
    relatedType: "office",
  });
}

/**
 * إرسال إشعار عند استلام الدفع
 */
export async function notifyPaymentReceived(
  officeUserId: number,
  invoiceId: number,
  amount: number
) {
  await createNotification({
    userId: officeUserId,
    type: "payment_received",
    title: "تم استلام الدفع",
    message: `تم استلام دفعة بمبلغ ${amount} ريال. رقم الفاتورة: ${invoiceId}`,
    relatedId: invoiceId,
    relatedType: "invoice",
  });
}

/**
 * إرسال إشعار عند إصدار التقرير
 */
export async function notifyReportIssued(
  officeUserId: number,
  reportId: number,
  reportNumber: string
) {
  await createNotification({
    userId: officeUserId,
    type: "report_issued",
    title: "تم إصدار التقرير",
    message: `تم إصدار التقرير بنجاح. رقم التقرير: ${reportNumber}`,
    relatedId: reportId,
    relatedType: "report",
  });
}

/**
 * إرسال إشعار عند استكمال الاستعلام
 */
export async function notifyInquiryCompleted(
  officeUserId: number,
  inquiryId: number,
  status: string
) {
  const message =
    status === "data_found"
      ? "تم العثور على البيانات وتم إنشاء الفاتورة"
      : "لم يتم العثور على بيانات للعميل";

  await createNotification({
    userId: officeUserId,
    type: "inquiry_completed",
    title: "استعلام مكتمل",
    message,
    relatedId: inquiryId,
    relatedType: "inquiry",
  });
}
