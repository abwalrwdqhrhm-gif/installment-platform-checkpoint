/**
 * إجراءات دورة طلب التقسيط الكاملة
 * يتم فصلها في ملف منفصل لتنظيم أفضل
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "./_core/trpc";
import {
  getInstallmentRequestById,
  getCustomerByUserId,
  getApprovedOffices,
  createOffer,
  getOffersByRequestId,
  createNotification,
  logActivity,
  updateInstallmentRequestStatus,
  updateOfferStatus,
  getOfficeByUserId,
  getCustomerByIdNumber,
  getDb,
} from "./db";
import { evaluateEligibility, calculateOfferDetails, rankOffers } from "./eligibility";
import { eq } from "drizzle-orm";
import { installmentRequests, requestDistribution } from "../drizzle/schema";

export const requestsRouter = router({
  /**
   * إنشاء طلب تقسيط جديد
   */
  createRequest: protectedProcedure
    .input(
      z.object({
        loanAmount: z.string().transform((v) => parseFloat(v)),
        requestedPeriod: z.number().min(3).max(60),
        purpose: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "customer") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "فقط العملاء يمكنهم تقديم طلبات التقسيط",
        });
      }

      try {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const customer = await getCustomerByUserId(ctx.user.id);
        if (!customer) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "يجب تسجيل بيانات العميل أولاً",
          });
        }

        // تقييم أهلية العميل
        const eligibility = evaluateEligibility({
          salary: parseFloat(customer.salary?.toString() || "0"),
          obligations: parseFloat(customer.obligations?.toString() || "0"),
          previousLoans: customer.previousLoans || 0,
          totalPreviousFinancing: parseFloat(customer.totalPreviousFinancing?.toString() || "0"),
          loanAmount: input.loanAmount,
          requestedPeriod: input.requestedPeriod,
        });

        // إنشاء الطلب
        const requestNumber = `REQ-${Date.now()}`;
        const result = await db.insert(installmentRequests).values({
          customerId: customer.id,
          requestNumber,
          loanAmount: input.loanAmount.toString(),
          requestedPeriod: input.requestedPeriod,
          purpose: input.purpose,
          status: "pending",
          eligibilityStatus: eligibility.isEligible ? "eligible" : "ineligible",
          eligibilityScore: eligibility.score.toString(),
        })
        .$returningId();

        const requestId = result[0]?.id;
        if (!requestId) {
          throw new Error("فشل في إنشاء الطلب");
        }

        // إذا كان العميل مؤهل، توزيع الطلب على المكاتب
        if (eligibility.isEligible) {
          const approvedOffices = await getApprovedOffices();

          for (const office of approvedOffices) {
            // إضافة الطلب إلى قائمة التوزيع
            await db.insert(requestDistribution).values({
              requestId,
              officeId: office.id,
              sentAt: new Date(),
            });

            // إرسال إشعار للمكتب
            await createNotification({
              userId: office.userId,
              type: "request_received",
              title: "طلب تقسيط جديد",
              message: `تم استقبال طلب تقسيط جديد بمبلغ ${input.loanAmount} ريال للمدة ${input.requestedPeriod} شهر`,
              relatedId: requestId,
              relatedType: "installmentRequest",
            });
          }

          // تحديث حالة الطلب
          await updateInstallmentRequestStatus(requestId, "under_review");
        }

        // تسجيل النشاط
        await logActivity(ctx.user.id, "CREATE_REQUEST", "installmentRequest", customer.id, {
          loanAmount: input.loanAmount,
          requestedPeriod: input.requestedPeriod,
          eligible: eligibility.isEligible,
        });

        return {
          success: true,
          message: eligibility.isEligible
            ? "تم تقديم الطلب بنجاح وتم توزيعه على المكاتب"
            : `تم رفض الطلب. السبب: ${eligibility.reason}`,
          requestId,
          eligible: eligibility.isEligible,
          eligibilityScore: eligibility.score,
        };
      } catch (error) {
        console.error("Error creating request:", error);
        throw error;
      }
    }),

  /**
   * الحصول على طلب معين
   */
  getRequest: protectedProcedure
    .input(z.object({ requestId: z.number() }))
    .query(async ({ ctx, input }) => {
      try {
        const request = await getInstallmentRequestById(input.requestId);
        if (!request) {
          throw new TRPCError({ code: "NOT_FOUND", message: "الطلب غير موجود" });
        }

        // التحقق من الصلاحيات
        if (ctx.user.role === "customer") {
          const customer = await getCustomerByUserId(ctx.user.id);
          if (!customer || customer.id !== request.customerId) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }

        return request;
      } catch (error) {
        console.error("Error getting request:", error);
        throw error;
      }
    }),

  /**
   * الحصول على عروض طلب معين
   */
  getOffers: protectedProcedure
    .input(z.object({ requestId: z.number() }))
    .query(async ({ ctx, input }) => {
      try {
        const offers = await getOffersByRequestId(input.requestId);

        // ترتيب العروض حسب الأفضلية
        const rankedOfferIds = rankOffers(
          offers.map((o) => ({
            id: o.id,
            monthlyInstallment: parseFloat(o.monthlyInstallment?.toString() || "0"),
            interestRate: parseFloat(o.interestRate?.toString() || "0"),
            installmentPeriod: o.installmentPeriod,
            totalAmount: parseFloat(o.totalAmount?.toString() || "0"),
          }))
        );

        // إرجاع أفضل 5 عروض
        return offers
          .filter((o) => rankedOfferIds.includes(o.id))
          .sort((a, b) => rankedOfferIds.indexOf(a.id) - rankedOfferIds.indexOf(b.id))
          .slice(0, 5);
      } catch (error) {
        console.error("Error getting offers:", error);
        throw error;
      }
    }),

  /**
   * قبول عرض من قبل العميل
   */
  acceptOffer: protectedProcedure
    .input(
      z.object({
        offerId: z.number(),
        requestId: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "customer") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "فقط العملاء يمكنهم قبول العروض",
        });
      }

      try {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const request = await getInstallmentRequestById(input.requestId);
        if (!request) {
          throw new TRPCError({ code: "NOT_FOUND", message: "الطلب غير موجود" });
        }

        const customer = await getCustomerByUserId(ctx.user.id);
        if (!customer || customer.id !== request.customerId) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        const offers = await getOffersByRequestId(input.requestId);
        const selectedOffer = offers.find((o) => o.id === input.offerId);
        if (!selectedOffer) {
          throw new TRPCError({ code: "NOT_FOUND", message: "العرض غير موجود" });
        }

        // تحديث حالة الطلب
        await updateInstallmentRequestStatus(input.requestId, "accepted");

        // تحديث الطلب بالعرض المختار
        await db
          .update(installmentRequests)
          .set({
            selectedOfficeId: selectedOffer.officeId,
            selectedOfferId: input.offerId,
          })
          .where(eq(installmentRequests.id, input.requestId));

        // تحديث حالة العرض
        await updateOfferStatus(input.offerId, "accepted");

        // رفض جميع العروض الأخرى
        for (const offer of offers) {
          if (offer.id !== input.offerId && offer.status === "pending") {
            await updateOfferStatus(offer.id, "rejected", "تم اختيار عرض آخر");
          }
        }

        // إرسال إشعارات
        // إشعار للعميل
        await createNotification({
          userId: ctx.user.id,
          type: "offer_accepted",
          title: "تم قبول العرض",
          message: `تم قبول عرضك بنجاح. سيتم التواصل معك قريباً لإتمام العملية.`,
          relatedId: input.offerId,
          relatedType: "offer",
        });

        // إشعار للمكتب
        const office = await (await import("./db")).getOfficeById(selectedOffer.officeId);
        if (office) {
          await createNotification({
            userId: office.userId,
            type: "offer_accepted",
            title: "تم قبول عرضك",
            message: `تم قبول عرضك من قبل العميل. يرجى التواصل معه لإتمام العملية.`,
            relatedId: input.offerId,
            relatedType: "offer",
          });
        }

        // تسجيل النشاط
        await logActivity(ctx.user.id, "ACCEPT_OFFER", "offer", input.offerId);

        return {
          success: true,
          message: "تم قبول العرض بنجاح",
        };
      } catch (error) {
        console.error("Error accepting offer:", error);
        throw error;
      }
    }),

  /**
   * رفض عرض من قبل العميل
   */
  rejectOffer: protectedProcedure
    .input(
      z.object({
        offerId: z.number(),
        requestId: z.number(),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "customer") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "فقط العملاء يمكنهم رفض العروض",
        });
      }

      try {
        const request = await getInstallmentRequestById(input.requestId);
        if (!request) {
          throw new TRPCError({ code: "NOT_FOUND", message: "الطلب غير موجود" });
        }

        const customer = await getCustomerByUserId(ctx.user.id);
        if (!customer || customer.id !== request.customerId) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        // تحديث حالة العرض
        await updateOfferStatus(input.offerId, "rejected", input.reason);

        // إرسال إشعار للمكتب
        const offers = await getOffersByRequestId(input.requestId);
        const rejectedOffer = offers.find((o) => o.id === input.offerId);
        if (rejectedOffer) {
          const office = await (await import("./db")).getOfficeById(rejectedOffer.officeId);
          if (office) {
            await createNotification({
              userId: office.userId,
              type: "offer_rejected",
              title: "تم رفض عرضك",
              message: `تم رفض عرضك من قبل العميل. ${input.reason ? `السبب: ${input.reason}` : ""}`,
              relatedId: input.offerId,
              relatedType: "offer",
            });
          }
        }

        // تسجيل النشاط
        await logActivity(ctx.user.id, "REJECT_OFFER", "offer", input.offerId, {
          reason: input.reason,
        });

        return {
          success: true,
          message: "تم رفض العرض",
        };
      } catch (error) {
        console.error("Error rejecting offer:", error);
        throw error;
      }
    }),

  /**
   * إرسال عرض من قبل مكتب التقسيط
   */
  submitOffer: protectedProcedure
    .input(
      z.object({
        requestId: z.number(),
        monthlyInstallment: z.string().transform((v) => parseFloat(v)),
        installmentPeriod: z.number(),
        interestRate: z.string().transform((v) => parseFloat(v)),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "office") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "فقط مكاتب التقسيط يمكنها إرسال العروض",
        });
      }

      try {
        const office = await getOfficeByUserId(ctx.user.id);
        if (!office) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "لم يتم العثور على بيانات المكتب",
          });
        }

        const request = await getInstallmentRequestById(input.requestId);
        if (!request) {
          throw new TRPCError({ code: "NOT_FOUND", message: "الطلب غير موجود" });
        }

        // حساب تفاصيل العرض
        const offerDetails = calculateOfferDetails(
          parseFloat(request.loanAmount?.toString() || "0"),
          input.installmentPeriod,
          input.interestRate
        );

        // التحقق من أن القسط الشهري يطابق الحساب
        if (Math.abs(offerDetails.monthlyInstallment - input.monthlyInstallment) > 1) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "القسط الشهري لا يتطابق مع الحساب الصحيح",
          });
        }

        // إنشاء العرض
        const result = await createOffer({
          requestId: input.requestId,
          officeId: office.id,
          monthlyInstallment: input.monthlyInstallment.toString(),
          installmentPeriod: input.installmentPeriod,
          interestRate: input.interestRate.toString(),
          totalAmount: offerDetails.totalAmount.toString(),
          totalInterest: offerDetails.totalInterest.toString(),
        });

        // إرسال إشعار للعميل
        const customer = await (await import("./db")).getCustomerByIdNumber(
          request.customerId.toString()
        );
        if (customer) {
          const user = await (await import("./db")).getUserById(customer.userId);
          if (user) {
            await createNotification({
              userId: user.id,
              type: "offer_received",
              title: "عرض تقسيط جديد",
              message: `تلقيت عرض تقسيط جديد من ${office.companyName} بقسط شهري ${input.monthlyInstallment} ريال`,
              relatedId: (result as any).insertId,
              relatedType: "offer",
            });
          }
        }

        // تحديث حالة الطلب إذا كان أول عرض
        if (request.status === "under_review") {
          await updateInstallmentRequestStatus(input.requestId, "offers_received");
        }

        // تسجيل النشاط
        await logActivity(ctx.user.id, "SUBMIT_OFFER", "offer", office.id, {
          requestId: input.requestId,
          monthlyInstallment: input.monthlyInstallment,
        });

        return {
          success: true,
          message: "تم إرسال العرض بنجاح",
          offerId: (result as any).insertId,
        };
      } catch (error) {
        console.error("Error submitting offer:", error);
        throw error;
      }
    }),

  /**
   * الحصول على جميع طلبات العميل
   */
  getCustomerRequests: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "customer") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "فقط العملاء يمكنهم عرض طلباتهم",
      });
    }

    try {
      const db = await getDb();
      if (!db) return [];

      const customer = await getCustomerByUserId(ctx.user.id);
      if (!customer) return [];

      // الحصول على جميع طلبات العميل
      const result = await db
        .select()
        .from(installmentRequests)
        .where(eq(installmentRequests.customerId, customer.id));

      return result;
    } catch (error) {
      console.error("Error getting customer requests:", error);
      throw error;
    }
  }),

  /**
   * الحصول على طلبات المكتب مع تفاصيل الطلب
   */
  getOfficeRequests: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "office") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "فقط مكاتب التقسيط يمكنها عرض الطلبات",
      });
    }

    try {
      const db = await getDb();
      if (!db) return [];

      const office = await getOfficeByUserId(ctx.user.id);
      if (!office) return [];

      // الحصول على الطلبات الموزعة على هذا المكتب
      const distributions = await db
        .select()
        .from(requestDistribution)
        .where(eq(requestDistribution.officeId, office.id));

      // إرجاع البيانات مع تفاصيل الطلب
      const enrichedRequests = await Promise.all(
        distributions.map(async (dist) => {
          const request = await getInstallmentRequestById(dist.requestId);
          return {
            ...dist,
            request,
          };
        })
      );

      return enrichedRequests;
    } catch (error) {
      console.error("Error getting office requests:", error);
      throw error;
    }
  }),
});
