import { authRedirectBase } from "@/lib/authRedirect";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Lock, Mail, User, Loader2, KeyRound, Phone, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { SEOHead } from "@/components/SEOHead";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMobileNumber, type PhoneCountry } from "@/lib/phoneNumber";

type AuthStep = "login" | "signup" | "verify-email-otp" | "forgot-password" | "reset-sent" | "phone-login" | "phone-verify";

const Auth = () => {
  const [step, setStep] = useState<AuthStep>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>("nepal");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [pendingSignupData, setPendingSignupData] = useState<{email: string; password: string; fullName: string} | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate("/");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast({ title: "Google sign-in failed", description: String(result.error), variant: "destructive" });
        return;
      }
      if (result.redirected) return;
    } catch (error: any) {
      toast({ title: "Google sign-in failed", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("apple", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast({ title: "Apple sign-in failed", description: String(result.error), variant: "destructive" });
      }
      if (result.redirected) return;
    } catch (error: any) {
      toast({ title: "Apple sign-in failed", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Phone OTP uses Lovable Cloud's native phone sign-in (signInWithOtp / verifyOtp).
  // Email flows use native auth (signup, password sign-in, password reset) through
  // Lovable's managed email infrastructure (no custom OTP, no Resend dependency).
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${authRedirectBase()}/`,
          data: { full_name: fullName },
        },
      });

      if (error) throw error;

      // If email confirmation is disabled, the user is signed in immediately.
      if (data.session) {
        toast({ title: "Account created!", description: "You're all set." });
        navigate("/");
        return;
      }

      // Otherwise prompt user to confirm via the email link.
      setPendingSignupData({ email, password, fullName });
      toast({
        title: "Check your inbox",
        description: "We sent a confirmation link to your email. Click it to activate your account.",
      });
      setStep("reset-sent");
    } catch (error: any) {
      toast({ title: "Sign-up failed", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Kept for the (now unused) 6-digit email verification UI — falls back to resend confirmation link.
  const handleVerifyEmailOtp = async () => {
    toast({
      title: "Use the email link",
      description: "Open the confirmation link we just sent to your inbox.",
    });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      toast({ title: "Welcome back!", description: "You've successfully logged in." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${authRedirectBase()}/reset-password`,
      });

      if (error) throw error;

      toast({
        title: "Reset link sent!",
        description: "Check your email for the password reset link.",
      });
      setStep("reset-sent");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const formattedPhone = formatMobileNumber(phone, phoneCountry);
    if (!formattedPhone) {
      toast({
        title: "Invalid phone number",
        description: phoneCountry === "india"
          ? "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
          : "Enter a valid 10-digit Nepal mobile number.",
        variant: "destructive",
      });
      return;
    }
    
    setLoading(true);

    try {
      const { error, data } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
        options: { channel: "sms" },
      });

      if (error) throw error;
      void data;

      toast({
        title: "OTP sent!",
        description: `A 6-digit verification code has been sent to ${formattedPhone}`,
      });
      
      setStep("phone-verify");
    } catch (error: any) {
      toast({ 
        title: "Failed to send OTP", 
        description: error.message || "An error occurred while sending OTP", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    if (otpCode.length !== 6) {
      toast({ title: "Invalid OTP", description: "Please enter the 6-digit code.", variant: "destructive" });
      return;
    }

    const formattedPhone = formatMobileNumber(phone, phoneCountry);
    if (!formattedPhone) {
      toast({ title: "Invalid phone number", description: "Enter your phone number again.", variant: "destructive" });
      setStep("phone-login");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otpCode,
        type: "sms",
      });

      if (error) throw error;

      toast({ title: "Welcome!", description: "You've successfully logged in via phone." });
      navigate("/");
    } catch (error: any) {
      toast({ title: "Verification failed", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);

    try {
      if (step === "phone-verify") {
        const formattedPhone = formatMobileNumber(phone, phoneCountry);
        if (!formattedPhone) {
          toast({ title: "Invalid phone number", description: "Enter your phone number again.", variant: "destructive" });
          setStep("phone-login");
          return;
        }
        const { error } = await supabase.auth.signInWithOtp({
          phone: formattedPhone,
          options: { channel: "sms" },
        });
        if (error) throw error;
      } else if (step === "verify-email-otp") {
        const { error } = await supabase.auth.resend({
          type: "signup",
          email: pendingSignupData?.email || email,
          options: { emailRedirectTo: `${authRedirectBase()}/` },
        });
        if (error) throw error;
      }
      toast({ title: "OTP Resent!", description: "A new verification code has been sent." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const renderOtpVerification = (type: "email" | "phone") => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-center mb-4">
        <div className="p-4 rounded-full bg-accent/10">
          <KeyRound className="h-8 w-8 text-accent" />
        </div>
      </div>
      
      <p className="text-center text-sm text-muted-foreground">
        We've sent a 6-digit code to{" "}
        <strong>{type === "email" ? (pendingSignupData?.email || email) : phone}</strong>
      </p>

      <div className="flex justify-center">
        <InputOTP value={otpCode} onChange={setOtpCode} maxLength={6}>
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <Button
        onClick={type === "email" ? handleVerifyEmailOtp : handleVerifyPhoneOtp}
        className="w-full"
        disabled={loading || otpCode.length !== 6}
      >
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {loading ? "Verifying..." : "Verify Code"}
      </Button>

      <div className="text-center space-y-2">
        <button onClick={handleResendOtp} disabled={loading} className="text-sm text-accent hover:underline">
          Didn't receive code? Resend
        </button>
        <br />
        <button
          onClick={() => { setStep("login"); setOtpCode(""); setPendingSignupData(null); }}
          className="text-sm text-muted-foreground hover:text-foreground flex items-center justify-center gap-1 mx-auto"
        >
          <ArrowLeft className="h-3 w-3" /> Back to login
        </button>
      </div>
    </motion.div>
  );

  return (
    <>
    <SEOHead
      title="Sign In or Create an Account"
      description="Sign in or create an account to comment, save articles and follow updates from Mayor Ajmal Akhtar Azad's office."
      url="/auth"
      noIndex
    />
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/20 via-background to-secondary/20 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="glass-card p-8 rounded-2xl shadow-2xl">
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
            >
              <h1 className="text-3xl font-bold bg-gradient-to-r from-accent to-blue-400 bg-clip-text text-transparent">
                Ajmal Vision News
              </h1>
              <p className="text-muted-foreground mt-2">
                {step === "login" && "Welcome back"}
                {step === "signup" && "Create your account"}
                {step === "verify-email-otp" && "Verify your email"}
                {step === "forgot-password" && "Reset your password"}
                {step === "reset-sent" && "Check your email"}
                {step === "phone-login" && "Login with phone"}
                {step === "phone-verify" && "Verify your phone"}
              </p>
            </motion.div>
          </div>

          <AnimatePresence mode="wait">
            {/* Email OTP Verification */}
            {step === "verify-email-otp" && renderOtpVerification("email")}
            
            {/* Phone OTP Verification */}
            {step === "phone-verify" && renderOtpVerification("phone")}

            {/* Forgot Password */}
            {step === "forgot-password" && (
              <motion.form
                key="forgot"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleForgotPassword}
                className="space-y-4"
              >
                <div>
                  <Label htmlFor="reset-email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>

                <button
                  type="button"
                  onClick={() => setStep("login")}
                  className="w-full text-sm text-muted-foreground hover:text-foreground flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="h-3 w-3" /> Back to login
                </button>
              </motion.form>
            )}

            {/* Reset Sent Confirmation */}
            {step === "reset-sent" && (
              <motion.div
                key="reset-sent"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-4"
              >
                <div className="p-4 rounded-full bg-green-500/10 inline-block">
                  <Mail className="h-8 w-8 text-green-500" />
                </div>
                <h3 className="font-semibold">Check your email</h3>
                <p className="text-sm text-muted-foreground">
                  We've sent a password reset link to <strong>{email}</strong>
                </p>
                <Button onClick={() => setStep("login")} variant="outline" className="w-full">
                  Back to Login
                </Button>
              </motion.div>
            )}

            {/* Phone Login */}
            {step === "phone-login" && (
              <motion.form
                key="phone"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handlePhoneLogin}
                className="space-y-4"
              >
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="flex items-center gap-2">
                    <Select value={phoneCountry} onValueChange={(value) => setPhoneCountry(value as PhoneCountry)}>
                      <SelectTrigger aria-label="Country calling code" className="w-[142px] shrink-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nepal">Nepal (+977)</SelectItem>
                        <SelectItem value="india">India (+91)</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="relative min-w-0 flex-1">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder={phoneCountry === "india" ? "9876543210" : "98XXXXXXXX"}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="pl-10"
                      required
                    />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Enter 10 digits; the selected country code is added automatically.
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {loading ? "Sending OTP..." : "Send OTP"}
                </Button>

                <button
                  type="button"
                  onClick={() => setStep("login")}
                  className="w-full text-sm text-muted-foreground hover:text-foreground flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="h-3 w-3" /> Back to email login
                </button>
              </motion.form>
            )}

            {/* Login/Signup Forms */}
            {(step === "login" || step === "signup") && (
              <motion.div
                key="main"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Tabs value={step} onValueChange={(v) => setStep(v as "login" | "signup")} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="login">Sign In</TabsTrigger>
                    <TabsTrigger value="signup">Sign Up</TabsTrigger>
                  </TabsList>

                  <TabsContent value="login">
                    <motion.form
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      onSubmit={handleLogin}
                      className="space-y-4"
                    >
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-10"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="password">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="pl-10 pr-10"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <button
                          type="button"
                          onClick={() => setStep("forgot-password")}
                          className="text-accent hover:underline"
                        >
                          Forgot password?
                        </button>
                        <button
                          type="button"
                          onClick={() => setStep("phone-login")}
                          className="text-accent hover:underline flex items-center gap-1"
                        >
                          <Phone className="h-3 w-3" /> Login with phone
                        </button>
                      </div>

                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {loading ? "Signing in..." : "Sign In"}
                      </Button>

                      <div className="relative my-4">
                        <Separator />
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs text-muted-foreground">or</span>
                      </div>

                      <Button type="button" variant="outline" className="w-full gap-2" onClick={handleGoogleSignIn} disabled={loading}>
                        <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                        Continue with Google
                      </Button>

                      <Button type="button" variant="outline" className="w-full gap-2" onClick={handleAppleSignIn} disabled={loading}>
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8.98-.2 1.92-.86 3.24-.77 1.58.13 2.77.75 3.55 1.9-3.27 1.96-2.5 6.27.52 7.47-.6 1.58-1.37 3.15-2.39 3.57zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
                        Continue with Apple
                      </Button>
                    </motion.form>
                  </TabsContent>

                  <TabsContent value="signup">
                    <motion.form
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      onSubmit={handleSignup}
                      className="space-y-4"
                    >
                      <div>
                        <Label htmlFor="fullName">Full Name</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="fullName"
                            type="text"
                            placeholder="John Doe"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="pl-10"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="signupEmail">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="signupEmail"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-10"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="signupPassword">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="signupPassword"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="pl-10 pr-10"
                            required
                            minLength={6}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Minimum 6 characters
                        </p>
                      </div>

                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {loading ? "Creating account..." : "Create Account"}
                      </Button>

                      <div className="relative my-4">
                        <Separator />
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs text-muted-foreground">or</span>
                      </div>

                      <Button type="button" variant="outline" className="w-full gap-2" onClick={handleGoogleSignIn} disabled={loading}>
                        <svg className="h-4 w-4" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                        Continue with Google
                      </Button>

                      <Button type="button" variant="outline" className="w-full gap-2" onClick={handleAppleSignIn} disabled={loading}>
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8.98-.2 1.92-.86 3.24-.77 1.58.13 2.77.75 3.55 1.9-3.27 1.96-2.5 6.27.52 7.47-.6 1.58-1.37 3.15-2.39 3.57zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
                        Continue with Apple
                      </Button>
                    </motion.form>
                  </TabsContent>
                </Tabs>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
    </>
  );
};

export default Auth;
