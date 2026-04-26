import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { branches, Branch, InsertBranch } from "../drizzle/schema";
import { getDb } from "./db";

// قائمة المحافظات السعودية
export const SAUDI_PROVINCES = [
  { name: "الرياض", cities: ["الرياض", "الخرج", "الدلم", "الدوادمي", "المجمعة", "الزلفي"] },
  { name: "مكة المكرمة", cities: ["مكة", "جدة", "الطائف", "الليث", "رابغ"] },
  { name: "المدينة المنورة", cities: ["المدينة", "ينبع", "العلا", "بدر"] },
  { name: "الشرقية", cities: ["الدمام", "الخبر", "الظهران", "القطيف", "الجبيل", "الخفجي"] },
  { name: "عسير", cities: ["أبها", "خميس مشيط", "النماص", "بيشة"] },
  { name: "تبوك", cities: ["تبوك", "ضباء", "تيماء", "الوجه"] },
  { name: "حائل", cities: ["حائل", "بقعاء", "الغزالة"] },
  { name: "القصيم", cities: ["الرياض", "بريدة", "عنيزة", "الرس", "الخبراء"] },
  { name: "الجوف", cities: ["سكاكا", "دومة الجندل"] },
  { name: "نجران", cities: ["نجران", "شرورة", "يدمة"] },
  { name: "جازان", cities: ["جازان", "صبيا", "أبو عريش", "الدرب"] },
  { name: "الباحة", cities: ["الباحة", "المندق", "بلجرشي"] },
  { name: "الحدود الشمالية", cities: ["عرعر", "رفحاء", "طريف"] },
];

/**
 * إنشاء فرع جديد
 */
export async function createBranch(branchData: InsertBranch): Promise<Branch | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db.insert(branches).values(branchData);
    const newBranch = await db
      .select()
      .from(branches)
      .where(eq(branches.id, result[0].insertId))
      .limit(1);
    return newBranch[0] || null;
  } catch (error) {
    console.error("[Database] Failed to create branch:", error);
    return null;
  }
}

/**
 * الحصول على جميع الفروع
 */
export async function getAllBranches(): Promise<Branch[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db.select().from(branches);
  } catch (error) {
    console.error("[Database] Failed to get branches:", error);
    return [];
  }
}

/**
 * الحصول على الفروع حسب المحافظة
 */
export async function getBranchesByProvince(province: string): Promise<Branch[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db.select().from(branches).where(eq(branches.province, province));
  } catch (error) {
    console.error("[Database] Failed to get branches by province:", error);
    return [];
  }
}

/**
 * الحصول على فرع محدد
 */
export async function getBranchById(id: number): Promise<Branch | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db.select().from(branches).where(eq(branches.id, id)).limit(1);
    return result[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get branch:", error);
    return null;
  }
}

/**
 * تحديث فرع
 */
export async function updateBranch(id: number, branchData: Partial<InsertBranch>): Promise<Branch | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    await db.update(branches).set(branchData).where(eq(branches.id, id));
    return await getBranchById(id);
  } catch (error) {
    console.error("[Database] Failed to update branch:", error);
    return null;
  }
}

/**
 * حذف فرع
 */
export async function deleteBranch(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    await db.delete(branches).where(eq(branches.id, id));
    return true;
  } catch (error) {
    console.error("[Database] Failed to delete branch:", error);
    return false;
  }
}

/**
 * تفعيل/تعطيل فرع
 */
export async function toggleBranchStatus(id: number, isActive: boolean): Promise<Branch | null> {
  return await updateBranch(id, { isActive });
}
