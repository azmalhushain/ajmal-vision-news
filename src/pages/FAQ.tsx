import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock3, MapPin, MessageCircleQuestion, Search } from "lucide-react";
import { motion } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Footer } from "@/components/Footer";
import { PageTransition } from "@/components/PageTransition";
import { SEOHead } from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";

type FAQCategory = "general" | "services" | "updates";

const FAQ = () => {
  const { t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<"all" | FAQCategory>("all");
  const [search, setSearch] = useState("");

  const { data: contactInfo } = useQuery({
    queryKey: ["faq-contact-info"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_content")
        .select("office_address, office_hours")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const hours = contactInfo?.office_hours?.trim();
  const questions = useMemo(() => [
    { id: "hours", category: "general" as const, question: t("faqHoursQuestion"), answer: hours ? `${t("faqHoursAnswer")} ${hours}` : t("faqHoursUnavailable") },
    { id: "address", category: "general" as const, question: t("faqAddressQuestion"), answer: t("faqAddressAnswer") },
    { id: "services", category: "services" as const, question: t("faqServicesQuestion"), answer: t("faqServicesAnswer") },
    { id: "documents", category: "services" as const, question: t("faqDocumentsQuestion"), answer: t("faqDocumentsAnswer") },
    { id: "updates", category: "updates" as const, question: t("faqUpdatesQuestion"), answer: t("faqUpdatesAnswer") },
    { id: "feedback", category: "updates" as const, question: t("faqFeedbackQuestion"), answer: t("faqFeedbackAnswer") },
  ], [hours, t]);

  const categories = [
    { id: "all" as const, label: t("faqCategoryAll") },
    { id: "general" as const, label: t("faqCategoryGeneral") },
    { id: "services" as const, label: t("faqCategoryServices") },
    { id: "updates" as const, label: t("faqCategoryUpdates") },
  ];

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleQuestions = questions.filter((item) => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const matchesSearch = !normalizedSearch || `${item.question} ${item.answer}`.toLocaleLowerCase().includes(normalizedSearch);
    return matchesCategory && matchesSearch;
  });

  return (
    <PageTransition>
      <SEOHead
        title="Municipal Services FAQ — Bhokraha Narsingh Municipality"
        description="Find answers about municipal office hours, local services, documents, official updates, and how to contact Bhokraha Narsingh Municipality."
        url="/faq"
        keywords="Bhokraha Narsingh Municipality FAQ, municipal services, office hours, Sunsari, Nepal"
      />
      <main className="min-h-screen pt-24">
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-background via-background to-secondary/70 py-16 sm:py-20 lg:py-24">
          <div className="pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-accent/10 blur-3xl" />
          <div className="container relative mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="mx-auto max-w-3xl text-center"
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-accent">
                <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
                {t("faqEyebrow")}
              </div>
              <h1 className="text-balance text-4xl font-black tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                {t("faqTitle")}
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                {t("faqDescription")}
              </p>
              <div className="relative mx-auto mt-8 max-w-xl">
                <label htmlFor="faq-search" className="sr-only">{t("faqSearch")}</label>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="faq-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("faqSearch")}
                  className="h-14 rounded-2xl border-border/70 bg-card/80 pl-12 text-base shadow-lg shadow-black/5 backdrop-blur-xl"
                />
              </div>
            </motion.div>
          </div>
        </section>

        <section className="py-12 sm:py-16">
          <div className="container mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
            <div>
              <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label={t("faqCategoryAll")}>
                {categories.map((category) => (
                  <Button
                    key={category.id}
                    type="button"
                    variant={activeCategory === category.id ? "default" : "outline"}
                    onClick={() => setActiveCategory(category.id)}
                    aria-pressed={activeCategory === category.id}
                    className="min-h-11 rounded-full px-4"
                  >
                    {category.label}
                  </Button>
                ))}
              </div>

              {visibleQuestions.length ? (
                <Accordion type="single" collapsible className="overflow-hidden rounded-3xl border border-border/70 bg-card/70 px-5 shadow-xl shadow-black/5 backdrop-blur-xl sm:px-7">
                  {visibleQuestions.map((item, index) => (
                    <AccordionItem key={item.id} value={item.id} className={index === visibleQuestions.length - 1 ? "border-b-0" : ""}>
                      <AccordionTrigger className="min-h-16 gap-5 py-5 text-left text-base font-semibold leading-6 text-foreground hover:no-underline hover:text-accent sm:text-lg">
                        <span className="flex items-start gap-4">
                          <span className="mt-0.5 font-mono text-xs font-bold tracking-wider text-accent/80">{String(index + 1).padStart(2, "0")}</span>
                          <span>{item.question}</span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="pb-6 pl-10 pr-2 text-sm leading-7 text-muted-foreground sm:text-base">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              ) : (
                <div className="rounded-3xl border border-dashed border-border bg-card/50 px-6 py-12 text-center text-muted-foreground">
                  <Search className="mx-auto mb-4 h-7 w-7 text-accent" aria-hidden="true" />
                  <p>{t("faqNoResults")}</p>
                </div>
              )}
            </div>

            <aside className="space-y-4">
              <div className="glass-card rounded-3xl border border-accent/20 p-6 sm:p-7">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                  <Clock3 className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-bold text-foreground">{t("officeHours")}</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {hours || t("faqHoursUnavailable")}
                </p>
                {contactInfo?.office_address?.trim() && (
                  <div className="mt-5 flex items-start gap-3 border-t border-border/70 pt-5 text-sm leading-6 text-muted-foreground">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="whitespace-pre-line">{contactInfo.office_address}</span>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-border bg-secondary/60 p-6 sm:p-7">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">{t("faqEyebrow")}</p>
                <h2 className="mt-3 text-2xl font-bold text-foreground">{t("faqStillNeedHelp")}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("faqStillNeedHelpDescription")}</p>
                <Button asChild className="mt-6 min-h-11 w-full rounded-xl">
                  <Link to="/contact">
                    {t("faqContactOffice")}
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </aside>
          </div>
        </section>
        <Footer />
      </main>
    </PageTransition>
  );
};

export default FAQ;