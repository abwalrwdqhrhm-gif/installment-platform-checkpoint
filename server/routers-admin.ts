import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { getAllBranches, createBranch, updateBranch, deleteBranch, getBranchById, SAUDI_PROVINCES } from "./branches";
import { getDb, createNotification } from "./db";
import { users, customers, offices, installmentRequests, offers } from "../drizzle/schema";
import { eq, and, or } from "drizzle-orm";

export const adminRouter = router({
  /**
   * الحصول على جميع الفروع
   */
  getAllBranches: adminProcedure.query(async () => {
    const branches = await getAllBranches();
    return {
      success: true,
      branches,
      provinces: SAUDI_PROVINCES,
    };
  }),

  /**
   * إنشاء فرع جديد
   */
  createBranch: adminProcedure
    .input(
      z.object({
        name: z.string().min(3, "اسم الفرع مطلوب"),
        province: z.string().min(1, "المحافظة مطلوبة"),
        city: z.string().min(1, "المدينة مطلوبة"),
        address: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        manager: z.string().optional(),
        managerPhone: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const branch = await createBranch(input);
      if (!branch) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "فشل في إنشاء الفرع",
        });
      }
      return {
        success: true,
        message: "تم إنشاء الفرع بنجاح",
        branch,
      };
    }),

  /**
   * تحديث فرع
   */
  updateBranch: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        province: z.string().optional(),
        city: z.string().optional(),
        address: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        manager: z.string().optional(),
        managerPhone: z.string().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      const branch = await updateBranch(id, data);
      if (!branch) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "الفرع غير موجود",
        });
      }
      return {
        success: true,
        message: "تم تحديث الفرع بنجاح",
        branch,
      };
    }),

  /**
   * حذف فرع
   */
  deleteBranch: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const success = await deleteBranch(input.id);
      if (!success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "فشل في حذف الفرع",
        });
      }
      return {
        success: true,
        message: "تم حذف الفرع بنجاح",
      };
    }),

  /**
   * الحصول على إحصائيات الأدمن
   */
  getAdminStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "خطأ في الاتصال بقاعدة البيانات",
      });
    }

    try {
      // عدد العملاء
      const customerCount = await db.select().from(customers);
      
      // عدد المكاتب
      const officeCount = await db.select().from(offices);
      
      // عدد الطلبات
      const requestCount = await db.select().from(installmentRequests);
      
      // عدد العروض
      const offerCount = await db.select().from(offers);
      
      // عدد الفروع
      const branchCount = await getAllBranches();

      return {
        success: true,
        stats: {
          totalCustomers: customerCount.length,
          totalOffices: officeCount.length,
          totalRequests: requestCount.length,
          totalOffers: offerCount.length,
          totalBranches: branchCount.length,
          pendingOffices: officeCount.filter((o: any) => o.status === "pending").length,
          approvedOffices: officeCount.filter((o: any) => o.status === "approved").length,
          activeRequests: requestCount.filter((r: any) => r.status === "active").length,
          completedRequests: requestCount.filter((r: any) => r.status === "completed").length,
        },
      };
    } catch (error) {
      console.error("[Admin] Failed to get stats:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "فشل في جلب الإحصائيات",
      });
    }
  }),

  /**
   * الحصول على جميع العملاء
   */
  getAllCustomers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "خطأ في الاتصال بقاعدة البيانات",
      });
    }

    try {
      const customerList = await db.select().from(customers);
      return {
        success: true,
        customers: customerList,
      };
    } catch (error) {
      console.error("[Admin] Failed to get customers:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "فشل في جلب العملاء",
      });
    }
  }),

  /**
   * الحصول على جميع المكاتب
   */
  getAllOffices: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "خطأ في الاتصال بقاعدة البيانات",
      });
    }

    try {
      // الحصول على فقط المكاتب المعلقة (قيد المراجعة)
      const officeList = await db
        .select()
        .from(offices)
        .where(eq(offices.status, "pending"));
      return {
        success: true,
        offices: officeList,
      };
    } catch (error) {
      console.error("[Admin] Failed to get offices:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "فشل في جلب المكاتب",
      });
    }
  }),

  /**
   * الحصول على جميع الطلبات
   */
  getAllRequests: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "خطأ في الاتصال بقاعدة البيانات",
      });
    }

    try {
      const requestList = await db.select().from(installmentRequests);
      return {
        success: true,
        requests: requestList,
      };
    } catch (error) {
      console.error("[Admin] Failed to get requests:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "فشل في جلب الطلبات",
      });
    }
  }),

  /**
   * موافقة مكتب تقسيط
   */
  approveOffice: adminProcedure
    .input(z.object({ officeId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "خطأ في الاتصال بقاعدة البيانات",
        });
      }

      try {
        // تحديث حالة المكتب
        await db
          .update(offices)
          .set({ status: "approved", isActivated: true })
          .where(eq(offices.id, input.officeId));

        // الحصول على بيانات المكتب
        const officeData = await db
          .select()
          .from(offices)
          .where(eq(offices.id, input.officeId))
          .limit(1);

        const office = officeData[0];
        if (!office) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "المكتب غير موجود",
          });
        }

        // إعادة توزيع جميع الطلبات المؤهلة على المكتب الجديد
        const { requestDistribution, installmentRequests } = await import("../drizzle/schema");
        
        // الحصول على جميع الطلبات المؤهلة والنشطة
        const eligibleRequests = await db
          .select()
          .from(installmentRequests)
          .where(
            and(
              eq(installmentRequests.eligibilityStatus, "eligible"),
              or(
                eq(installmentRequests.status, "pending"),
                eq(installmentRequests.status, "under_review")
              )
            )
          );

        // إضافة الطلبات للمكتب الجديد (تجنب التكرار)
        for (const request of eligibleRequests) {
          // التحقق من عدم وجود توزيع سابق
          const existingDistribution = await db
            .select()
            .from(requestDistribution)
            .where(
              and(
                eq(requestDistribution.requestId, request.id),
                eq(requestDistribution.officeId, input.officeId)
              )
            )
            .limit(1);

          if (existingDistribution.length === 0) {
            // إضافة الطلب للمكتب
            await db.insert(requestDistribution).values({
              requestId: request.id,
              officeId: input.officeId,
              sentAt: new Date(),
            });

            // إرسال إشعار للمكتب
            await createNotification({
              userId: office.userId,
              type: "request_received",
              title: "طلب تقسيط جديد",
              message: `تم استقبال طلب تقسيط جديد بمبلغ ${request.loanAmount} ريال للمدة ${request.requestedPeriod} شهر`,
              relatedId: request.id,
              relatedType: "installmentRequest",
            });
          }
        }

        return {
          success: true,
          message: "تمت موافقة المكتب بنجاح وتم توزيع الطلبات عليه",
          redistributedCount: eligibleRequests.length,
        };
      } catch (error) {
        console.error("[Admin] Failed to approve office:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "فشل في موافقة المكتب",
        });
      }
    }),

  /**
   * رفض مكتب تقسيط
   */
  rejectOffice: adminProcedure
    .input(z.object({ officeId: z.number(), reason: z.string().optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "خطأ في الاتصال بقاعدة البيانات",
        });
      }

      try {
        await db
          .update(offices)
          .set({ status: "rejected", isActivated: false })
          .where(eq(offices.id, input.officeId));

        return {
          success: true,
          message: "تم رفض المكتب بنجاح",
        };
      } catch (error) {
        console.error("[Admin] Failed to reject office:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "فشل في رفض المكتب",
        });
      }
    }),

  /**
   * الحصول على جميع العروض
   */
  getAllOffers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "خطأ في الاتصال بقاعدة البيانات",
      });
    }

    try {
      const offerList = await db.select().from(offers);
      return {
        success: true,
        offers: offerList,
      };
    } catch (error) {
      console.error("[Admin] Failed to get offers:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "فشل في جلب العروض",
      });
    }
  }),
});
