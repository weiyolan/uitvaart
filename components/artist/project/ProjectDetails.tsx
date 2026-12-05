"use client";
import { useAppContext } from "../context/ArtistApp";
import { Span } from "./ProjectHeader";

type Credits = {
  date?: string | null;
  location?: string;
  album?: string | null;
  directed?: string[] | null;
  produced?: string[] | null;
  designed?: string[] | null;
  created?: string[] | null;
  developed?: string[] | null;
  commissioned?: string[] | null;
  artist?: string[] | null;
};

/** Credits column (every role that has data) + the project description. */
export default function ProjectDetails({ credits, description }: { credits: Credits; description: string }) {
  const { t } = useAppContext();
  const c = credits;
  const has = (a?: string[] | null): a is string[] => !!a && a.length > 0;
  return (
    <div className="flex flex-col md:flex-row md:justify-between gap-6 md:gap-10 relative mb-16">
      <div className="relative flex flex-col gap-4 md:basis-1/3  font-serif ">
        {c.date ? <Detail title={t.projectYear} text={[c.date.slice(0, 4)]} /> : null}
        {c.location ? <Detail title={t.projectLocation} text={[c.location]} /> : null}
        {c.album ? <Detail title={t.projectAlbum} text={[c.album]} /> : null}
        {has(c.directed) ? <Detail title={t.projectDirected} text={c.directed} /> : null}
        {has(c.produced) ? <Detail title={t.projectProduced} text={c.produced} /> : null}
        {has(c.designed) ? <Detail title={t.projectDesigned} text={c.designed} /> : null}
        {has(c.created) ? <Detail title={t.projectCreated} text={c.created} /> : null}
        {has(c.developed) ? <Detail title={t.projectDeveloped} text={c.developed} /> : null}
        {has(c.commissioned) ? <Detail title={t.projectCommissioned} text={c.commissioned} /> : null}
        {has(c.artist) ? <Detail title={c.artist.length > 1 ? t.projectArtists : t.projectArtist} text={c.artist} /> : null}
      </div>

      <p className="text-base w-full max-w-3xl md:basis-2/3 font-normal text-justify whitespace-pre-wrap first-letter:float-left first-letter:text-4xl first-letter:pr-2 first-letter:font-normal first-letter:uppercase first-letter:font-serif">
        {description}
      </p>
    </div>
  );
}

function Detail({ title, text }: { title: string; text: string[] }) {
  const { t } = useAppContext();
  const string = text.length === 1 ? text[0] : text.slice(0, -1).join(", ") + t.projectAnd + text[text.length - 1];
  return (
    <h3 className=" font-mono ">
      {title + ": "}
      <Span detail text={string} />
    </h3>
  );
}
