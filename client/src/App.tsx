import { Route, Switch } from "wouter";
import type { ReactNode } from "react";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Cases from "@/pages/Cases";
import CaseDetail from "@/pages/CaseDetail";
import About from "@/pages/About";
import Office from "@/pages/Office";
import School from "@/pages/School";
import Login from "@/pages/Login";
import ResetPassword from "@/pages/ResetPassword";
import Admin from "@/pages/Admin";
import AdminProducts from "@/pages/AdminProducts";
import AdminCases from "@/pages/AdminCases";
import AdminCategories from "@/pages/AdminCategories";
import AdminSeries from "@/pages/AdminSeries";
import AdminProductImport from "@/pages/AdminProductImport";
import NotFound from "@/pages/NotFound";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { Toaster } from "@/components/ui/sonner";

function PublicShell({ children }: { children: ReactNode }) {
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="light">
      <Toaster />
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/reset-password" component={ResetPassword} />
        <Route path="/admin" component={Admin} />
        <Route path="/admin/products" component={AdminProducts} />
        <Route path="/admin/cases" component={AdminCases} />
        <Route path="/admin/categories" component={AdminCategories} />
        <Route path="/admin/series" component={AdminSeries} />
        <Route path="/admin/import" component={AdminProductImport} />
        <Route path="/">
          <PublicShell>
            <Home />
          </PublicShell>
        </Route>
        <Route path="/products">
          <PublicShell>
            <Products />
          </PublicShell>
        </Route>
        <Route path="/products/:id">
          <PublicShell>
            <ProductDetail />
          </PublicShell>
        </Route>
        <Route path="/cases">
          <PublicShell>
            <Cases />
          </PublicShell>
        </Route>
        <Route path="/cases/:id">
          <PublicShell>
            <CaseDetail />
          </PublicShell>
        </Route>
        <Route path="/office">
          <PublicShell>
            <Office />
          </PublicShell>
        </Route>
        <Route path="/school">
          <PublicShell>
            <School />
          </PublicShell>
        </Route>
        <Route path="/about">
          <PublicShell>
            <About />
          </PublicShell>
        </Route>
        <Route>
          <NotFound />
        </Route>
      </Switch>
    </ThemeProvider>
  );
}
