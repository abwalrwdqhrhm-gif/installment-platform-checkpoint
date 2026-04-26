import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { requestsRouter } from "./routers-requests";
import { reportsRouter } from "./routers-reports";
import { notificationsRouter } from "./routers-notifications";
import { authRouter } from "./routers-auth";
import { adminRouter } from "./routers-admin";
import {
  upsertUser,
  getUserByOpenId,
  getUserById,
  createCustomer,
  getCustomerByIdNumber,
  getCustomerByUserId,
  createOffice,
  getOfficeByUserId,
  getOfficeById,
  getApprovedOffices,
  createInstallmentRequest,
  getInstallmentRequestById,
  createOffer,
  getOffersByRequestId,
  createNotification,
  getUserNotifications,
  logActivity,
  createInquiry,
  getInquiryById,
  createInvoice,
  getInvoiceById,
  createReport,
  getReportById,
  updateInstallmentRequestStatus,
  updateOfferStatus,
  updateInquiryStatus,
  updateInvoiceStatus,
} from "./db";

/**
 * إجراء محمي للأدمن فقط
 */
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  auth: authRouter,
  system: systemRouter,

  /**
   * إجراءات التسجيل والمستخدمين
   */
  user: router({
    /**
     * تسجيل عميل جديد
     */
    registerCustomer: publicProcedure
      .input(
        z.object({
          idNumber: z.string().min(10, "رقم الهوية مطلوب"),
          salary: z.string().transform((v) => parseFloat(v)),
          obligations: z.string().optional().transform((v) => (v ? parseFloat(v) : 0)),
          employmentStatus: z.enum(["employed", "self_employed", "unemployed"]).optional(),
          employmentType: z.string().optional(),
          address: z.string().optional(),
          city: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (!ctx.user) {
          throw new TRPCError({ code: "UNAUTHORIZED" });
        }

        try {
          // التحقق من عدم وجود عميل بنفس رقم الهوية
          const existingCustomer = await getCustomerByIdNumber(input.idNumber);
          if (existingCustomer) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "رقم الهوية مسجل بالفعل",
            });
          }

          // إنشاء بيانات العميل
          const customer = await createCustomer(ctx.user.id, {
            idNumber: input.idNumber,
            salary: input.salary,
            obligations: input.obligations || 0,
            employmentStatus: input.employmentStatus,
            employmentType: input.employmentType,
            address: input.address,
            city: input.city,
          });

          // تحديث دور المستخدم
          await upsertUser({
            openId: ctx.user.openId,
            role: "customer",
          });

          // تسجيل النشاط
          await logActivity(ctx.user.id, "REGISTER_CUSTOMER", "customer", ctx.user.id, {
            idNumber: input.idNumber,
          });

          return {
            success: true,
            message: "تم تسجيل العميل بنجاح",
          };
        } catch (error) {
          console.error("Error registering customer:", error);
          throw error;
        }
      }),

    /**
     * تسجيل مكتب تقسيط جديد
     */
    registerOffice: publicProcedure
      .input(
        z.object({
          companyName: z.string().min(3, "اسم الشركة مطلوب"),
          commercialRegistration: z.string().min(5, "رقم السجل التجاري مطلوب"),
          taxId: z.string().optional(),
          phone: z.string().min(10, "رقم الهاتف مطلوب"),
          address: z.string().optional(),
          city: z.string().optional(),
          bankAccount: z.string().optional(),
          bankName: z.string().optional(),
          interestRateRange: z
            .object({
              min: z.number(),
              max: z.number(),
            })
            .optional(),
          maxLoanAmount: z.string().optional().transform((v) => (v ? parseFloat(v) : null)),
          minLoanAmount: z.string().optional().transform((v) => (v ? parseFloat(v) : null)),
          maxInstallmentPeriod: z.number().optional(),
          minInstallmentPeriod: z.number().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (!ctx.user) {
          throw new TRPCError({ code: "UNAUTHORIZED" });
        }

        try {
          // التحقق من عدم وجود مكتب بنفس السجل التجاري
          const existingOffice = await getOfficeByUserId(ctx.user.id);
          if (existingOffice) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "المستخدم مسجل بالفعل كمكتب تقسيط",
            });
          }

          // إنشاء مكتب التقسيط
          const office = await createOffice(ctx.user.id, {
            companyName: input.companyName,
            commercialRegistration: input.commercialRegistration,
            taxId: input.taxId,
            email: ctx.user.email,
            phone: input.phone,
            address: input.address,
            city: input.city,
            bankAccount: input.bankAccount,
            bankName: input.bankName,
            interestRateRange: input.interestRateRange,
            maxLoanAmount: input.maxLoanAmount,
            minLoanAmount: input.minLoanAmount,
            maxInstallmentPeriod: input.maxInstallmentPeriod,
            minInstallmentPeriod: input.minInstallmentPeriod,
          });

          // تحديث دور المستخدم
          await upsertUser({
            openId: ctx.user.openId,
            role: "office",
          });

          // تسجيل النشاط
          await logActivity(ctx.user.id, "REGISTER_OFFICE", "office", ctx.user.id, {
            companyName: input.companyName,
            commercialRegistration: input.commercialRegistration,
          });

          return {
            success: true,
            message: "تم تقديم طلب تسجيل المكتب بنجاح. في انتظار موافقة الإدارة.",
          };
        } catch (error) {
          console.error("Error registering office:", error);
          throw error;
        }
      }),

    /**
     * الحصول على بيانات المستخدم الحالي
     */
    getProfile: protectedProcedure.query(async ({ ctx }) => {
      try {
        const user = await getUserById(ctx.user.id);
        if (!user) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        let profileData: any = { user };

        if (user.role === "customer") {
          const customer = await getCustomerByUserId(user.id);
          profileData.customer = customer;
        } else if (user.role === "office") {
          const office = await getOfficeByUserId(user.id);
          profileData.office = office;
        }

        return profileData;
      } catch (error) {
        console.error("Error getting profile:", error);
        throw error;
      }
    }),

    /**
     * الحصول على الإشعارات
     */
    getNotifications: protectedProcedure
      .input(z.object({ limit: z.number().default(20) }))
      .query(async ({ ctx, input }) => {
        try {
          const notifications = await getUserNotifications(ctx.user.id, input.limit);
          return notifications;
        } catch (error) {
          console.error("Error getting notifications:", error);
          throw error;
        }
      }),
  }),

  /**
   * إجراءات الأدمن القديمة
   */
  adminOld: router({
    /**
     * الموافقة على تسجيل مكتب تقسيط
     */
    approveOffice: adminProcedure
      .input(
        z.object({
          officeId: z.number(),
          activationCode: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const db = await (await import("./db")).getDb();
          if (!db) throw new Error("Database not available");

          const office = await getOfficeById(input.officeId);
          if (!office) {
            throw new TRPCError({ code: "NOT_FOUND", message: "المكتب غير موجود" });
          }

          // تحديث حالة المكتب
          await db
            .update((await import("../drizzle/schema")).offices)
            .set({
              status: "approved",
              approvedAt: new Date(),
              approvedBy: ctx.user.id,
              activationCode: input.activationCode || `ACT-${Date.now()}`,
            })
            .where((await import("drizzle-orm")).eq((await import("../drizzle/schema")).offices.id, input.officeId));

          // إنشاء إشعار
          await createNotification({
            userId: office.userId,
            type: "office_approved",
            title: "تم قبول طلب التسجيل",
            message: `تم قبول طلب تسجيل مكتبك ${office.companyName}. يرجى تفعيل الحساب باستخدام الكود المرسل.`,
            relatedId: office.id,
            relatedType: "office",
          });

          // تسجيل النشاط
          await logActivity(ctx.user.id, "APPROVE_OFFICE", "office", input.officeId);

          return {
            success: true,
            message: "تم قبول المكتب بنجاح",
          };
        } catch (error) {
          console.error("Error approving office:", error);
          throw error;
        }
      }),

    /**
     * رفض تسجيل مكتب تقسيط
     */
    rejectOffice: adminProcedure
      .input(
        z.object({
          officeId: z.number(),
          reason: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const db = await (await import("./db")).getDb();
          if (!db) throw new Error("Database not available");

          const office = await getOfficeById(input.officeId);
          if (!office) {
            throw new TRPCError({ code: "NOT_FOUND", message: "المكتب غير موجود" });
          }

          // تحديث حالة المكتب
          await db
            .update((await import("../drizzle/schema")).offices)
            .set({
              status: "rejected",
              rejectionReason: input.reason,
            })
            .where((await import("drizzle-orm")).eq((await import("../drizzle/schema")).offices.id, input.officeId));

          // إنشاء إشعار
          await createNotification({
            userId: office.userId,
            type: "office_rejected",
            title: "تم رفض طلب التسجيل",
            message: `تم رفض طلب تسجيل مكتبك ${office.companyName}. السبب: ${input.reason}`,
            relatedId: office.id,
            relatedType: "office",
          });

          // تسجيل النشاط
          await logActivity(ctx.user.id, "REJECT_OFFICE", "office", input.officeId, {
            reason: input.reason,
          });

          return {
            success: true,
            message: "تم رفض المكتب",
          };
        } catch (error) {
          console.error("Error rejecting office:", error);
          throw error;
        }
      }),

    /**
     * الحصول على جميع المكاتب المعلقة
     */
    getPendingOffices: adminProcedure.query(async ({ ctx }) => {
      try {
        const db = await (await import("./db")).getDb();
        if (!db) return [];

        const result = await db
          .select()
          .from((await import("../drizzle/schema")).offices)
          .where(
            (await import("drizzle-orm")).eq(
              (await import("../drizzle/schema")).offices.status,
              "pending"
            )
          );

        return result;
      } catch (error) {
        console.error("Error getting pending offices:", error);
        throw error;
      }
    }),
  }),

  /**
   * إجراءات الطلبات والعروض
   */
  requests: requestsRouter,

  /**
   * إجراءات التقارير والاستعلامات والفواتير
   */
  reports: reportsRouter,

  /**
   * إجراءات الإشعارات
   */
  notifications: notificationsRouter,

  /**
   * إجراءات الأدمن
   */
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
