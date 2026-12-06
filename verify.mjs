import assert from "node:assert/strict";
import { InngestTestEngine } from "@inngest/test";
import { OPEN, RESOLUTION, handleMediaReview, mediaReview } from "./review.mjs";

const reviewId = "fixture-review-1";
const revision = 3;
const event = { name: OPEN, data: { reviewId, revision, status: "needs_review" } };
const resolution = { name: RESOLUTION, data: { reviewId, revision, status: "succeeded" } };
const test = new InngestTestEngine({ function: mediaReview, events: [event] });
const wait = "wait-for-review-resolution";

const native = await test.executeStep(wait);
assert.equal(native.step.op, "WaitForEvent");
const expectedWait = [wait, {
  event: RESOLUTION, timeout: "30m",
  if: "event.data.reviewId == async.data.reviewId && event.data.revision == async.data.revision",
}];
assert.deepEqual(native.ctx.step.waitForEvent.mock.calls.at(-1), expectedWait);

async function evaluate(response) {
  let calls = 0;
  const result = await handleMediaReview({ event, step: {
    async waitForEvent(...args) {
      calls += 1;
      assert.deepEqual(args, expectedWait);
      return response;
    },
  } });
  assert.equal(calls, 1);
  return result;
}
assert.deepEqual(await evaluate(null), { action: "manual_followup", reviewId });
assert.deepEqual(await evaluate(resolution), { action: "inspect_private_results", reviewId });
assert.deepEqual(await evaluate({ ...resolution, data: { ...resolution.data, status: "failed" } }),
                 { action: "review_failure", reviewId });
assert.deepEqual(await evaluate({ ...resolution, data: { ...resolution.data, revision: 2 } }),
                 { action: "review_binding_mismatch", reviewId });
assert.deepEqual(await evaluate({ ...resolution, data: { ...resolution.data, status: "needs_review" } }),
                 { action: "manual_followup", reviewId });
console.log("Inngest SDK 4.27.0 verified five synthetic review outcomes and the native wait configuration.");
