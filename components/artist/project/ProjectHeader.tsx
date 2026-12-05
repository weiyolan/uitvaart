"use client";
import Link from "next/link";
import { IoArrowBack } from "react-icons/io5";
import { AiFillCaretLeft, AiFillCaretRight } from "react-icons/ai";
import { useAppContext } from "../context/ArtistApp";
import Line from "../shell/Line";

export default function ProjectHeader({
  title,
  subTitle,
  by,
  partnerLink,
  category,
  prevSlug,
  nextSlug,
}: {
  title: string;
  subTitle?: string | null;
  by?: string | null;
  partnerLink?: string | null;
  category: string;
  prevSlug: string;
  nextSlug: string;
}) {
  const { t, href } = useAppContext();
  return (
    <>
      <nav className="flex mt-16 md:mt-20 lg:gap-12 justify-between text-sm">
        {/* =======================BACK TO GALLERY======================= */}
        <Link title={t.projectBack} className="group relative flex gap-1 items-center w-fit h-fit font-mono font-normal transition-all " href={href(`/${category}`)}>
          <Arrow />
          <div>{t.projectBack}</div>
        </Link>
        <div className="flex font-mono font-normal gap-4 mr-auto">
          {/* =======================PREVIOUS======================= */}
          <Link title={t.projectPrevTitle} className="hidden group transition-all md:flex items-center gap-1 w-fit h-fit" href={href(`/${category}/${prevSlug}`)}>
            <AiFillCaretLeft className="fill-foreground opacity-100 w-3 h-3 transition-all group-hover:-translate-x-1 group-hover:scale-105" />
            <div>{t.projectPrev}</div>
          </Link>
          {/* =======================NEXT======================= */}
          <Link title={t.projectNextTitle} className="hidden group transition-all md:flex items-center gap-1 w-fit h-fit" href={href(`/${category}/${nextSlug}`)}>
            <div>{t.projectNext}</div>
            <AiFillCaretRight className="fill-foreground opacity-100 w-3 h-3 transition-all group-hover:translate-x-1 group-hover:scale-105" />
          </Link>
        </div>
      </nav>
      <div className="relative text-5xl md:text-7xl font-serif flex-col w-fit  text-foreground">
        <h1>
          {title}
          {subTitle ? <Span text={` (${subTitle})`} /> : null}
        </h1>
        {by ? (
          <h2>
            <Span text={t.projectBy} />
            {/* the credited person/company links to its site when the project has a partnerLink */}
            <a
              className={`w-fit relative inline-flex ${partnerLink ? "group" : "select-none cursor-default"}`}
              title={partnerLink ? t.projectVisit : undefined}
              target="_blank"
              href={partnerLink || undefined}
              rel="noopener noreferrer">
              <div>
                {by}
                <Line className="w-0 group-hover:w-full border-transparent  group-hover:border-b-foreground group-focus:w-full transition-all duration-300" />
              </div>
            </a>
          </h2>
        ) : null}
      </div>
    </>
  );
}

export function Span({ text, detail }: { text: string; detail?: boolean }) {
  return <span className={`font-mono font-medium  ${detail ? " " : " text-sm"}`}>{text}</span>;
}

function Arrow() {
  return (
    <span className="block duration-300 relative  w-10 h-5 overflow-hidden -ml-4 ">
      <span className="absolute duration-300 top-1/2 right-0 -translate-y-1/2 group-hover:-translate-x-full group-hover:scale-105 group-hover:opacity-0 opacity-100">
        <IoArrowBack className="text-inherit fill-inherit text-xl md:text-xl" />
      </span>
      <span className="absolute duration-300 top-1/2 right-0 -translate-y-1/2 group-hover:-translate-x-1/4 group-hover:scale-105 group-hover:opacity-100 translate-x-[100%] opacity-0">
        <IoArrowBack className="text-inherit fill-inherit text-xl md:text-xl" />
      </span>
    </span>
  );
}
