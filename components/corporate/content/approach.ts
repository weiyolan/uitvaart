/* Approach section content ("five steps"). Owned by sections/Approach.
   Defaults = the design's copy (EN), from the engine's STEPS data and the
   section texts it built. */
import type { Heading } from "./types";

export type ApproachStep = {
  title: string;
  /** Small mono kicker on the panel ("What you can count on"). */
  kicker: string;
  paragraphs: string[];
  /** Label / value rows under the paragraphs (may be empty). */
  facts: [string, string][];
};

export type ApproachContent = {
  /** Section label number, "(04)". */
  num: string;
  /** Section label, "Approach". */
  label: string;
  heading: Heading;
  lead: string;
  /** Rail CTA: mono kicker + line. */
  ctaKicker: string;
  ctaText: string;
  steps: ApproachStep[];
};

export const APPROACH_DEFAULTS: ApproachContent = {
  num: "(04)",
  label: "Approach",
  heading: ["Let’s ", "talk", ""],
  lead: "Every project starts with a conversation. I work in five steps, the same every time, so you know exactly where we stand at every moment. Each step shows what I need from you, and when your event is close, I move fast.",
  ctaKicker: "Reach me directly",
  ctaText: "Start the first step here, and get in contact!",
  steps: [
    {
      title: "First contact & briefing",
      kicker: "Start here · I reply within one working day",
      paragraphs: [
        "You call or e-mail me, and we talk through your event: what you need, who will be there and where the images will be used. We do this on that first call, or in a video call when your project needs a more detailed briefing. The quote builder gives me your details up front, so I come prepared.",
      ],
      facts: [],
    },
    {
      title: "Quotation & deposit",
      kicker: "What you can count on",
      paragraphs: [
        "I finalise your quotation by e-mail, with the scope, the turnaround, the licence and the price. You approve it by paying a 30% deposit, and from that moment the date is reserved for you.",
      ],
      facts: [
        ["Reply", "Within one working day"],
        ["Back-up", "A photographer of equal standing, or a full refund"],
      ],
    },
    {
      title: "The event",
      kicker: "What I need from you",
      paragraphs: [
        "On the day, I bring everything the job needs and cover every speaker, sponsor and must-have shot, discreetly and a step ahead of the programme.",
        "To make that possible, I ask for your schedule or shot list one working day ahead, and a contact person on site who arranges the access passes, accreditation and parking. On days over six hours, I take a 30-minute break.",
      ],
      facts: [],
    },
    {
      title: "Editing & delivery",
      kicker: "What you receive",
      paragraphs: [
        "I edit the images to the turnaround you chose. Hero rushes arrive the same evening, and the full gallery follows in a secure online gallery, in two resolutions.",
        "You receive every image as a print JPEG at 300 dpi and as a web JPEG at 2048 px, and I keep every RAW file for 12 months.",
      ],
      facts: [],
    },
    {
      title: "Payment & use",
      kicker: "Your licence",
      paragraphs: [
        "You pay the remaining 70%, and the images are yours to use to the full, within the licence in your quotation.",
        "The standard licence covers your own channels for 12 months. Paid campaigns, print and third parties need an upgrade, which you can also add after delivery.",
      ],
      facts: [],
    },
  ],
};
