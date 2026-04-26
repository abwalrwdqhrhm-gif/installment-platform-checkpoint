import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { users, customers, offices } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import type { TrpcContext } from "./_core/context";

export const authRouter = router({
  // تسجيل عميل جديد
  registerCustomer: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(2),
        idNumber: z.string().min(10),
        salary: z.string(),
        obligations: z.string(),
        password: z.string().min(6),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        // التحقق من عدم وجود بريد مسجل
        const existingUser = await db
          .select()
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);

        if (existingUser.length > 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "البريد الإلكتروني مسجل بالفعل",
          });
        }

        // إنشاء مستخدم جديد
        const openId = `customer_${Date.now()}`;
        const userResult = await db.insert(users).values({
          openId: openId,
          email: input.email,
          name: input.name,
          role: "customer",
          loginMethod: "email",
        });

        const userId = userResult[0].insertId as number;

        // إنشاء بيانات العميل
        await db.insert(customers).values({
          userId: userId,
          idNumber: input.idNumber,
          salary: input.salary,
          obligations: input.obligations,
        });

        return {
          success: true,
          message: "تم إنشاء الحساب بنجاح",
          userId: userId,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "حدث خطأ أثناء التسجيل",
        });
      }
    }),

  // تسجيل مكتب تقسيط جديد
  registerOffice: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        companyName: z.string().min(2),
        commercialRegistration: z.string().min(5),
        address: z.string().min(5),
        phone: z.string().min(9),
        password: z.string().min(6),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        // التحقق من عدم وجود بريد مسجل
        const existingUser = await db
          .select()
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);

        if (existingUser.length > 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "البريد الإلكتروني مسجل بالفعل",
          });
        }

        // التحقق من عدم وجود سجل تجاري مسجل
        const existingOffice = await db
          .select()
          .from(offices)
          .where(eq(offices.commercialRegistration, input.commercialRegistration))
          .limit(1);

        if (existingOffice.length > 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "السجل التجاري مسجل بالفعل",
          });
        }

        // إنشاء مستخدم جديد
        const openId = `office_${Date.now()}`;
        const userResult = await db.insert(users).values({
          openId: openId,
          email: input.email,
          name: input.companyName,
          phone: input.phone,
          role: "office",
          loginMethod: "email",
        });

        const userId = userResult[0].insertId as number;

        // إنشاء بيانات المكتب
        await db.insert(offices).values({
          userId: userId,
          companyName: input.companyName,
          commercialRegistration: input.commercialRegistration,
          email: input.email,
          phone: input.phone,
          address: input.address,
          status: "pending", // في انتظار الموافقة من الأدمن
        });

        return {
          success: true,
          message: "تم إرسال طلب التسجيل بنجاح. سيتم التحقق من البيانات قريباً",
          userId: userId,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "حدث خطأ أثناء التسجيل",
        });
      }
    }),

  // دخول المستخدم
  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        // البحث عن المستخدم
        const user = await db
          .select()
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);

        if (user.length === 0) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "البريد الإلكتروني غير مسجل",
          });
        }

        const foundUser = user[0];

        // التحقق من حالة المكتب إن كان
        if (foundUser.role === "office") {
          const office = await db
            .select()
            .from(offices)
            .where(eq(offices.userId, foundUser.id))
            .limit(1);

          if (office.length > 0 && office[0].status !== "approved") {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: "شكراً لتسجيلك معنا! حسابك قيد المراجعة من فريق الإدارة. سيتم التواصل معك قريباً على البريد الإلكتروني المسجل.",
            });
          }
        }

        // إنشاء جلسة مصادقة
        const { sdk } = await import("./_core/sdk");
        const { COOKIE_NAME } = await import("@shared/const");
        const { getSessionCookieOptions } = await import("./_core/cookies");
        
        const sessionToken = await sdk.createSessionToken(foundUser.openId, {
          name: foundUser.name || "",
        });
        
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, cookieOptions);

        return {
          success: true,
          message: "تم الدخول بنجاح",
          user: {
            id: foundUser.id,
            email: foundUser.email,
            name: foundUser.name,
            role: foundUser.role,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "حدث خطأ أثناء الدخول",
        });
      }
    }),

  // الحصول على بيانات المستخدم الحالي
  getCurrentUser: protectedProcedure.query(async ({ ctx }) => {
    return ctx.user;
  }),

  // الخروج
  logout: publicProcedure.mutation(async ({ ctx }) => {
    const { COOKIE_NAME } = await import("@shared/const");
    const { getSessionCookieOptions } = await import("./_core/cookies");
    
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    
    return { success: true, message: "تم الخروج بنجاح" };
  }),

  // الحصول على بيانات المستخدم الحالي (alias for getCurrentUser)
  me: protectedProcedure.query(async ({ ctx }) => {
    return ctx.user;
  }),

  // تسجيل أدمن جديد
  registerAdmin: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(2),
        password: z.string().min(6),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        // التحقق من عدم وجود بريد مسجل
        const existingUser = await db
          .select()
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);

        if (existingUser.length > 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "البريد الإلكتروني مسجل بالفعل",
          });
        }

        // إنشاء مستخدم أدمن جديد
        const openId = `admin_${Date.now()}`;
        const userResult = await db.insert(users).values({
          openId: openId,
          email: input.email,
          name: input.name,
          role: "admin",
          loginMethod: "email",
        });

        return {
          success: true,
          message: "تم إنشاء حساب الأدمن بنجاح",
          userId: userResult[0].insertId,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "حدث خطأ أثناء إنشاء حساب الأدمن",
        });
      }
    }),
});
