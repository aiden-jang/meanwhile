import { lazy, Suspense, type ReactNode } from "react";
import type { ObservatoryProps } from "../observatoryProps";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { StoryLoading } from "../StoryLoading";
import { pressureSubject } from "../continuity/worldContinuation";
import { honolulu, honoluluReading, passageEntrance, passageRecord } from "./honolulu";
import { loadTongaPassage } from "./loadPassage";
import "./tonga-passage.css";

const Passage = lazy(loadTongaPassage);

export function PassageEntry({
  world,
  deck,
  children,
}: {
  world: ObservatoryProps["world"];
  deck: ObservatoryProps["views"]["observations"];
  children: ReactNode;
}) {
  const navigation = useStoryNavigation();
  const source = navigation?.returnView;
  const fromFind = deck.trigger === "open-observatory-find" && navigation?.returnLabel === "Back to Find";
  const saved = deck.session.initial;
  const otherStation = saved?.chapter === "pressure" && saved.choice && saved.choice !== honolulu.id;
  if (otherStation) return <>{children}</>;
  if (!world || !source || deck.entry !== "tonga" || (!fromFind && !passageEntrance(deck.trigger)))
    return <>{children}</>;
  return (
    <Suspense fallback={<StoryLoading>Opening Tonga…</StoryLoading>}>
      <Passage
        fromFind={fromFind}
        camera={world}
        origin={{ ...source.camera, map: source.flat }}
        initial={deck.session.initial}
        map={deck.map}
        onMap={deck.setMap}
        onView={deck.update}
        remember={deck.session.remember}
        onInspect={(at) =>
          deck.open("tonga", passageRecord, { ...honoluluReading(deck.map), at }, { map: deck.map })
        }
        onExplore={(minute, opener) => navigation.continueAt(pressureSubject(honolulu, minute), opener)}
        onBack={() => {
          if (!fromFind || !navigation.returnToBrowse()) history.back();
        }}
      />
    </Suspense>
  );
}
