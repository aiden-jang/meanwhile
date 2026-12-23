import { aimAt, type TonightView } from "../../geo/tonight";
import { currentNight } from "../../geo/nightWindow";
import { nightTrail } from "../../geo/nightTrail";

export function traceSkyBody(
  view: TonightView,
  body: TonightView["bodies"][number],
  night = currentNight(view.city, view.nightStart ?? view.at).night,
): TonightView {
  const points =
    view.targetName === body.name && view.nightTrail
      ? view.nightTrail.points
      : nightTrail(view.city, body.name, night.start, night.end);
  return { ...view, look: aimAt(body), targetName: body.name, nightTrail: { points, following: true } };
}
