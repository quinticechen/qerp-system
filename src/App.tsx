
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from '@/components/ui/sonner';
import Login from '@/pages/Login';
import ResetPassword from '@/pages/ResetPassword';
import Index from '@/pages/Index';
import Dashboard from '@/pages/Dashboard';
import ProductPage from '@/pages/ProductPage';
import CustomerPage from '@/pages/CustomerPage';
import FactoryPage from '@/pages/FactoryPage';
import OrderPage from '@/pages/OrderPage';
import PurchasePage from '@/pages/PurchasePage';
import InventoryPage from '@/pages/InventoryPage';
import ShelfPage from '@/pages/ShelfPage';
import ShippingPage from '@/pages/ShippingPage';
import UserPage from '@/pages/UserPage';
import PermissionPage from '@/pages/PermissionPage';
import OrganizationRolePage from '@/pages/OrganizationRolePage';
import SystemPage from '@/pages/SystemPage';
import CreateOrganization from '@/pages/CreateOrganization';
import AcceptInvitation from '@/pages/AcceptInvitation';
import NotFound from '@/pages/NotFound';
import LegalPage from '@/pages/LegalPage';
import PricingPage from '@/pages/PricingPage';
import { CookieNotice } from '@/components/legal/CookieNotice';
import { SUPPORTED_LOCALES } from '@/i18n/locales';
import { LEGAL_DOCUMENTS, publicPath } from '@/lib/publicPages';
import CheckoutPage from '@/pages/CheckoutPage';
import BillingSuccessPage from '@/pages/BillingSuccessPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { OrganizationProvider } from '@/contexts/OrganizationContext';
import { OrganizationGuard } from '@/components/organization/OrganizationGuard';
import { QueryFloatButton } from '@/components/query/QueryFloatButton';
import { LocaleProvider } from '@/i18n/LocaleProvider';
import { useAuth } from '@/hooks/useAuth';
import './App.css';

const queryClient = new QueryClient();

// Renders the floating Query button only when the user is authenticated
function QueryLayer() {
  const { user, loading } = useAuth();
  if (loading || !user) return null;
  return <QueryFloatButton />;
}

function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <Router>
          <OrganizationProvider>
            <LocaleProvider>
              <Routes>
                {/* 公開路由 */}
                <Route path="/login" element={<Login />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/" element={<Index />} />
                <Route path="/en" element={<Index locale="en" />} />
                <Route path="/pricing" element={<PricingPage key="zh-TW" />} />
                <Route path="/en/pricing" element={<PricingPage key="en" locale="en" />} />
                {SUPPORTED_LOCALES.flatMap((locale) =>
                  LEGAL_DOCUMENTS.map((document) => (
                    <Route
                      key={`${locale}-${document}`}
                      path={publicPath(`/${document}`, locale)}
                      element={<LegalPage key={`${locale}-${document}`} document={document} locale={locale} />}
                    />
                  )),
                )}
              
                {/* 受保護路由 - 需要登入但不需要組織 */}
                <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
                <Route path="/billing/success" element={<ProtectedRoute><BillingSuccessPage /></ProtectedRoute>} />
                <Route
                  path="/create-organization"
                  element={
                    <ProtectedRoute>
                      <CreateOrganization />
                    </ProtectedRoute>
                  }
                />
              
                <Route
                  path="/accept-invitation"
                  element={
                    <ProtectedRoute>
                      <AcceptInvitation />
                    </ProtectedRoute>
                  }
                />
              
                {/* 受保護路由 - 需要登入且需要組織 */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <Dashboard />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/product"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <ProductPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/customer"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <CustomerPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/factory"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <FactoryPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/order"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <OrderPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/purchase"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <PurchasePage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/inventory"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <InventoryPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/shelf"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <ShelfPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/shipping"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <ShippingPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/user"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <UserPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/permission"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <PermissionPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organization-roles"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <OrganizationRolePage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/system"
                  element={
                    <ProtectedRoute>
                      <OrganizationGuard>
                        <SystemPage />
                      </OrganizationGuard>
                    </ProtectedRoute>
                  }
                />
              
                {/* 錯誤處理路由 */}
                <Route path="/404" element={<NotFound />} />
                <Route path="*" element={<Navigate to="/404" replace />} />
              </Routes>
              <Toaster />
              <QueryLayer />
              <CookieNotice />
            </LocaleProvider>
          </OrganizationProvider>
        </Router>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
