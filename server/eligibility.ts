/**
 * نظام تحليل أهلية العميل
 * يقيم أهلية العميل للتمويل بناءً على الراتب والالتزامات والبيانات التاريخية
 */

interface EligibilityInput {
  salary: number;
  obligations: number;
  previousLoans: number;
  totalPreviousFinancing: number;
  loanAmount: number;
  requestedPeriod: number;
}

interface EligibilityResult {
  isEligible: boolean;
  score: number;
  reason: string;
  maxLoanAmount: number;
  maxMonthlyInstallment: number;
  riskLevel: "low" | "medium" | "high";
}

/**
 * حساب نسبة الدين إلى الدخل
 * النسبة المقبولة: أقل من 50%
 */
function calculateDebtToIncomeRatio(salary: number, obligations: number): number {
  if (salary === 0) return 100;
  return (obligations / salary) * 100;
}

/**
 * حساب الدخل المتاح للتقسيط
 * الدخل المتاح = الراتب - الالتزامات - هامش أمان (10% من الراتب)
 */
function calculateAvailableIncome(salary: number, obligations: number): number {
  const safetyMargin = salary * 0.1; // 10% من الراتب
  return Math.max(0, salary - obligations - safetyMargin);
}

/**
 * حساب أقصى قسط شهري مقبول
 * أقصى قسط = الدخل المتاح × 30% (نسبة آمنة للتقسيط)
 */
function calculateMaxMonthlyInstallment(availableIncome: number): number {
  return availableIncome * 0.3;
}

/**
 * حساب أقصى مبلغ تمويل ممكن
 * بناءً على أقصى قسط شهري والفترة المطلوبة
 */
function calculateMaxLoanAmount(maxMonthlyInstallment: number, period: number, interestRate: number = 0): number {
  // حساب بسيط: المبلغ = القسط الشهري × الفترة
  // في الواقع، يجب حساب الفائدة المركبة
  const monthlyRate = interestRate / 100 / 12;
  if (monthlyRate === 0) {
    return maxMonthlyInstallment * period;
  }

  // صيغة حساب القيمة الحالية
  const pv = maxMonthlyInstallment * ((1 - Math.pow(1 + monthlyRate, -period)) / monthlyRate);
  return pv;
}

/**
 * حساب درجة الأهلية
 * تأخذ في الاعتبار: نسبة الدين، التاريخ الائتماني، حجم الطلب
 */
