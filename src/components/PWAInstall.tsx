import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Download, Smartphone } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PWAInstallContextValue {
  isInstalled: boolean;
  installApp: () => Promise<void>;
}

const PWAInstallContext = createContext<PWAInstallContextValue | null>(null);

const getPlatformInstruction = (t: (key: string) => string) => {
  const userAgent = navigator.userAgent;
  const isAppleMobile = /iPhone|iPad|iPod/.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isAppleMobile) return t("installIosDescription");
  if (/Android/i.test(userAgent)) return t("installAndroidDescription");
  return t("installDesktopDescription");
};

export const PWAInstallProvider = ({ children }: { children: ReactNode }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const updateInstalledState = () => {
      const isStandalone = standaloneQuery.matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      setIsInstalled(isStandalone);
    };

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setHelpOpen(false);
    };

    updateInstalledState();
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    standaloneQuery.addEventListener("change", updateInstalledState);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      standaloneQuery.removeEventListener("change", updateInstalledState);
    };
  }, []);

  const installApp = async () => {
    if (!deferredPrompt) {
      setHelpOpen(true);
      return;
    }

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === "accepted") setIsInstalled(true);
  };

  return (
    <PWAInstallContext.Provider value={{ isInstalled, installApp }}>
      {children}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="items-center text-center sm:text-center">
            <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Smartphone className="h-7 w-7" aria-hidden="true" />
            </div>
            <DialogTitle>{t("installAppTitle")}</DialogTitle>
            <DialogDescription>{t("installAppDescription")}</DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
            {getPlatformInstruction(t)}
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setHelpOpen(false)}>
              {t("close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PWAInstallContext.Provider>
  );
};

interface InstallAppButtonProps {
  className?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  onClick?: () => void;
}

export const InstallAppButton = ({
  className,
  variant = "outline",
  size = "sm",
  onClick,
}: InstallAppButtonProps) => {
  const context = useContext(PWAInstallContext);
  const { t } = useLanguage();

  if (!context) throw new Error("InstallAppButton must be used within PWAInstallProvider");
  if (context.isInstalled) return null;

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      aria-label={t("installApp")}
      className={cn(
        "group h-auto min-h-11 justify-start gap-3 rounded-2xl border-primary/25 bg-gradient-to-r from-card via-card to-primary/5 px-2.5 py-1.5 text-foreground shadow-sm shadow-primary/10 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/5 hover:text-foreground hover:shadow-md hover:shadow-primary/15 active:translate-y-0",
        className,
      )}
      onClick={() => {
        void context.installApp();
        onClick?.();
      }}
    >
      <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/75 text-primary-foreground shadow-sm shadow-primary/20">
        <Download
          className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full border-2 border-card bg-accent" />
      </span>
      <span className="flex min-w-0 flex-col items-start gap-0.5 leading-none">
        <span className="text-xs font-bold tracking-wide">{t("installApp")}</span>
        <span className="text-[10px] font-medium text-muted-foreground">
          {t("installAppCaption")}
        </span>
      </span>
    </Button>
  );
};