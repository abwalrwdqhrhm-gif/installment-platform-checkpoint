import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Mail,
  Lock,
  User,
  Building2,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
} from "lucide-react";

export default function UnifiedLogin() {
  const [, setLocation] = useLocation();
  const [activeRole, setActiveRole] = useState("customer");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Login Mutation
  const loginMutation = trpc.auth.login.useMutation();

  // Form State
  const [formData, setFormData] = useState({
    email: "",
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.email) {
      toast.error("الرجاء إدخال البريد الإلكتروني");
      return;
    }

    setIsLoading(true);
    try {
      const result = await loginMutation.mutateAsync({
        email: formData.email,
      });

      if (result.success) {
        toast.success("تم تسجيل الدخول بنجاح");

        // Redirect based on role
        if (result.user.role === "customer") {
          setLocation("/customer/dashboard");
        } else if (result.user.role === "office") {
          setLocation("/office/dashboard");
        } else if (result.user.role === "admin") {
          setLocation("/admin/dashboard");
        }
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في تسجيل الدخول");
    } finally {
      setIsLoading(false);
    }
  };

  const roleConfig = {
    customer: {
      icon: User,
      title: "دخول العميل",
      description: "قدم طلب تقسيط واحصل على أفضل العروض",
      color: "from-blue-600 to-blue-700",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
    },
    office: {
      icon: Building2,
      title: "دخول مكتب التقسيط",
      description: "استقبل الطلبات وأرسل عروضك",
      color: "from-green-600 to-green-700",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
    },
    admin: {
      icon: Shield,
      title: "دخول الإدارة",
      description: "إدارة المنصة والمستخدمين",
      color: "from-purple-600 to-purple-700",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200",
    },
  };

  const currentConfig = roleConfig[activeRole as keyof typeof roleConfig];
  const CurrentIcon = currentConfig.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-2xl">فزعه</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">منصة فزعه</h1>
          <p className="text-gray-400">منصة التقسيط المتكاملة</p>
        </div>

        {/* Main Card */}
        <Card className="border-0 shadow-2xl bg-white/95 backdrop-blur">
          <CardContent className="p-0">
            {/* Role Tabs */}
            <Tabs value={activeRole} onValueChange={setActiveRole} className="w-full">
              <TabsList className="grid w-full grid-cols-3 rounded-t-lg bg-gray-100 p-1 border-b">
                <TabsTrigger
                  value="customer"
                  className="data-[state=active]:bg-blue-500 data-[state=active]:text-white rounded-lg"
                >
                  <User className="w-4 h-4 ml-2" />
                  <span className="hidden sm:inline">عميل</span>
                </TabsTrigger>
                <TabsTrigger
                  value="office"
                  className="data-[state=active]:bg-green-500 data-[state=active]:text-white rounded-lg"
                >
                  <Building2 className="w-4 h-4 ml-2" />
                  <span className="hidden sm:inline">مكتب</span>
                </TabsTrigger>
                <TabsTrigger
                  value="admin"
                  className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg"
                >
                  <Shield className="w-4 h-4 ml-2" />
                  <span className="hidden sm:inline">أدمن</span>
                </TabsTrigger>
              </TabsList>

              {/* Login Forms */}
              {Object.entries(roleConfig).map(([role, config]) => (
                <TabsContent key={role} value={role} className="p-6 space-y-6">
                  {/* Role Header */}
                  <div className={`p-4 rounded-lg ${config.bgColor} border ${config.borderColor}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 bg-gradient-to-br ${config.color} rounded-lg flex items-center justify-center`}>
                        <CurrentIcon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{config.title}</h3>
                        <p className="text-sm text-gray-600">{config.description}</p>
                      </div>
                    </div>
                  </div>

                  {/* Login Form */}
                  <form onSubmit={handleLogin} className="space-y-4">
                    {/* Email Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        البريد الإلكتروني
                      </label>
                      <div className="relative">
                        <Mail className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <Input
                          type="email"
                          placeholder="example@email.com"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          className="pr-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                      </div>
                    </div>



                    {/* Remember Me & Forgot Password */}
                    <div className="flex items-center justify-between text-sm">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-gray-300"
                        />
                        <span className="text-gray-600">تذكرني</span>
                      </label>
                      <a href="#" className="text-blue-600 hover:text-blue-700 font-medium">
                        هل نسيت كلمة المرور؟
                      </a>
                    </div>

                    {/* Login Button */}
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className={`w-full h-12 bg-gradient-to-r ${currentConfig.color} hover:shadow-lg transition-all text-white font-semibold rounded-lg`}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                          جاري تسجيل الدخول...
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-5 h-5 ml-2" />
                          تسجيل الدخول
                        </>
                      )}
                    </Button>
                  </form>

                  {/* Divider */}
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-300"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-2 bg-white text-gray-500">أو</span>
                    </div>
                  </div>

                  {/* Register Link */}
                  <div className="text-center">
                    <p className="text-gray-600 text-sm">
                      ليس لديك حساب؟{" "}
                      <a
                        href="/register"
                        className="text-blue-600 hover:text-blue-700 font-semibold"
                      >
                        إنشاء حساب جديد
                      </a>
                    </p>
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-6 text-center text-gray-400 text-sm">
          <p>© 2026 منصة فزعه. جميع الحقوق محفوظة</p>
        </div>
      </div>
    </div>
  );
}
