"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Box, Button, Card, Container, Flex, Grid, Heading, Spinner, Stack, Text, useToast } from "@sanity/ui";
import { CheckmarkCircleIcon, EnvelopeIcon, LaunchIcon, PresentationIcon, RocketIcon, TaskIcon } from "@sanity/icons";
import { useClient, useCurrentUser } from "sanity";
import { useRouter } from "sanity/router";
import { apiVersion } from "../env";
import { SITES } from "../sites";
import { TODOS } from "../todo";

/* "Overzicht" tool, the first screen of the Studio:
   1. Site bijwerken — Netlify deploy (app/api/deploy), with the live build time
   2. Te doen — counts of the lists in Inhoud → Te doen (sanity/todo.ts)
   3. Nieuwe berichten — the latest unread contact requests
   4. De drie websites — open the site, or edit it live (Presentation). */

const STUDIO = "/studio";
const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("nl-BE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–";

type Request = { _id: string; _createdAt: string; by?: string };

const fetchBuiltAt = () =>
  fetch("/api/build-info", { cache: "no-store" })
    .then((r) => r.json() as Promise<{ builtAt?: string }>)
    .then((j) => j.builtAt ?? null, () => null);

/* Build time of the live site, re-read every 20 s while `poll` is on. `now`
   ticks with it (for "is the last request stale?"). */
function useBuiltAt(poll: boolean) {
  const [builtAt, setBuiltAt] = useState<string | null | undefined>(undefined);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    fetchBuiltAt().then(setBuiltAt);
  }, []);
  useEffect(() => {
    if (!poll) return;
    const t = setInterval(() => {
      setNow(Date.now());
      fetchBuiltAt().then(setBuiltAt);
    }, 20000);
    return () => clearInterval(t);
  }, [poll]);
  return { builtAt, now };
}

