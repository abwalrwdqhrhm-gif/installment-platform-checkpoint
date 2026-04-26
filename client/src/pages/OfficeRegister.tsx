import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function OfficeRegister() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    companyName: "",
    commercialRegistration: "",
    phone: "",
  });
  const [loading, setLoading] = useState(false);

  const registerMutation = trpc.user.registerOffice.useMutation();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await registerMutation.mutateAsync({
        companyName: formData.companyName,
        commercialRegistration: formData.commercialRegistration,
        phone: formData.phone,
      });

      toast.success("تم التسجيل بنجاح! سيتم مراجعة طلبك من قبل الإدارة");
      setLocation("/");
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ في التسجيل");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl mb-4">
            <span className="text-white font-bold text-2xl">فزعه</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">منصة فزعه</h1>
          <p className="text-gray-600 mt-2">تسجيل مكتب تقسيط</p>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle>بيانات المكتب</CardTitle>
            <CardDescription>أدخل بيانات شركتك والسجل التجاري</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="companyName">اسم الشركة</Label>
                <Input
                  id="companyName"
                  name="companyName"
                  placeholder="اسم المكتب"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="commercialRegistration">رقم السجل التجاري</Label>
                <Input
                  id="commercialRegistration"
                  name="commercialRegistration"
                  placeholder="1234567890"
                  value={formData.commercialRegistration}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">رقم الهاتف</Label>
                <Input
                  id="phone"
                  name="phone"
                  placeholder="0501234567"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    جاري التسجيل...
                  </>
                ) : (
                  <>
                    <ArrowRight className="w-4 h-4 ml-2" />
                    تسجيل
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setLocation("/")}
                disabled={loading}
              >
                العودة للرئيسية
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
