import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, Users, Building2, Loader2, Shield } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Register() {
  const [, setLocation] = useLocation();
  const [userType, setUserType] = useState<"customer" | "office" | "admin" | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Mutations
  const registerCustomerMutation = trpc.auth.registerCustomer.useMutation();
  const registerOfficeMutation = trpc.auth.registerOffice.useMutation();
  const registerAdminMutation = trpc.auth.registerAdmin.useMutation();

  // Customer Form State
  const [customerForm, setCustomerForm] = useState({
    email: "",
    name: "",
    idNumber: "",
    salary: "",
    obligations: "",
    password: "",
  });

  // Office Form State
  const [officeForm, setOfficeForm] = useState({
    email: "",
    companyName: "",
    commercialRegistration: "",
    address: "",
    phone: "",
    password: "",
  });

  // Admin Form State
  const [adminForm, setAdminForm] = useState({
    email: "",
    name: "",
    password: "",
  });

  const handleRegisterCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customerForm.email || !customerForm.name || !customerForm.idNumber || !customerForm.salary || !customerForm.password) {
      toast.error("الرجاء ملء جميع الحقول المطلوبة");
      return;
    }

    setIsLoading(true);
    try {
      const result = await registerCustomerMutation.mutateAsync({
        email: customerForm.email,
        name: customerForm.name,
        idNumber: customerForm.idNumber,
        salary: customerForm.salary,
        obligations: customerForm.obligations || "0",
        password: customerForm.password,
      });

      if (result.success) {
        toast.success(result.message);
        setTimeout(() => setLocation("/login"), 1500);
      }
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ أثناء التسجيل");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!officeForm.email || !officeForm.companyName || !officeForm.commercialRegistration || !officeForm.phone || !officeForm.address || !officeForm.password) {
      toast.error("الرجاء ملء جميع الحقول المطلوبة");
      return;
    }

    setIsLoading(true);
    try {
      const result = await registerOfficeMutation.mutateAsync({
        email: officeForm.email,
        companyName: officeForm.companyName,
        commercialRegistration: officeForm.commercialRegistration,
        address: officeForm.address,
        phone: officeForm.phone,
        password: officeForm.password,
      });

      if (result.success) {
        toast.success(result.message);
        setTimeout(() => setLocation("/login"), 1500);
      }
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ أثناء التسجيل");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!adminForm.email || !adminForm.name || !adminForm.password) {
      toast.error("الرجاء ملء جميع الحقول المطلوبة");
      return;
    }

    setIsLoading(true);
    try {
      const result = await registerAdminMutation.mutateAsync({
        email: adminForm.email,
        name: adminForm.name,
        password: adminForm.password,
      });

      if (result.success) {
        toast.success(result.message);
        setTimeout(() => setLocation("/login"), 1500);
      }
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ أثناء التسجيل");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-block w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg mb-4">
            <span className="text-white font-bold text-2xl">فزعه</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">فزعه</h1>
          <p className="text-gray-600 mt-2">منصة التقسيط الذكية</p>
        </div>

        {!userType ? (
          // User Type Selection
          <Card className="border-0 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-2xl text-center text-gray-900">
                إنشاء حساب جديد
              </CardTitle>
              <p className="text-center text-gray-600 text-sm mt-2">
                اختر نوع الحساب الذي تريد إنشاءه
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                {/* Customer Option */}
                <button
                  onClick={() => setUserType("customer")}
                  className="group"
                >
                  <Card className="border-2 border-gray-200 hover:border-blue-500 transition-all cursor-pointer h-full hover:shadow-lg">
                    <CardContent className="pt-8 pb-8">
                      <div className="flex flex-col items-center text-center space-y-4">
                        <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center group-hover:bg-blue-200 transition">
                          <Users className="w-8 h-8 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">
                            عميل
                          </h3>
                          <p className="text-gray-600 text-sm mt-2">
                            أنا أبحث عن تقسيط
                          </p>
                        </div>
                        <ul className="text-sm text-gray-600 space-y-2 mt-4">
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
                            تقديم طلب تقسيط
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
                            استقبال عروض
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
                            اختيار أفضل عرض
                          </li>
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                </button>

                {/* Office Option */}
                <button
                  onClick={() => setUserType("office")}
                  className="group"
                >
                  <Card className="border-2 border-gray-200 hover:border-green-500 transition-all cursor-pointer h-full hover:shadow-lg">
                    <CardContent className="pt-8 pb-8">
                      <div className="flex flex-col items-center text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center group-hover:bg-green-200 transition">
                          <Building2 className="w-8 h-8 text-green-600" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">
                            مكتب تقسيط
                          </h3>
                          <p className="text-gray-600 text-sm mt-2">
                            أنا أقدم خدمات تقسيط
                          </p>
                        </div>
                        <ul className="text-sm text-gray-600 space-y-2 mt-4">
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-green-600 rounded-full"></span>
                            استقبال الطلبات
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-green-600 rounded-full"></span>
                            إرسال العروض
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-green-600 rounded-full"></span>
                            إدارة العمليات
                          </li>
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                </button>

                {/* Admin Option */}
                <button
                  onClick={() => setUserType("admin")}
                  className="group"
                >
                  <Card className="border-2 border-gray-200 hover:border-purple-500 transition-all cursor-pointer h-full hover:shadow-lg">
                    <CardContent className="pt-8 pb-8">
                      <div className="flex flex-col items-center text-center space-y-4">
                        <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center group-hover:bg-purple-200 transition">
                          <Shield className="w-8 h-8 text-purple-600" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">
                            أدمن
                          </h3>
                          <p className="text-gray-600 text-sm mt-2">
                            أنا مسؤول النظام
                          </p>
                        </div>
                        <ul className="text-sm text-gray-600 space-y-2 mt-4">
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-purple-600 rounded-full"></span>
                            إدارة المكاتب
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-purple-600 rounded-full"></span>
                            مراقبة الطلبات
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-purple-600 rounded-full"></span>
                            إدارة الفروع
                          </li>
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                </button>
              </div>

              {/* Back to Login */}
              <div className="text-center mt-8">
                <p className="text-gray-600 text-sm">
                  لديك حساب بالفعل؟{" "}
                  <button
                    onClick={() => setLocation("/login")}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    تسجيل دخول
                  </button>
                </p>
              </div>
            </CardContent>
          </Card>
        ) : userType === "customer" ? (
          // Customer Registration
          <Card className="border-0 shadow-2xl">
            <CardHeader>
              <div className="flex items-center gap-2 mb-4">
                <button
                  onClick={() => setUserType(null)}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <CardTitle className="text-2xl text-gray-900">
                  تسجيل عميل جديد
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegisterCustomer} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      الاسم الكامل
                    </label>
                    <input
                      type="text"
                      placeholder="أحمد محمد"
                      value={customerForm.name}
                      onChange={(e) => setCustomerForm({...customerForm, name: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      البريد الإلكتروني
                    </label>
                    <input
                      type="email"
                      placeholder="example@email.com"
                      value={customerForm.email}
                      onChange={(e) => setCustomerForm({...customerForm, email: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      رقم الهوية
                    </label>
                    <input
                      type="text"
                      placeholder="1234567890"
                      value={customerForm.idNumber}
                      onChange={(e) => setCustomerForm({...customerForm, idNumber: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      الراتب الشهري (ريال)
                    </label>
                    <input
                      type="number"
                      placeholder="5000"
                      value={customerForm.salary}
                      onChange={(e) => setCustomerForm({...customerForm, salary: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الالتزامات الشهرية (ريال)
                  </label>
                  <input
                    type="number"
                    placeholder="1000"
                    value={customerForm.obligations}
                    onChange={(e) => setCustomerForm({...customerForm, obligations: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    كلمة المرور
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={customerForm.password}
                    onChange={(e) => setCustomerForm({...customerForm, password: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input type="checkbox" id="terms" className="w-4 h-4 rounded border-gray-300" />
                  <label htmlFor="terms" className="text-sm text-gray-600">
                    أوافق على الشروط والأحكام
                  </label>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium h-11"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                      جاري الإنشاء...
                    </>
                  ) : (
                    "إنشاء الحساب"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : userType === "office" ? (
          // Office Registration
          <Card className="border-0 shadow-2xl">
            <CardHeader>
              <div className="flex items-center gap-2 mb-4">
                <button
                  onClick={() => setUserType(null)}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <CardTitle className="text-2xl text-gray-900">
                  تسجيل مكتب تقسيط
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegisterOffice} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      اسم الشركة
                    </label>
                    <input
                      type="text"
                      placeholder="شركة التقسيط المميزة"
                      value={officeForm.companyName}
                      onChange={(e) => setOfficeForm({...officeForm, companyName: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      رقم السجل التجاري
                    </label>
                    <input
                      type="text"
                      placeholder="1234567890"
                      value={officeForm.commercialRegistration}
                      onChange={(e) => setOfficeForm({...officeForm, commercialRegistration: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      البريد الإلكتروني
                    </label>
                    <input
                      type="email"
                      placeholder="office@company.com"
                      value={officeForm.email}
                      onChange={(e) => setOfficeForm({...officeForm, email: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      رقم الجوال
                    </label>
                    <input
                      type="tel"
                      placeholder="0501234567"
                      value={officeForm.phone}
                      onChange={(e) => setOfficeForm({...officeForm, phone: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    العنوان
                  </label>
                  <input
                    type="text"
                    placeholder="الرياض - حي النخيل"
                    value={officeForm.address}
                    onChange={(e) => setOfficeForm({...officeForm, address: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    كلمة المرور
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={officeForm.password}
                    onChange={(e) => setOfficeForm({...officeForm, password: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input type="checkbox" id="terms2" className="w-4 h-4 rounded border-gray-300" />
                  <label htmlFor="terms2" className="text-sm text-gray-600">
                    أوافق على الشروط والأحكام
                  </label>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-medium h-11"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                      جاري الإنشاء...
                    </>
                  ) : (
                    "إنشاء الحساب"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : userType === "admin" ? (
          // Admin Registration
          <Card className="border-0 shadow-2xl max-w-md mx-auto">
            <CardHeader>
              <div className="flex items-center gap-2 mb-4">
                <button
                  onClick={() => setUserType(null)}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <CardTitle className="text-2xl text-gray-900">
                  تسجيل أدمن جديد
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegisterAdmin} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الاسم الكامل
                  </label>
                  <input
                    type="text"
                    placeholder="أحمد محمد"
                    value={adminForm.name}
                    onChange={(e) => setAdminForm({...adminForm, name: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    placeholder="admin@example.com"
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({...adminForm, email: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    كلمة المرور
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({...adminForm, password: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium h-11"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                      جاري الإنشاء...
                    </>
                  ) : (
                    "إنشاء الحساب"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : null}

        {/* Back to Home */}
        <div className="text-center mt-6">
          <a
            href="/"
            className="text-gray-600 hover:text-gray-900 text-sm font-medium inline-flex items-center gap-2"
          >
            العودة إلى الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}
