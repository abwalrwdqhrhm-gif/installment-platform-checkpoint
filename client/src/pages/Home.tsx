import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Loader2, TrendingUp, Users, FileText, CheckCircle2, ArrowLeft, Zap, Shield, Clock } from "lucide-react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === "customer") {
        setLocation("/customer/dashboard");
      } else if (user.role === "office") {
        setLocation("/office/dashboard");
      } else if (user.role === "admin") {
        setLocation("/admin/dashboard");
      }
    }
  }, [isAuthenticated, user, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Loader2 className="animate-spin w-8 h-8 text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl">فزعه</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">فزعه</h1>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-gray-600 hover:text-gray-900 font-medium transition">
              المميزات
            </a>
            <a href="#how-it-works" className="text-gray-600 hover:text-gray-900 font-medium transition">
              كيف يعمل
            </a>
            <a href="#contact" className="text-gray-600 hover:text-gray-900 font-medium transition">
              تواصل معنا
            </a>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-20 md:py-32">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-6">
                منصة التقسيط الذكية
              </div>
              <h2 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                احصل على <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">أفضل عروض التقسيط</span>
              </h2>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                منصة فزعه تربط بينك وبين أفضل مكاتب التقسيط. احصل على عروض مخصصة بأقل الفوائد والأسعار.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a href="/login">
                  <Button size="lg" className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg">
                    ابدأ الآن
                    <ArrowLeft className="w-4 h-4 ml-2" />
                  </Button>
                </a>
                <a href="/register">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto border-2 border-gray-300">
                    إنشاء حساب
                    <ArrowLeft className="w-4 h-4 ml-2" />
                  </Button>
                </a>
              </div>
            </div>
            <div className="relative hidden md:block">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-indigo-400/20 rounded-3xl blur-3xl"></div>
              <div className="relative bg-white rounded-3xl p-8 shadow-2xl border border-gray-200">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                    <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    <span className="font-medium text-gray-900">تقييم أهلية فوري</span>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                    <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    <span className="font-medium text-gray-900">عروض من أفضل المكاتب</span>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                    <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    <span className="font-medium text-gray-900">إجراءات سريعة وآمنة</span>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                    <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    <span className="font-medium text-gray-900">تقارير شاملة وموثوقة</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 md:py-32 bg-gray-50">
        <div className="container">
          <div className="text-center mb-16">
            <h3 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">مميزات منصة فزعه</h3>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">كل ما تحتاجه لتقسيط آمن وسهل وموثوق</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle>تقييم أهلية ذكي</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  تحليل فوري وذكي لأهليتك للتمويل بناءً على راتبك والتزاماتك وسجلك الائتماني
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-lg flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>أفضل العروض</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  اختر من أفضل 5 عروض بناءً على القسط الشهري والفائدة والمدة والشروط
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-pink-100 rounded-lg flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle>تقارير شاملة</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  احصل على تقارير مفصلة عن كل تعاملاتك المالية وسجل تمويلك الكامل
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-red-100 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>سرعة في الإجراءات</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  إجراءات سريعة وسهلة من التقديم إلى الموافقة والحصول على المبلغ
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-cyan-100 to-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-cyan-600" />
                </div>
                <CardTitle>أمان وخصوصية</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  بيانات آمنة ومشفرة مع التزام كامل بسرية المعلومات الشخصية
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-lime-100 to-green-100 rounded-lg flex items-center justify-center mb-4">
                  <Clock className="w-6 h-6 text-lime-600" />
                </div>
                <CardTitle>دعم 24/7</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  فريق دعم متاح على مدار الساعة للإجابة على جميع استفساراتك
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 md:py-32">
        <div className="container">
          <div className="text-center mb-16">
            <h3 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">كيف يعمل</h3>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">ثلاث خطوات بسيطة فقط للحصول على التمويل</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-3xl mx-auto mb-6 shadow-lg">
                1
              </div>
              <h4 className="text-2xl font-bold text-gray-900 mb-3">قدم طلبك</h4>
              <p className="text-gray-600 leading-relaxed">
                أدخل بيانات الهوية والراتب والالتزامات والمبلغ المطلوب في دقائق معدودة
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-green-600 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-3xl mx-auto mb-6 shadow-lg">
                2
              </div>
              <h4 className="text-2xl font-bold text-gray-900 mb-3">اختر أفضل عرض</h4>
              <p className="text-gray-600 leading-relaxed">
                استقبل عروض من مكاتب التقسيط واختر الأنسب لك بناءً على القسط والفائدة
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center text-white font-bold text-3xl mx-auto mb-6 shadow-lg">
                3
              </div>
              <h4 className="text-2xl font-bold text-gray-900 mb-3">أتمم العملية</h4>
              <p className="text-gray-600 leading-relaxed">
                وقع العقد واستقبل المبلغ في حسابك البنكي خلال ساعات قليلة
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-600 py-16 md:py-20">
        <div className="container text-center">
          <h3 className="text-4xl md:text-5xl font-bold text-white mb-4">جاهز للبدء؟</h3>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            انضم إلى آلاف العملاء الذين يثقون بمنصة فزعه للحصول على أفضل عروض التقسيط
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="/login">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                ابدأ الآن
                <ArrowLeft className="w-4 h-4 ml-2" />
              </Button>
            </a>
            <a href="#contact">
              <Button size="lg" variant="outline" className="w-full sm:w-auto border-white text-white hover:bg-white/10">
                تواصل معنا
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <span className="font-bold">فزعه</span>
                </div>
                <span className="font-bold text-lg">فزعه</span>
              </div>
              <p className="text-gray-400">منصة التقسيط الذكية</p>
            </div>
            <div>
              <h4 className="font-bold mb-4">الروابط</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#features" className="hover:text-white transition">المميزات</a></li>
                <li><a href="#how-it-works" className="hover:text-white transition">كيف يعمل</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">للعملاء</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="/login" className="hover:text-white transition">تسجيل دخول</a></li>
                <li><a href="/register" className="hover:text-white transition">إنشاء حساب</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">للمكاتب</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="/register" className="hover:text-white transition">تسجيل المكتب</a></li>
                <li><a href="/login" className="hover:text-white transition">لوحة التحكم</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; 2026 منصة فزعه. جميع الحقوق محفوظة.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