function DeployCard() {
  const client = useClient({ apiVersion });
  const user = useCurrentUser();
  const toast = useToast();
  const [last, setLast] = useState<Request | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [polling, setPolling] = useState(true);
  const { builtAt, now } = useBuiltAt(polling);

  const loadLast = useCallback(
    () => client.fetch<Request | null>(`*[_type == "deployRequest"] | order(_createdAt desc)[0]{_id, _createdAt, by}`, {}, { perspective: "raw" }),
    [client],
  );
  useEffect(() => {
    loadLast().then(setLast);
  }, [loadLast]);

  // A request newer than the live build = Netlify is still building (≈ 3–6 min).
  // After 20 min without a new build, it probably failed: stop waiting.
  const pending = !!(last && builtAt && Date.parse(last._createdAt) > Date.parse(builtAt));
  const stale = pending && now - Date.parse(last!._createdAt) > 20 * 60 * 1000;
  const waiting = pending && !stale;
  if (polling !== waiting && builtAt !== undefined && last !== undefined) setPolling(waiting);

  const deploy = async () => {
    setBusy(true);
    const id = `deploy.${crypto.randomUUID()}`;
    try {
      await client.create({ _id: id, _type: "deployRequest", by: user?.name ?? user?.email ?? "" });
      const res = await fetch("/api/deploy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        await client.delete(id).catch(() => {}); // not built: don't show "Bezig…"
        throw new Error(j.error ?? `HTTP ${res.status}`);
      }
      toast.push({ status: "success", title: "Site wordt bijgewerkt", description: "Netlify bouwt de site opnieuw. Dat duurt een paar minuten." });
      setLast(await loadLast());
    } catch (e) {
      toast.push({ status: "error", title: "Bijwerken mislukt", description: (e as Error).message, duration: 10000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padding={4} radius={3} shadow={1} tone={waiting ? "caution" : "default"} data-testid="deploy-card">
      <Stack space={4}>
        <Flex align="center" gap={2}>
          <RocketIcon />
          <Heading size={1}>Site bijwerken</Heading>
        </Flex>
        <Text size={1} muted>
          {`Wat je publiceert, staat pas op de site na een nieuwe build. Klik hier als je klaar bent; de site is na enkele minuten bijgewerkt.`}
        </Text>
        <Flex align="center" gap={3} wrap="wrap">
          <Button icon={RocketIcon} text="Site bijwerken" tone="primary" loading={busy} disabled={waiting} onClick={deploy} />
          {builtAt === undefined ? (
            <Spinner muted />
          ) : waiting ? (
            <Flex align="center" gap={2}>
              <Spinner muted />
              <Text size={1}>{`Bezig… (gevraagd ${fmt(last?._createdAt)})`}</Text>
            </Flex>
          ) : (
            <Flex align="center" gap={2}>
              <CheckmarkCircleIcon />
              <Text size={1}>{`Live versie gebouwd: ${fmt(builtAt)}`}</Text>
            </Flex>
          )}
        </Flex>
        {stale && (
          <Text size={1} muted>
            {`De laatste aanvraag (${fmt(last?._createdAt)}) staat nog niet live. Kijk in Netlify → Deploys of de build mislukte, of probeer opnieuw.`}
          </Text>
        )}
      </Stack>
    </Card>
  );
}

function TodoCard() {
  const client = useClient({ apiVersion });
  const router = useRouter();
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    const q = `{${TODOS.map((t) => `"${t.id}": count(*[${t.filter}])`).join(",")}}`;
    const params = Object.assign({}, ...TODOS.map((t) => t.params ?? {}));
    client.fetch<Record<string, number>>(q, params, { perspective: "drafts" }).then(setCounts, () => setCounts({}));
  }, [client]);
  return (
    <Card padding={4} radius={3} shadow={1}>
      <Stack space={4}>
        <Flex align="center" gap={2}>
          <TaskIcon />
          <Heading size={1}>Te doen</Heading>
        </Flex>
        <Stack space={1}>
          {TODOS.map((t) => {
            const n = counts?.[t.id];
            return (
              <Button
                key={t.id}
                mode="bleed"
                padding={3}
                data-testid={t.id}
                onClick={() => router.navigateUrl({ path: `${STUDIO}/structure/todo;${t.id}` })}
                title={t.hint}
              >
                <Flex align="center" gap={3}>
                  <Box flex={1}>
                    <Text size={1}>{t.title}</Text>
                  </Box>
                  {counts === null ? <Spinner muted /> : <Badge tone={n ? "caution" : "positive"}>{n ?? "?"}</Badge>}
                </Flex>
              </Button>
            );
          })}
        </Stack>
      </Stack>
    </Card>
  );
}

type Msg = { _id: string; name?: string; site?: string; service?: string; receivedAt?: string };

function MessagesCard() {
  const client = useClient({ apiVersion });
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  useEffect(() => {
    client
      .fetch<Msg[]>(`*[_type == "contactMessage" && coalesce(status, "new") == "new"] | order(receivedAt desc)[0...5]{_id, name, site, service, receivedAt}`, {}, { perspective: "raw" })
      .then(setMsgs, () => setMsgs([]));
  }, [client]);
  return (
    <Card padding={4} radius={3} shadow={1}>
      <Stack space={4}>
        <Flex align="center" gap={2}>
          <EnvelopeIcon />
          <Heading size={1}>Nieuwe berichten</Heading>
        </Flex>
        {msgs === null ? (
          <Spinner muted />
        ) : msgs.length === 0 ? (
          <Text size={1} muted>
            Geen nieuwe berichten.
          </Text>
        ) : (
          <Stack space={1}>
            {msgs.map((m) => (
              <Button key={m._id} mode="bleed" padding={3} onClick={() => router.navigateUrl({ path: `${STUDIO}/structure/newMessages;${m._id}` })}>
                <Flex align="center" gap={3}>
                  <Box flex={1}>
                    <Text size={1} textOverflow="ellipsis">
                      {m.name || "Zonder naam"}
                      {m.service ? ` · ${m.service}` : ""}
                    </Text>
                  </Box>
                  {m.site === "corporate" && <Badge tone="primary">Corporate</Badge>}
                  <Text size={0} muted>
                    {fmt(m.receivedAt)}
                  </Text>
                </Flex>
              </Button>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}

function SitesCard() {
  const router = useRouter();
  return (
    <Card padding={4} radius={3} shadow={1}>
      <Stack space={4}>
        <Heading size={1}>De drie websites</Heading>
        <Stack space={3}>
          {SITES.map((s) => (
            <Flex key={s.key} align="center" gap={2}>
              <Box flex={1}>
                <Badge tone={s.tone} fontSize={1}>
                  {s.title}
                </Badge>
              </Box>
              <Button icon={PresentationIcon} text="Live bewerken" mode="ghost" fontSize={1} padding={2} onClick={() => router.navigateUrl({ path: `${STUDIO}/${s.key}` })} />
              <Button as="a" href={s.path} target="_blank" rel="noreferrer" icon={LaunchIcon} text="Bekijk" mode="ghost" fontSize={1} padding={2} />
            </Flex>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

export function Dashboard() {
  return (
    <Box padding={[3, 4, 5]} style={{ overflowY: "auto", height: "100%" }}>
      <Container width={3}>
        <Stack space={4}>
          <Heading size={3}>Overzicht</Heading>
          <DeployCard />
          <Grid columns={[1, 1, 2]} gap={4}>
            <TodoCard />
            <MessagesCard />
          </Grid>
          <SitesCard />
        </Stack>
      </Container>
    </Box>
  );
}

export default Dashboard;
