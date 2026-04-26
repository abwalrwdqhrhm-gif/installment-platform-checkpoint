import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Users,
  Building2,
  FileText,
  TrendingUp,
  MapPin,
  Plus,
  Trash2,
  Loader2,
  LogOut,
  Bell,
  Settings,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { useLocation } from "wouter";

const SAUDI_REGIONS = [
  "الرياض",
  "مكة المكرمة",
  "المدينة المنورة",
  "القصيم",
  "الشرقية",
  "عسير",
  "تبوك",
  "حائل",
  "الحدود الشمالية",
  "جازان",
  "نجران",
  "الباحة",
  "الجوف",
];

export default function AdminDashboard() {
  const { user, logout, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [branchName, setBranchName] = useState("");
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);

  // Queries
  const statsQuery = trpc.admin.getAdminStats.useQuery();
  const customersQuery = trpc.admin.getAllCustomers.useQuery();
  const officesQuery = trpc.admin.getAllOffices.useQuery();
  const requestsQuery = trpc.admin.getAllRequests.useQuery();
  const branchesQuery = trpc.admin.getAllBranches.useQuery();

  // Mutations
  const createBranchMutation = trpc.admin.createBranch.useMutation();
  const deleteBranchMutation = trpc.admin.deleteBranch.useMutation();
  const approveOfficeMutation = trpc.admin.approveOffice.useMutation();
  const rejectOfficeMutation = trpc.admin.rejectOffice.useMutation();
  const logoutMutation = trpc.auth.logout.useMutation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-100">
        <Loader2 className="animate-spin w-8 h-8 text-purple-600" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    setLocation("/");
  };

  const handleApproveOffice = async (officeId: number) => {
    try {
      const result = await approveOfficeMutation.mutateAsync({ officeId });
      if (result.success) {
        toast.success("تمت موافقة المكتب بنجاح");
        officesQuery.refetch();
        statsQuery.refetch();
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في موافقة المكتب");
    }
  };

  const handleRejectOffice = async (officeId: number) => {
    try {
      const result = await rejectOfficeMutation.mutateAsync({ officeId });
      if (result.success) {
        toast.success("تم رفض المكتب بنجاح");
        officesQuery.refetch();
        statsQuery.refetch();
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في رفض المكتب");
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRegion || !branchName) {
      toast.error("الرجاء ملء جميع الحقول");
      return;
    }

    setIsCreatingBranch(true);
    try {
      const result = await createBranchMutation.mutateAsync({
        name: branchName,
        province: selectedRegion,
        city: selectedRegion,
      });

      if (result.success) {
        toast.success("تم إنشاء الفرع بنجاح");
        setBranchName("");
        setSelectedRegion("");
        branchesQuery.refetch();
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في إنشاء الفرع");
    } finally {
      setIsCreatingBranch(false);
    }
  };

  const handleDeleteBranch = async (branchId: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا الفرع؟")) return;

    try {
      const result = await deleteBranchMutation.mutateAsync({ id: branchId });

      if (result.success) {
        toast.success("تم حذف الفرع بنجاح");
        branchesQuery.refetch();
      }
    } catch (error: any) {
      toast.error(error.message || "خطأ في حذف الفرع");
    }
  };

  const stats = statsQuery.data?.stats;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-sm sticky top-0 z-40">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center shadow-lg">
              <span className="text-white font-bold">فزعه</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">فزعه</h1>
              <p className="text-xs text-gray-500">لوحة تحكم الإدارة</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button className="text-gray-600 hover:text-gray-900 transition">
              <Bell className="w-5 h-5" />
            </button>
            <button className="text-gray-600 hover:text-gray-900 transition">
              <Settings className="w-5 h-5" />
            </button>
            <div className="border-l border-gray-200 pl-6">
              <div className="text-right">
                <p className="font-medium text-gray-900">{user?.name || "الإدارة"}</p>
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
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">إجمالي العملاء</p>
                    <p className="text-3xl font-bold text-blue-600">{stats.totalCustomers}</p>
                  </div>
                  <Users className="w-8 h-8 text-blue-200" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">المكاتب المعتمدة</p>
                    <p className="text-3xl font-bold text-green-600">{stats.approvedOffices}</p>
                  </div>
                  <Building2 className="w-8 h-8 text-green-200" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">الطلبات النشطة</p>
                    <p className="text-3xl font-bold text-purple-600">{stats.activeRequests}</p>
                  </div>
                  <FileText className="w-8 h-8 text-purple-200" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">الفروع</p>
                    <p className="text-3xl font-bold text-orange-600">{stats.totalBranches}</p>
                  </div>
                  <MapPin className="w-8 h-8 text-orange-200" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">إجمالي العروض</p>
                    <p className="text-3xl font-bold text-pink-600">{stats.totalOffers}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-pink-200" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
            <TabsTrigger value="offices">المكاتب المعلقة</TabsTrigger>
            <TabsTrigger value="branches">الفروع</TabsTrigger>
            <TabsTrigger value="requests">الطلبات</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-green-50 to-emerald-50">
                <CardHeader>
                  <CardTitle className="text-gray-900">إدارة المكاتب</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-6">
                    الموافقة على طلبات تسجيل المكاتب الجديدة
                  </p>
                  <Button 
                    onClick={() => setActiveTab("offices")}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg">
                    <Building2 className="w-4 h-4 ml-2" />
                    عرض الطلبات
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-purple-50 to-pink-50">
                <CardHeader>
                  <CardTitle className="text-gray-900">إدارة الفروع</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-6">
                    إدارة فروع المنصة في جميع المحافظات السعودية
                  </p>
                  <Button 
                    onClick={() => setActiveTab("branches")}
                    variant="outline" 
                    className="w-full border-purple-300 text-purple-700 hover:bg-purple-50">
                    <MapPin className="w-4 h-4 ml-2" />
                    إدارة الفروع
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-blue-50 to-indigo-50">
                <CardHeader>
                  <CardTitle className="text-gray-900">الإحصائيات</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-6">
                    مراقبة إحصائيات النظام الشاملة
                  </p>
                  <Button variant="outline" className="w-full border-blue-300 text-blue-700 hover:bg-blue-50">
                    <TrendingUp className="w-4 h-4 ml-2" />
                    عرض الإحصائيات
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Pending Offices Tab */}
          <TabsContent value="offices">
            <Card>
              <CardHeader>
                <CardTitle>المكاتب المعلقة للموافقة</CardTitle>
              </CardHeader>
              <CardContent>
                {officesQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  </div>
                ) : officesQuery.data?.offices.length === 0 ? (
                  <p className="text-center text-gray-600 py-8">لا توجد مكاتب معلقة</p>
                ) : (
                  <div className="space-y-4">
                    {officesQuery.data?.offices.map((office: any) => (
                      <div
                        key={office.id}
                        className="border rounded-lg p-4 hover:bg-gray-50"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="font-bold text-gray-900">
                              {office.companyName}
                            </h3>
                            <p className="text-sm text-gray-600">
                              السجل التجاري: {office.commercialRegistration}
                            </p>
                            <p className="text-sm text-gray-600">
                              البريد: {office.email}
                            </p>
                          </div>
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                            معلق
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <Button 
                            onClick={() => handleApproveOffice(office.id)}
                            disabled={approveOfficeMutation.isPending}
                            className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50">
                            <CheckCircle className="w-4 h-4 ml-2" />
                            {approveOfficeMutation.isPending ? "مجاري..." : "الموافقة"}
                          </Button>
                          <Button
                            onClick={() => handleRejectOffice(office.id)}
                            disabled={rejectOfficeMutation.isPending}
                            variant="outline"
                            className="border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4 ml-2" />
                            {rejectOfficeMutation.isPending ? "مجاري..." : "الرفض"}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Branches Tab */}
          <TabsContent value="branches">
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="md:col-span-1">
                <CardHeader>
                  <CardTitle>إنشاء فرع جديد</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateBranch} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        المنطقة / المحافظة
                      </label>
                      <select
                        value={selectedRegion}
                        onChange={(e) => setSelectedRegion(e.target.value)}
                        className="w-full border rounded-lg p-2 text-sm"
                      >
                        <option value="">اختر منطقة</option>
                        {SAUDI_REGIONS.map((region) => (
                          <option key={region} value={region}>
                            {region}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">
                        اسم الفرع
                      </label>
                      <Input
                        type="text"
                        placeholder="مثال: فرع الرياض الرئيسي"
                        value={branchName}
                        onChange={(e) => setBranchName(e.target.value)}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isCreatingBranch}
                      className="w-full bg-purple-600 hover:bg-purple-700"
                    >
                      {isCreatingBranch ? (
                        <>
                          <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                          جاري الإنشاء...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 ml-2" />
                          إنشاء فرع
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>الفروع الموجودة</CardTitle>
                </CardHeader>
                <CardContent>
                  {branchesQuery.isLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                    </div>
                  ) : branchesQuery.data?.branches.length === 0 ? (
                    <p className="text-center text-gray-600 py-8">
                      لا توجد فروع حالياً
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {branchesQuery.data?.branches.map((branch: any) => (
                        <div
                          key={branch.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                        >
                          <div>
                            <h3 className="font-bold text-gray-900">
                              {branch.name}
                            </h3>
                            <p className="text-sm text-gray-600">
                              <MapPin className="w-3 h-3 inline ml-1" />
                              {branch.region}
                            </p>
                          </div>
                          <Button
                            onClick={() => handleDeleteBranch(branch.id)}
                            variant="outline"
                            size="sm"
                            className="border-red-300 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Requests Tab */}
          <TabsContent value="requests">
            <Card>
              <CardHeader>
                <CardTitle>جميع الطلبات</CardTitle>
              </CardHeader>
              <CardContent>
                {requestsQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  </div>
                ) : requestsQuery.data?.requests.length === 0 ? (
                  <p className="text-center text-gray-600 py-8">لا توجد طلبات</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-right py-3 px-4">المبلغ المطلوب</th>
                          <th className="text-right py-3 px-4">المدة</th>
                          <th className="text-right py-3 px-4">الحالة</th>
                          <th className="text-right py-3 px-4">التاريخ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {requestsQuery.data?.requests.map((request: any) => (
                          <tr key={request.id} className="border-b hover:bg-gray-50">
                            <td className="py-3 px-4">{request.requestedAmount}</td>
                            <td className="py-3 px-4">{request.requestedDuration} شهر</td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-3 py-1 rounded-full text-sm font-medium ${
                                  request.status === "active"
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {request.status === "active" ? "نشط" : "مكتمل"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-600">
                              {new Date(request.createdAt).toLocaleDateString("ar-SA")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
