import { test } from "node:test";
import assert from "node:assert/strict";
import { activity } from "./activity.mjs";

test("groups aggregate actions across categories without exposing categories", () => {
  const report = activity(
    '\ufeff"app","event","category","events"\r\nmeanwhile,story_opened,moonfall,4\r\nmeanwhile,story_opened,tonga,2\r\nmeanwhile,share_created,,3.0',
  );
  assert.match(report, /Story opened.+>6</);
  assert.match(report, /Shares.+width:50%/);
  assert.doesNotMatch(report, /moonfall|<script|https?:/);
  assert.match(activity("app,event,events"), /No events/);
});
test("rejects nonaggregate inputs and invalid totals", () => {
  for (const row of [
    "a,share_created,3",
    "meanwhile,<script>,1",
    "meanwhile,share_created,-1",
    "meanwhile,event,",
    "meanwhile,event,9007199254740992",
  ])
    assert.throws(() => activity("app,event,events\n" + row));
  assert.throws(() => activity("email,event,events"));
});
