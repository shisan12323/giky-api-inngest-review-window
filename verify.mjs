import assert from "node:assert/strict";
import { InngestTestEngine } from "@inngest/test";
import { OPEN, RESOLUTION, mediaReview } from "./review.mjs";

const reviewId = "fixture-review-1";
const revision = 3;
const event = { name: OPEN, data: { reviewId, revision, status: "needs_review" } };
const resolution = { name: RESOLUTION, data: { reviewId, revision, status: "succeeded" } };
const test = new InngestTestEngine({ function: mediaReview, events: [event] });
const wait = "wait-for-review-resolution";

async function evaluate(response) {
  const { result, error, ctx } = await test.execute({
    steps: [{ id: wait, handler: () => response }],
  });
  assert.equal(error, undefined);
  const calls = ctx.step.waitForEvent.mock.calls;
  assert.ok(calls.length >= 1);
  assert.deepEqual(calls.at(-1), [wait, {
    event: RESOLUTION, timeout: "30m",
    if: "event.data.reviewId == async.data.reviewId && event.data.revision == async.data.revision",
  }]);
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
