import { Panorama } from "./Panorama";
import type { Horizon, HorizonProps } from "./horizon";
import { createTrailRenderer, trailSites, trailDuration } from "./trails";

const sites = ["north", "south"] as const;
const stars: Horizon = {
  id: "trails",
  views: sites.map((id) => {
    const site = trailSites[id];
    return {
      ...site,
      id,
      end: site.start + trailDuration,
      place: site.city + ", " + site.country,
      label: id === "north" ? "Northern sky" : "Southern sky",
    };
  }),
  group: "Hemisphere",
  compare: "Single frame",
  compareOff: "Show trails",
  duration: 24000,
  still: 0.75,
  read(index, p, single) {
    const site = trailSites[sites[index]!];
    const caption = single
      ? "A single frame shows where each star is now."
      : p < 0.22
        ? "As Earth turns, each point of light draws a line."
        : p < 0.51
          ? index === 0
            ? "Facing north, the sky turns counterclockwise."
            : "Facing south, the sky turns clockwise."
          : p < 0.82
            ? index === 0
              ? "Polaris hardly moves as the sky turns around it."
              : "Sigma Octantis sits close to the southern pole."
            : index === 0
              ? "Look south from Ushuaia to reverse the spin."
              : "Look north from Tromsø to reverse the spin.";
    return {
      caption,
      label: site.star,
      detail: site.direction === "clockwise" ? "Clockwise" : "Counterclockwise",
    };
  },
  async create() {
    const renderer = await createTrailRenderer();
    return {
      draw(ctx, w, h, i, p, single) {
        return renderer.draw(ctx, w, h, sites[i]!, trailDuration * p, single);
      },
      dispose: () => renderer.dispose(),
    };
  },
};

export default function StarTrails(props: HorizonProps) {
  return <Panorama {...props} story={stars} />;
}
