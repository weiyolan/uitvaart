"use client";

/* The corporate site: provider + sections in document order + overlays.
   Stylesheets are imported here, in this order, because the split files keep
   the original cascade only when loaded base-first in document order. */
import "./styles/base.css";
import "./styles/header.css";
import "./styles/menu.css";
import "./styles/hero.css";
import "./styles/services.css";
import "./styles/clients.css";
import "./styles/work.css";
import "./styles/approach.css";
import "./styles/quote-teaser.css";
import "./styles/voices.css";
import "./styles/about.css";
import "./styles/faq.css";
import "./styles/contact.css";
import "./styles/footer.css";
import "./styles/case.css";
import "./styles/mobile-bar.css";
import "./styles/lightbox.css";
import "./styles/quote-builder.css";
import "./styles/toast.css";
import "./styles/cursor.css";
import "./styles/swipe.css";

import { SiteArrived } from "@/components/entry/TransitionCurtain";
import type { CorporateContent } from "./content/types";
import { CorpProvider } from "./state/CorpProvider";
import { useGlobalFx } from "./fx/global";
import { Preloader } from "./sections/Preloader";
import { Header } from "./sections/Header";
import { Menu } from "./sections/Menu";
import { Hero } from "./sections/Hero";
import { Services, ServicesZoomFrame } from "./sections/Services";
import { Clients } from "./sections/Clients";
import { Work } from "./sections/Work";
import { Approach } from "./sections/Approach";
import { QuoteTeaser } from "./sections/QuoteTeaser";
import { Voices } from "./sections/Voices";
import { About } from "./sections/About";
import { Faq } from "./sections/Faq";
import { Contact } from "./sections/Contact";
import { Footer } from "./sections/Footer";
import { MobileBar } from "./sections/MobileBar";
import { CaseOverlay, CaseSheet } from "./overlays/CaseOverlay";
import { Lightbox } from "./overlays/Lightbox";
import { QuoteBuilder } from "./overlays/QuoteBuilder";
import { Toast } from "./overlays/Toast";
import { Cursor } from "./overlays/Cursor";

function Site() {
  useGlobalFx();
  return (
    <>
      <SiteArrived site="corporate" />
      <Preloader />
      <Header />
      <Menu />
      <ServicesZoomFrame />
      <main id="top">
        <Hero />
        <Services />
        <Clients />
        <Work />
        <Approach />
        <QuoteTeaser />
        <Voices />
        <About />
        <Faq />
      </main>
      <Contact />
      <Footer />
      <CaseSheet />
      <MobileBar />
      <CaseOverlay />
      <Lightbox />
      <QuoteBuilder />
      <Toast />
      <Cursor />
    </>
  );
}

/** `initialCase`: slug of a case to open on load (/corporate/work/[slug]). */
export function CorporateSite({ content, initialCase }: { content: CorporateContent; initialCase?: string }) {
  return (
    <CorpProvider content={content} initialCase={initialCase}>
      <Site />
    </CorpProvider>
  );
}
