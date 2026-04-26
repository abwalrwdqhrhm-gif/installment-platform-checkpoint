import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function CustomerRegister() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    idNumber: "",
    salary: "",
    obligations: "",
  });
  const [loading, setLoading] = useState(false);

  const registerMutation = trpc.user.registerCustomer.useMutation();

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
        idNumber: formData.idNumber,
        salary: formData.salary,
        obligations: formData.obligations || "0",
      });

      toast.success("تم التسجيل بنجاح!");
      setLocation("/customer/dashboard");
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ في التسجيل");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl mb-4">
            <span className="text-white font-bold text-2xl">فزعه</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">منصة فزعه</h1>
          <p className="text-gray-600 mt-2">تسجيل عميل جديد</p>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle>بيانات العميل</CardTitle>
            <CardDescription>أدخل بيانات الهوية والراتب والالتزامات</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="idNumber">رقم الهوية</Label>
                <Input
                  id="idNumber"
                  name="idNumber"
                  placeholder="1234567890"
                  value={formData.idNumber}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="salary">الراتب الشهري (ريال)</Label>
                <Input
                  id="salary"
                  name="salary"
                  type="number"
                  placeholder="5000"
                  value={formData.salary}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="obligations">الالتزامات الشهرية (ريال)</Label>
                <Input
                  id="obligations"
                  name="obligations"
                  type="number"
                  placeholder="1000"
                  value={formData.obligations}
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
