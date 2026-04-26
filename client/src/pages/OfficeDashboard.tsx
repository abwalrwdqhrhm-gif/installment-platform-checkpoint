import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import {
  Send,
  FileText,
  TrendingUp,
  LogOut,
  Bell,
  Settings,
  Loader2,
  DollarSign,
} from "lucide-react";

export default function OfficeDashboard() {
  const { user, logout, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("requests");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null);

  // Queries
  const officeRequestsQuery = trpc.requests.getOfficeRequests.useQuery();
  const logoutMutation = trpc.auth.logout.useMutation();

  // Mutations
  const sendOfferMutation = trpc.requests.submitOffer.useMutation();

  // Form State
  const [offerForm, setOfferForm] = useState({
    monthlyInstallment: "",
    duration: "",
    interestRate: "",
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100">
        <Loader2 className="animate-spin w-8 h-8 text-green-600" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    setLocation("/");
  };

  const handleSendOffer = async (e: React.FormEvent, requestId: number) => {
    e.preventDefault();

    if (!offerForm.monthlyInstallment || !offerForm.duration || !offerForm.interestRate) {
      toast.error("الرجاء ملء جميع الحقول المطلوبة");
      return;
    }

    setIsLoading(true);
    try {
      const result = await sendOfferMutation.mutateAsync({
        requestId,
        monthlyInstallment: offerForm.monthlyInstallment,
        installmentPeriod: parseInt(offerForm.duration),
        interestRate: offerForm.interestRate,
      });

      if (result.success) {
        toast.success("تم إرسال العرض بنجاح");
        setOfferForm({
          monthlyInstallment: "",
          duration: "",
          interestRate: "",
        });
        setSelectedRequestId(null);
        officeRequestsQuery.refetch();
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في إرسال العرض");
    } finally {
      setIsLoading(false);
    }
  };

  const requests = officeRequestsQuery.data || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-sm sticky top-0 z-40">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-emerald-600 rounded-lg flex items-center justify-center shadow-lg">
              <span className="text-white font-bold">فزعه</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">فزعه</h1>
              <p className="text-xs text-gray-500">لوحة تحكم مكتب التقسيط</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button className="text-gray-600 hover:text-gray-900 transition relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <button className="text-gray-600 hover:text-gray-900 transition">
              <Settings className="w-5 h-5" />
            </button>
            <div className="border-l border-gray-200 pl-6">
              <div className="text-right">
                <p className="font-medium text-gray-900">{user?.name || "المكتب"}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
              className="border-gray-300"
            >
              <LogOut className="w-4 h-4 ml-2" />
              خروج
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">الطلبات الموزعة</p>
                  <p className="text-3xl font-bold text-green-600">{requests.length}</p>
                </div>
                <FileText className="w-8 h-8 text-green-200" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">العروض المرسلة</p>
                  <p className="text-3xl font-bold text-blue-600">0</p>
                </div>
                <TrendingUp className="w-8 h-8 text-blue-200" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">الطلبات المعلقة</p>
                  <p className="text-3xl font-bold text-purple-600">
                    {requests.filter((r: any) => !r.hasOffer).length}
                  </p>
                </div>
                <FileText className="w-8 h-8 text-purple-200" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">الفواتير المستحقة</p>
                  <p className="text-3xl font-bold text-orange-600">0 ر.س</p>
                </div>
                <DollarSign className="w-8 h-8 text-orange-200" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="requests">الطلبات الموزعة</TabsTrigger>
            <TabsTrigger value="offers">العروض المرسلة</TabsTrigger>
          </TabsList>

          {/* Requests Tab */}
          <TabsContent value="requests">
            <Card>
              <CardHeader>
                <CardTitle>الطلبات الموزعة عليك</CardTitle>
              </CardHeader>
              <CardContent>
                {officeRequestsQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                  </div>
                ) : requests.length === 0 ? (
                  <p className="text-center text-gray-600 py-8">لا توجد طلبات موزعة</p>
                ) : (
                  <div className="space-y-4">
                    {requests.map((distribution: any) => {
                      const request = distribution.request;
                      return (
                      <div key={distribution.id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="font-bold text-gray-900">
                              طلب تقسيط - {request?.loanAmount || distribution.loanAmount} ريال
                            </h3>
                            <p className="text-sm text-gray-600">
                              المدة: {request?.requestedPeriod || distribution.requestedPeriod} شهر
                            </p>
                            {(request?.purpose || distribution.purpose) && (
                              <p className="text-sm text-gray-600">
                                الغرض: {request?.purpose || distribution.purpose}
                              </p>
                            )}
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              distribution.responseStatus === "offered"
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {distribution.responseStatus === "offered" ? "تم إرسال عرض" : "معلق"}
                          </span>
                        </div>

                        {distribution.responseStatus !== "offered" && selectedRequestId !== distribution.requestId && (
                          <Button
                            onClick={() => setSelectedRequestId(distribution.requestId)}
                            className="bg-green-600 hover:bg-green-700 text-white"
                          >
                            <Send className="w-4 h-4 ml-2" />
                            إرسال عرض
                          </Button>
                        )}

                        {selectedRequestId === distribution.requestId && distribution.responseStatus !== "offered" && (
                          <form
                            onSubmit={(e) => handleSendOffer(e, distribution.requestId)}
                            className="space-y-4 mt-4 p-4 bg-gray-50 rounded-lg"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-sm font-medium mb-2">
                                  القسط الشهري (ريال)
                                </label>
                                <Input
                                  type="number"
                                  placeholder="5000"
                                  value={offerForm.monthlyInstallment}
                                  onChange={(e) =>
                                    setOfferForm({
                                      ...offerForm,
                                      monthlyInstallment: e.target.value,
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-2">
                                  مدة التقسيط (شهر)
                                </label>
                                <Input
                                  type="number"
                                  placeholder="12"
                                  value={offerForm.duration}
                                  onChange={(e) =>
                                    setOfferForm({
                                      ...offerForm,
                                      duration: e.target.value,
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-2">
                                  نسبة الفائدة (%)
                                </label>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="5"
                                  value={offerForm.interestRate}
                                  onChange={(e) =>
                                    setOfferForm({
                                      ...offerForm,
                                      interestRate: e.target.value,
                                    })
                                  }
                                />
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button type="submit" disabled={isLoading}>
                                {isLoading ? (
                                  <>
                                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                                    جاري الإرسال...
                                  </>
                                ) : (
                                  <>
                                    <Send className="w-4 h-4 ml-2" />
                                    إرسال العرض
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setSelectedRequestId(null)}
                              >
                                إلغاء
                              </Button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Offers Tab */}
          <TabsContent value="offers">
            <Card>
              <CardHeader>
                <CardTitle>العروض المرسلة</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-center text-gray-600 py-8">
                  ستظهر العروض التي أرسلتها هنا
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
