import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import UnifiedLogin from "./pages/UnifiedLogin";
import Register from "./pages/Register";
import CustomerDashboard from "./pages/CustomerDashboard";
import OfficeDashboard from "./pages/OfficeDashboard";
import AdminDashboard from "./pages/AdminDashboard";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={UnifiedLogin} />
      <Route path={"/login"} component={UnifiedLogin} />
      <Route path={"/register"} component={Register} />
      <Route path={"/customer/dashboard"} component={CustomerDashboard} />
      <Route path={"/office/dashboard"} component={OfficeDashboard} />
      <Route path={"/admin/dashboard"} component={AdminDashboard} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
