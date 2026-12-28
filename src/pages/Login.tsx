
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { safeNextPath } from '@/lib/safeNextPath';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, LogIn, User, Mail, UserPlus, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ForgotPasswordDialog from '@/components/auth/ForgotPasswordDialog';
import { BrandIcon } from '@/components/common/BrandIcon';
import { ConsentCheckbox } from '@/components/legal/ConsentCheckbox';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { LegalText } from '@/components/legal/LegalText';
import { SEO } from '@/components/SEO';
import { LEGAL_UPDATED } from '@/lib/companyInfo';
import { MIN_PASSWORD_LENGTH } from '@/lib/authService';

const Login = () => {
  const { t, i18n } = useTranslation('auth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('login');
  const [showUserNotFoundAlert, setShowUserNotFoundAlert] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Where to continue after signing in, e.g. checkout from the pricing page.
  const nextPath = safeNextPath(searchParams.get('next')) ?? '/dashboard';

  useEffect(() => {
    // 檢查是否已登入
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate(nextPath);
      }
    };
    checkAuth();
  }, [navigate, nextPath]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({
        title: t('login.failed'),
        description: t('login.missingFields'),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setShowUserNotFoundAlert(false);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Login error:', error);
        
        if (error.message.includes('Invalid login credentials')) {
          setShowUserNotFoundAlert(true);
          toast({
            title: t('login.notFoundTitle'),
            description: t('login.notFound'),
            variant: "destructive",
          });
        } else if (error.message.includes('Email not confirmed')) {
          toast({
            title: t('login.unconfirmedTitle'),
            description: t('login.unconfirmed'),
            variant: "destructive",
          });
        } else {
          toast({
            title: t('login.failed'),
            description: t('login.failedHint'),
            variant: "destructive",
          });
        }
        return;
      }

      toast({
        title: t('login.success'),
        description: t('login.successHint'),
      });

      navigate(nextPath);
    } catch (error: any) {
      toast({
        title: t('login.failed'),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName) {
      toast({
        title: t('signup.failed'),
        description: t('signup.missingFields'),
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: t('signup.failed'),
        description: t('signup.mismatch'),
        variant: "destructive",
      });
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      toast({
        title: t('signup.failed'),
        description: t('signup.tooShort', { min: MIN_PASSWORD_LENGTH }),
        variant: "destructive",
      });
      return;
    }

    if (!agreed) {
      setConsentMissing(true);
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}${nextPath}`,
          data: {
            full_name: fullName,
            signup_locale: i18n.language,
            // Proof of consent: which version, and when
            terms_version: LEGAL_UPDATED,
            terms_accepted_at: new Date().toISOString(),
          }
        }
      });

      if (error) {
        if (error.message.includes('User already registered')) {
          toast({
            title: t('signup.failed'),
            description: t('signup.alreadyRegistered'),
            variant: "destructive",
          });
        } else {
          throw error;
        }
        return;
      }

      // 註冊成功
      toast({
        title: t('signup.success'),
        description: t('signup.successHint'),
        duration: 5000,
      });

      // 清除表單並切換到登入頁面
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setFullName('');
      setActiveTab('login');
    } catch (error: any) {
      console.error('Signup error:', error);
      toast({
        title: t('signup.failed'),
        description: t('signup.failedHint'),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (!agreed) {
      setConsentMissing(true);
      return;
    }
    await handleGoogleLogin();
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${nextPath}`
        }
      });

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: t('login.googleFailed'),
        description: error.message || t('login.googleFailedHint'),
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

    return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 relative overflow-hidden">
      <SEO title={t('login.seoTitle')} description={t('login.seoDescription')} />
      {/* 背景裝飾 - 保持不變 */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 via-indigo-600/5 to-purple-600/5"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* 主要內容 - 保持不變 */}
      <div className="w-full max-w-md m-8 space-y-8 relative z-10 px-4">
        {/* Logo 和標題區域 - 保持不變 */}
        <div className="text-center space-y-6">
          <div className="flex justify-center">
            <BrandIcon className="h-20 w-20 rounded-3xl shadow-2xl shadow-blue-500/30 ring-4 ring-white/20" />
          </div>
          <div className="space-y-3">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-800 via-blue-800 to-indigo-800 bg-clip-text text-transparent">
              {t('login.brand')}
            </h1>
            <p className="text-slate-600 text-lg font-medium">{t('login.tagline')}</p>
          </div>
        </div>

        {/* 登入/註冊表單卡片 */}
        <Card className="backdrop-blur-xl bg-white/95 border-0 shadow-2xl shadow-blue-500/10 ring-1 ring-white/20">
          <CardHeader className="space-y-3 text-center pb-6">
            <CardTitle className="text-2xl font-bold text-slate-800 flex items-center justify-center gap-3">
              <div className="p-2 bg-blue-100 rounded-full">
                <User size={20} className="text-blue-600" />
              </div>
              {t('login.welcome')}
            </CardTitle>
            <CardDescription className="text-slate-600 text-base">
              {t('login.intro')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pb-8">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login" className="flex items-center gap-2">
                  <LogIn size={16} />
                  {t('login.tab')}
                </TabsTrigger>
                <TabsTrigger value="signup" className="flex items-center gap-2">
                  <UserPlus size={16} />
                  {t('signup.tab')}
                </TabsTrigger>
              </TabsList>

              {/* 登入頁籤內容 */}
              <TabsContent value="login" className="space-y-4 mt-6">
                {showUserNotFoundAlert && (
                  <Alert className="border-amber-200 bg-amber-50">
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                    <AlertDescription className="text-amber-800">
                      {t('login.notFoundAlert')}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Google 登入按鈕 (登入頁籤內) */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full h-12 border-2 border-slate-300 hover:border-blue-500 text-slate-700 hover:text-blue-600 text-base font-semibold rounded-xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <div className="flex items-center justify-center space-x-3">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>{t('login.google')}</span>
                  </div>
                </Button>

                <p className="text-xs leading-relaxed text-slate-600"><LegalText text="google" /></p>

                {/* 分隔線 (登入頁籤內) */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-slate-600">{t('login.divider')}</span>
                  </div>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-semibold text-slate-700">
                      {t('fields.email')}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder={t('fields.emailPlaceholder')}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 text-base bg-white border-2 border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl px-4 transition-all duration-200"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-semibold text-slate-700">
                      {t('fields.password')}
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder={t('fields.passwordPlaceholder')}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 text-base bg-white border-2 border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl px-4 pr-12 transition-all duration-200"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={t(showPassword ? 'fields.hidePassword' : 'fields.showPassword')}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600 transition-colors duration-200 p-1"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      className="w-full h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-base font-semibold rounded-xl shadow-xl shadow-blue-500/25 hover:shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <div className="flex items-center justify-center space-x-3">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          <span>{t('login.submitting')}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center space-x-2">
                          <LogIn size={20} />
                          <span>{t('login.submit')}</span>
                        </div>
                      )}
                    </Button>
                  </div>
                </form>
              </TabsContent>

              {/* 註冊頁籤內容 */}
              <TabsContent value="signup" className="space-y-4 mt-6">
                <ConsentCheckbox text="account" checked={agreed} onChange={setAgreed} missing={consentMissing} />

                {/* Google 註冊按鈕 (註冊頁籤內) */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGoogleSignUp}
                  disabled={isLoading}
                  className="w-full h-12 border-2 border-slate-300 hover:border-blue-500 text-slate-700 hover:text-blue-600 text-base font-semibold rounded-xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <div className="flex items-center justify-center space-x-3">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>{t('signup.google')}</span>
                  </div>
                </Button>

                {/* 分隔線 (註冊頁籤內) */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-slate-600">{t('login.divider')}</span>
                  </div>
                </div>

                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-sm font-semibold text-slate-700">
                      {t('signup.fullName')}
                    </Label>
                    <Input
                      id="fullName"
                      type="text"
                      placeholder={t('signup.fullNamePlaceholder')}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-12 text-base bg-white border-2 border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl px-4 transition-all duration-200"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-sm font-semibold text-slate-700">
                      {t('fields.email')}
                    </Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder={t('fields.emailPlaceholder')}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 text-base bg-white border-2 border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl px-4 transition-all duration-200"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-sm font-semibold text-slate-700">
                      {t('fields.password')}
                    </Label>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        placeholder={t('signup.passwordPlaceholder', { min: MIN_PASSWORD_LENGTH })}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 text-base bg-white border-2 border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl px-4 pr-12 transition-all duration-200"
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={t(showPassword ? 'fields.hidePassword' : 'fields.showPassword')}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600 transition-colors duration-200 p-1"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm-password" className="text-sm font-semibold text-slate-700">
                      {t('signup.confirmPassword')}
                    </Label>
                    <div className="relative">
                      <Input
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder={t('signup.confirmPasswordPlaceholder')}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="h-12 text-base bg-white border-2 border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl px-4 pr-12 transition-all duration-200"
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        aria-label={t(showConfirmPassword ? 'fields.hidePassword' : 'fields.showPassword')}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600 transition-colors duration-200 p-1"
                      >
                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      className="w-full h-12 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white text-base font-semibold rounded-xl shadow-xl shadow-green-500/25 hover:shadow-2xl hover:shadow-green-500/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <div className="flex items-center justify-center space-x-3">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          <span>{t('signup.submitting')}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center space-x-2">
                          <UserPlus size={20} />
                          <span>{t('signup.submit')}</span>
                        </div>
                      )}
                    </Button>
                  </div>
                </form>
              </TabsContent>
            </Tabs>

            {/* 忘記密碼連結保持在底部，因為它與電子郵件/密碼登入更相關 */}
            <div className="text-center border-t border-slate-100 pt-6">
              <button
                type="button"
                onClick={() => setForgotPasswordOpen(true)}
                className="text-blue-600 hover:text-blue-700 text-sm font-semibold transition-colors duration-200 hover:underline decoration-2 underline-offset-4"
              >
                {t('login.forgot')}
              </button>
            </div>
            <ForgotPasswordDialog
              open={forgotPasswordOpen}
              onOpenChange={setForgotPasswordOpen}
              defaultEmail={email}
            />
          </CardContent>
        </Card>

        {/* 底部資訊 - 保持不變 */}
        <div className="text-center space-y-4">
          <p className="text-slate-600 text-sm font-medium">
            {t('login.copyright')}
          </p>
          <LegalLinks className="justify-center" />
        </div>
      </div>
    </div>
  );
};

export default Login;