function calculateEligibilityScore(
  debtToIncomeRatio: number,
  previousLoans: number,
  totalPreviousFinancing: number,
  requestedAmount: number,
  maxLoanAmount: number
): number {
  let score = 100;

  // تقليل النقاط بناءً على نسبة الدين
  if (debtToIncomeRatio > 50) {
    score -= (debtToIncomeRatio - 50) * 0.5; // كل 1% فوق 50% = -0.5 نقطة
  } else if (debtToIncomeRatio > 30) {
    score -= (debtToIncomeRatio - 30) * 0.2; // كل 1% بين 30-50% = -0.2 نقطة
  } else {
    score += 10; // مكافأة للنسب المنخفضة
  }

  // تقليل النقاط بناءً على عدد القروض السابقة
  if (previousLoans > 5) {
    score -= 20;
  } else if (previousLoans > 3) {
    score -= 10;
  } else if (previousLoans > 0) {
    score -= 5;
  } else {
    score += 5; // مكافأة للعملاء الجدد
  }

  // تقليل النقاط إذا كان الطلب أكبر من الحد الأقصى
  if (requestedAmount > maxLoanAmount) {
    const excess = ((requestedAmount - maxLoanAmount) / maxLoanAmount) * 100;
    score -= Math.min(excess * 0.5, 30); // تقليل بحد أقصى 30 نقطة
  }

  // تقليل النقاط بناءً على إجمالي التمويل السابق
  if (totalPreviousFinancing > 0) {
    if (totalPreviousFinancing > requestedAmount * 3) {
      score -= 15;
    } else if (totalPreviousFinancing > requestedAmount) {
      score -= 5;
    }
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * تحديد مستوى المخاطر
 */
function determineRiskLevel(score: number, debtToIncomeRatio: number): "low" | "medium" | "high" {
  if (score >= 75 && debtToIncomeRatio <= 30) {
    return "low";
  } else if (score >= 50 && debtToIncomeRatio <= 50) {
    return "medium";
  } else {
    return "high";
  }
}

/**
 * تقييم أهلية العميل الشامل
 */
export function evaluateEligibility(input: EligibilityInput): EligibilityResult {
  const debtToIncomeRatio = calculateDebtToIncomeRatio(input.salary, input.obligations);
  const availableIncome = calculateAvailableIncome(input.salary, input.obligations);
  const maxMonthlyInstallment = calculateMaxMonthlyInstallment(availableIncome);
  const maxLoanAmount = calculateMaxLoanAmount(maxMonthlyInstallment, input.requestedPeriod, 5); // افتراض 5% فائدة

  const score = calculateEligibilityScore(
    debtToIncomeRatio,
    input.previousLoans,
    input.totalPreviousFinancing,
    input.loanAmount,
    maxLoanAmount
  );

  const riskLevel = determineRiskLevel(score, debtToIncomeRatio);

  // معايير الأهلية
  const isEligible = score >= 50 && debtToIncomeRatio <= 60 && input.loanAmount <= maxLoanAmount;

  let reason = "";
  if (!isEligible) {
    if (debtToIncomeRatio > 60) {
      reason = "نسبة الدين إلى الدخل عالية جداً";
    } else if (input.loanAmount > maxLoanAmount) {
      reason = "المبلغ المطلوب يتجاوز الحد الأقصى المسموح";
    } else if (score < 50) {
      reason = "درجة الأهلية منخفضة جداً";
    }
  } else {
    reason = "العميل مؤهل للتمويل";
  }

  return {
    isEligible,
    score: Math.round(score * 100) / 100,
    reason,
    maxLoanAmount: Math.round(maxLoanAmount),
    maxMonthlyInstallment: Math.round(maxMonthlyInstallment),
    riskLevel,
  };
}

/**
 * حساب تفاصيل العرض
 */
export interface OfferDetails {
  monthlyInstallment: number;
  totalAmount: number;
  totalInterest: number;
  effectiveInterestRate: number;
}

/**
 * حساب تفاصيل العرض بناءً على المبلغ والفترة والفائدة
 */
export function calculateOfferDetails(
  loanAmount: number,
  period: number,
  annualInterestRate: number
): OfferDetails {
  const monthlyRate = annualInterestRate / 100 / 12;

  let monthlyInstallment: number;
  let totalInterest: number;

  if (monthlyRate === 0) {
    monthlyInstallment = loanAmount / period;
    totalInterest = 0;
  } else {
    // صيغة حساب القسط الشهري
    monthlyInstallment =
      (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, period)) /
      (Math.pow(1 + monthlyRate, period) - 1);
    totalInterest = monthlyInstallment * period - loanAmount;
  }

  const totalAmount = loanAmount + totalInterest;

  return {
    monthlyInstallment: Math.round(monthlyInstallment * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    effectiveInterestRate: annualInterestRate,
  };
}

/**
 * ترتيب العروض حسب الأفضلية
 * المعايير: القسط الشهري الأقل، ثم الفائدة الأقل، ثم المدة الأقصر
 */
export function rankOffers(
  offers: Array<{
    id: number;
    monthlyInstallment: number;
    interestRate: number;
    installmentPeriod: number;
    totalAmount: number;
  }>
): number[] {
  return offers
    .map((offer, index) => ({
      ...offer,
      originalIndex: index,
      score:
        offer.monthlyInstallment * 0.5 +
        offer.interestRate * 10 +
        offer.installmentPeriod * 0.1,
    }))
    .sort((a, b) => a.score - b.score)
    .map((offer) => offer.id);
}
