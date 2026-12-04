import { expect, it } from "vitest";
import { driftDrawing } from "../../app/observations/driftDrawing";
import { drifter } from "./drifter";

it("enlarges each continuous drifter leg independently and exposes the gap between the two records", async () => {
  const { frames } = await drifter.load("145689", new AbortController().signal);
  const first = frames[0]!.driftLeg!;
  expect(first.points).toHaveLength(76);
  expect(first.location).toBe("Gulf of Mexico");
  expect(frames[75]!.driftLeg).toBe(first);
  const second = frames[76]!.driftLeg!;
  expect(second.start).toBe(76);
  expect(second.location).toBe("North Atlantic");
  expect(second.points).toHaveLength(117);
  expect(second.precedingGapDays).toBeGreaterThan(300);
  for (const leg of [first, second]) {
    const drawing = driftDrawing(leg, 116, 84);
    expect(drawing.positions).toHaveLength(leg.points.length);
    expect(drawing.barWidth).toBeGreaterThan(8);
    expect(drawing.positions.every((p) => p.x >= 0 && p.x <= 116 && p.y >= 0 && p.y <= 84)).toBe(true);
  }
});
