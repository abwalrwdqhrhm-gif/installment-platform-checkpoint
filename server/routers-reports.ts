/**
 * إجراءات نظام التقارير والاستعلامات والفواتير
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "./_core/trpc";
import {
  getCustomerByIdNumber,
  getCustomerByUserId,
  getOfficeByUserId,
  createInquiry,
  getInquiryById,
  createInvoice,
  getInvoiceById,
  createReport,
  getReportById,
  createNotification,
  logActivity,
  updateInquiryStatus,
  updateInvoiceStatus,
  getDb,
} from "./db";
import { eq, and } from "drizzle-orm";
import {
  installmentRequests,
  offers,
  customers,
  offices,
  reports as reportsTable,
} from "../drizzle/schema";

export const reportsRouter = router({
  /**
   * الحصول على تقرير شامل للعميل برقم الهوية
   * يعرض جميع تعاملات العميل مع المكاتب
   */
  getCustomerReport: protectedProcedure
    .input(z.object({ idNumber: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const customer = await getCustomerByIdNumber(input.idNumber);
        if (!customer) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "لم يتم العثور على بيانات العميل",
          });
        }

        // الحصول على جميع طلبات العميل
        const customerRequests = await db
          .select()
          .from(installmentRequests)
          .where(eq(installmentRequests.customerId, customer.id));

        // الحصول على جميع العروض المقبولة
        const acceptedOffers = await db
          .select()
          .from(offers)
          .where(and(eq(offers.status, "accepted")));

        // جمع بيانات التقرير
        const reportData = {
          customer: {
            id: customer.id,
            idNumber: customer.idNumber,
            salary: customer.salary,
            obligations: customer.obligations,
          },
          totalContracts: customerRequests.length,
          totalPreviousFinancing: parseFloat(customer.totalPreviousFinancing?.toString() || "0"),
          totalCurrentFinancing: parseFloat(customer.totalCurrentFinancing?.toString() || "0"),
          totalFinancing:
            parseFloat(customer.totalPreviousFinancing?.toString() || "0") +
            parseFloat(customer.totalCurrentFinancing?.toString() || "0"),
          requests: customerRequests.map((req) => ({
            id: req.id,
            requestNumber: req.requestNumber,
            loanAmount: req.loanAmount,
            requestedPeriod: req.requestedPeriod,
            status: req.status,
            createdAt: req.createdAt,
          })),
          complianceStatus:
            parseFloat(customer.obligations?.toString() || "0") <
            parseFloat(customer.salary?.toString() || "1") * 0.5
              ? "compliant"
              : "non_compliant",
        };

        return {
          success: true,
          report: reportData,
        };
      } catch (error) {
        console.error("Error getting customer report:", error);
        throw error;
      }
    }),

  /**
   * إنشاء استعلام مدفوع من قبل مكتب التقسيط
   */
  createInquiry: protectedProcedure
    .input(
      z.object({
        idNumber: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "office") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "فقط مكاتب التقسيط يمكنها طلب الاستعلامات",
        });
      }

      try {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const office = await getOfficeByUserId(ctx.user.id);
        if (!office) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "لم يتم العثور على بيانات المكتب",
          });
        }

        const customer = await getCustomerByIdNumber(input.idNumber);

        // إنشاء استعلام
        const result = await createInquiry({
          officeId: office.id,
          customerId: customer?.id || null,
          idNumber: input.idNumber,
          status: customer ? "data_found" : "data_not_found",
          dataFound: !!customer,
        });

        const inquiryId = (result as any).insertId;

        // إذا تم العثور على البيانات، إنشاء فاتورة
        if (customer) {
          // حساب رسوم الاستعلام (مثال: 50 ريال)
          const inquiryFee = 50;
          const tax = inquiryFee * 0.15; // 15% ضريبة
          const totalAmount = inquiryFee + tax;

          const invoiceResult = await createInvoice({
            inquiryId,
            officeId: office.id,
            customerId: customer.id,
            amount: inquiryFee.toString(),
            inquiryFee: inquiryFee.toString(),
            tax: tax.toString(),
            totalAmount: totalAmount.toString(),
            paymentStatus: "pending",
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 أيام
          });

          const invoiceId = (invoiceResult as any).insertId;

          // تحديث الاستعلام بـ ID الفاتورة
          await db
            .update((await import("../drizzle/schema")).inquiries)
            .set({ invoiceId })
            .where(eq((await import("../drizzle/schema")).inquiries.id, inquiryId));

          // تحديث حالة الاستعلام
          await updateInquiryStatus(inquiryId, "invoice_created");

          // إرسال إشعار للمكتب
          await createNotification({
            userId: ctx.user.id,
            type: "inquiry_completed",
            title: "تم إنشاء فاتورة الاستعلام",
            message: `تم إنشاء فاتورة استعلام برقم ${inquiryId}. المبلغ المستحق: ${totalAmount} ريال`,
            relatedId: inquiryId,
            relatedType: "inquiry",
          });

          return {
            success: true,
            message: "تم العثور على البيانات وإنشاء الفاتورة",
            inquiryId,
            invoiceId,
            invoiceAmount: totalAmount,
          };
        } else {
          // إرسال إشعار بعدم وجود البيانات
          await createNotification({
            userId: ctx.user.id,
            type: "inquiry_completed",
            title: "لم يتم العثور على البيانات",
            message: `لم يتم العثور على بيانات للعميل برقم الهوية ${input.idNumber}`,
            relatedId: inquiryId,
            relatedType: "inquiry",
          });

          return {
            success: true,
            message: "لم يتم العثور على بيانات للعميل",
            inquiryId,
            dataFound: false,
          };
        }
      } catch (error) {
        console.error("Error creating inquiry:", error);
        throw error;
      }
    }),

  /**
   * الحصول على تفاصيل الاستعلام
   */
  getInquiry: protectedProcedure
    .input(z.object({ inquiryId: z.number() }))
    .query(async ({ ctx, input }) => {
      try {
        const inquiry = await getInquiryById(input.inquiryId);
        if (!inquiry) {
          throw new TRPCError({ code: "NOT_FOUND", message: "الاستعلام غير موجود" });
        }

        // التحقق من الصلاحيات
        if (ctx.user.role === "office") {
          const office = await getOfficeByUserId(ctx.user.id);
          if (!office || office.id !== inquiry.officeId) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }

        return inquiry;
      } catch (error) {
        console.error("Error getting inquiry:", error);
        throw error;
      }
    }),

  /**
   * الحصول على الفاتورة
   */
  getInvoice: protectedProcedure
    .input(z.object({ invoiceId: z.number() }))
    .query(async ({ ctx, input }) => {
      try {
        const invoice = await getInvoiceById(input.invoiceId);
        if (!invoice) {
          throw new TRPCError({ code: "NOT_FOUND", message: "الفاتورة غير موجودة" });
        }

        return invoice;
      } catch (error) {
        console.error("Error getting invoice:", error);
        throw error;
      }
    }),

  /**
   * تسجيل دفع الفاتورة
   */
  recordPayment: protectedProcedure
    .input(
      z.object({
        invoiceId: z.number(),
        paymentMethod: z.enum(["bank_transfer", "credit_card", "debit_card", "cash"]),
        transactionId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const invoice = await getInvoiceById(input.invoiceId);
        if (!invoice) {
          throw new TRPCError({ code: "NOT_FOUND", message: "الفاتورة غير موجودة" });
        }

        // تحديث حالة الفاتورة
        await updateInvoiceStatus(input.invoiceId, "paid");

        // تحديث الاستعلام
        if (invoice.inquiryId) {
          await updateInquiryStatus(invoice.inquiryId, "paid");

          // الحصول على بيانات الاستعلام
          const inquiry = await getInquiryById(invoice.inquiryId);
          if (inquiry && inquiry.customerId) {
            // إنشاء التقرير
            const customer = await (await import("./db")).getCustomerByIdNumber(inquiry.idNumber);
            if (customer) {
              const reportResult = await createReport({
                customerId: customer.id,
                reportType: "inquiry",
                totalContracts: 0,
                totalPreviousFinancing: "0",
                totalCurrentFinancing: "0",
                totalFinancing: "0",
                complianceStatus: "pending",
              });

              const reportId = (reportResult as any).insertId;

              // تحديث الاستعلام بـ ID التقرير
              await db
                .update((await import("../drizzle/schema")).inquiries)
                .set({ reportId })
                .where(eq((await import("../drizzle/schema")).inquiries.id, inquiry.id));

              // تحديث حالة الاستعلام
              await updateInquiryStatus(inquiry.id, "report_issued");

              // إرسال إشعار
              await createNotification({
                userId: ctx.user.id,
                type: "report_issued",
                title: "تم إصدار التقرير",
                message: `تم إصدار التقرير بنجاح. رقم التقرير: ${reportId}`,
                relatedId: reportId,
                relatedType: "report",
              });
            }
          }
        }

        // تسجيل النشاط
        await logActivity(ctx.user.id, "RECORD_PAYMENT", "invoice", input.invoiceId, {
          paymentMethod: input.paymentMethod,
          transactionId: input.transactionId,
        });

        return {
          success: true,
          message: "تم تسجيل الدفع بنجاح وإصدار التقرير",
        };
      } catch (error) {
        console.error("Error recording payment:", error);
        throw error;
      }
    }),

  /**
   * الحصول على التقرير
   */
  getReport: protectedProcedure
    .input(z.object({ reportId: z.number() }))
    .query(async ({ ctx, input }) => {
      try {
        const report = await getReportById(input.reportId);
        if (!report) {
          throw new TRPCError({ code: "NOT_FOUND", message: "التقرير غير موجود" });
        }

        return report;
      } catch (error) {
        console.error("Error getting report:", error);
        throw error;
      }
    }),

  /**
   * الحصول على استعلامات المكتب
   */
  getOfficeInquiries: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "office") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "فقط مكاتب التقسيط يمكنها عرض الاستعلامات",
      });
    }

    try {
      const db = await getDb();
      if (!db) return [];

      const office = await getOfficeByUserId(ctx.user.id);
      if (!office) return [];

      const result = await db
        .select()
        .from((await import("../drizzle/schema")).inquiries)
        .where(eq((await import("../drizzle/schema")).inquiries.officeId, office.id));

      return result;
    } catch (error) {
      console.error("Error getting office inquiries:", error);
      throw error;
    }
  }),

  /**
   * الحصول على فواتير المكتب
   */
  getOfficeInvoices: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "office") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "فقط مكاتب التقسيط يمكنها عرض الفواتير",
      });
    }

    try {
      const db = await getDb();
      if (!db) return [];

      const office = await getOfficeByUserId(ctx.user.id);
      if (!office) return [];

      const result = await db
        .select()
        .from((await import("../drizzle/schema")).invoices)
        .where(eq((await import("../drizzle/schema")).invoices.officeId, office.id));

      return result;
    } catch (error) {
      console.error("Error getting office invoices:", error);
      throw error;
    }
  }),

  /**
   * الحصول على تقارير العميل
   */
  getCustomerReports: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "customer") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "فقط العملاء يمكنهم عرض تقاريرهم",
      });
    }

    try {
      const db = await getDb();
      if (!db) return [];

      const customer = await getCustomerByUserId(ctx.user.id);
      if (!customer) return [];

      const result = await db
        .select()
        .from(reportsTable)
        .where(eq(reportsTable.customerId, customer.id));

      return result;
    } catch (error) {
      console.error("Error getting customer reports:", error);
      throw error;
    }
  }),
});
