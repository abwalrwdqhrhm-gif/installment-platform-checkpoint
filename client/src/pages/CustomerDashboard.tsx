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
  Plus,
  FileText,
  TrendingUp,
  LogOut,
  Bell,
  Settings,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

export default function CustomerDashboard() {
  const { user, logout, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [showNewRequest, setShowNewRequest] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // State for selected request
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null);

  // Queries
  const customerRequestsQuery = trpc.requests.getCustomerRequests.useQuery();
  const myRequestQuery = trpc.requests.getRequest.useQuery(
    selectedRequestId ? { requestId: selectedRequestId } : { requestId: 0 },
    { enabled: !!selectedRequestId }
  );
  const myOffersQuery = trpc.requests.getOffers.useQuery(
    selectedRequestId ? { requestId: selectedRequestId } : { requestId: 0 },
    { enabled: !!selectedRequestId }
  );

  // Mutations
  const createRequestMutation = trpc.requests.createRequest.useMutation();
  const acceptOfferMutation = trpc.requests.acceptOffer.useMutation();
  const logoutMutation = trpc.auth.logout.useMutation();

  // Form State
  const [requestForm, setRequestForm] = useState({
    requestedAmount: "",
    requestedDuration: "",
    purpose: "",
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Loader2 className="animate-spin w-8 h-8 text-blue-600" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    setLocation("/");
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!requestForm.requestedAmount || !requestForm.requestedDuration) {
      toast.error("الرجاء ملء جميع الحقول المطلوبة");
      return;
    }

    setIsLoading(true);
    try {
      const result = await createRequestMutation.mutateAsync({
        loanAmount: requestForm.requestedAmount,
        requestedPeriod: parseInt(requestForm.requestedDuration),
        purpose: requestForm.purpose,
      });

      if (result.success) {
        toast.success("تم تقديم الطلب بنجاح");
        setRequestForm({
          requestedAmount: "",
          requestedDuration: "",
          purpose: "",
        });
        setShowNewRequest(false);
        customerRequestsQuery.refetch();
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في تقديم الطلب");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptOffer = async (offerId: number, requestId: number) => {
    try {
          const result = await acceptOfferMutation.mutateAsync({ offerId, requestId });
      if (result.success) {
        toast.success("تم قبول العرض بنجاح");
        myOffersQuery.refetch();
        myRequestQuery.refetch();
        customerRequestsQuery.refetch();;
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في قبول العرض");
    }
  };

  const request = myRequestQuery.data;
  const offers = myOffersQuery.data || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-sm sticky top-0 z-40">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-lg">
              <span className="text-white font-bold">فزعه</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">فزعه</h1>
              <p className="text-xs text-gray-500">لوحة تحكم العميل</p>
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
                <p className="font-medium text-gray-900">{user?.name || "العميل"}</p>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">إجمالي الطلبات</p>
                  <p className="text-3xl font-bold text-blue-600">0</p>
                </div>
                <FileText className="w-8 h-8 text-blue-200" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">العروض المتاحة</p>
                  <p className="text-3xl font-bold text-green-600">{offers.length}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-200" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">الطلبات النشطة</p>
                  <p className="text-3xl font-bold text-purple-600">0</p>
                </div>
                <Clock className="w-8 h-8 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
            <TabsTrigger value="requests">طلباتي</TabsTrigger>
            <TabsTrigger value="offers">العروض</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-indigo-50">
              <CardHeader>
                <CardTitle className="text-gray-900">تقديم طلب تقسيط جديد</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-6">
                  قدم طلب تقسيط جديد واحصل على أفضل العروض من مكاتب التقسيط
                </p>
                <Button
                  onClick={() => setShowNewRequest(!showNewRequest)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg"
                >
                  <Plus className="w-4 h-4 ml-2" />
                  تقديم طلب جديد
                </Button>
              </CardContent>
            </Card>

            {/* New Request Form */}
            {showNewRequest && (
              <Card>
                <CardHeader>
                  <CardTitle>نموذج طلب التقسيط</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateRequest} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          المبلغ المطلوب (ريال)
                        </label>
                        <Input
                          type="number"
                          placeholder="50000"
                          value={requestForm.requestedAmount}
                          onChange={(e) =>
                            setRequestForm({
                              ...requestForm,
                              requestedAmount: e.target.value,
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
                          value={requestForm.requestedDuration}
                          onChange={(e) =>
                            setRequestForm({
                              ...requestForm,
                              requestedDuration: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">
                        الغرض من التقسيط
                      </label>
                      <Input
                        placeholder="شراء سيارة، أثاث، إلخ"
                        value={requestForm.purpose}
                        onChange={(e) =>
                          setRequestForm({
                            ...requestForm,
                            purpose: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button type="submit" disabled={isLoading}>
                        {isLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                            جاري التقديم...
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4 ml-2" />
                            تقديم الطلب
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowNewRequest(false)}
                      >
                        إلغاء
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Requests Tab */}
          <TabsContent value="requests">
            <Card>
              <CardHeader>
                <CardTitle>طلباتي</CardTitle>
              </CardHeader>
              <CardContent>
                {customerRequestsQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  </div>
                ) : !request ? (
                  <p className="text-center text-gray-600 py-8">لا توجد طلبات</p>
                ) : (
                  <div className="space-y-4">
                    {request && (
                      <div key={request.id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h3 className="font-bold text-gray-900">
                              طلب تقسيط - {request.loanAmount} ريال
                            </h3>
                            <p className="text-sm text-gray-600">
                              المدة: {request.requestedPeriod} شهر
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              request.status === "offers_received"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {request.status === "offers_received" ? "نشط" : "مكتمل"}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">
                          {new Date(request.createdAt).toLocaleDateString("ar-SA")}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Offers Tab */}
          <TabsContent value="offers">
            <Card>
              <CardHeader>
                <CardTitle>العروض المتاحة</CardTitle>
              </CardHeader>
              <CardContent>
                {myOffersQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  </div>
                ) : offers.length === 0 ? (
                  <p className="text-center text-gray-600 py-8">لا توجد عروض متاحة</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {offers.map((offer: any) => (
                      <Card key={offer.id} className="border">
                        <CardContent className="pt-6">
                          <div className="space-y-4">
                            <div>
                              <h3 className="font-bold text-lg text-gray-900">
                                {offer.officeName}
                              </h3>
                              <p className="text-sm text-gray-600">مكتب تقسيط</p>
                            </div>

                            <div className="grid grid-cols-3 gap-3 text-center">
                              <div className="bg-blue-50 p-3 rounded-lg">
                                <p className="text-xs text-gray-600">القسط الشهري</p>
                                <p className="font-bold text-blue-600">
                                  {offer.monthlyInstallment} ر.س
                                </p>
                              </div>
                              <div className="bg-green-50 p-3 rounded-lg">
                                <p className="text-xs text-gray-600">المدة</p>
                                <p className="font-bold text-green-600">
                                  {offer.duration} شهر
                                </p>
                              </div>
                              <div className="bg-purple-50 p-3 rounded-lg">
                                <p className="text-xs text-gray-600">الفائدة</p>
                                <p className="font-bold text-purple-600">
                                  {offer.interestRate}%
                                </p>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleAcceptOffer(offer.id, offer.requestId)}
                                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                              >
                                <CheckCircle className="w-4 h-4 ml-2" />
                                قبول
                              </Button>
                              <Button variant="outline" className="flex-1">
                                <XCircle className="w-4 h-4 ml-2" />
                                رفض
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
