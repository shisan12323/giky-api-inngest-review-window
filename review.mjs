import { Inngest, NonRetriableError } from "inngest";

export const OPEN = "giky/media.review.opened";
export const RESOLUTION = "giky/media.review.resolved";
const validCase = /^[a-zA-Z0-9_-]{12,96}$/;
const allowedStatuses = new Set(["succeeded", "failed"]);
export const inngest = new Inngest({ id: "giky-media-review-window" });

export async function handleMediaReview({ event, step }) {
  const { reviewId, revision, status } = event.data;
  if (typeof reviewId !== "string" || !validCase.test(reviewId) ||
      !Number.isSafeInteger(revision) || revision < 0 || status !== "needs_review") {
    throw new NonRetriableError("Expected an existing media review and valid revision");
  }
  const decided = await step.waitForEvent("wait-for-review-resolution", {
    event: RESOLUTION,
    timeout: "30m",
    if: "event.data.reviewId == async.data.reviewId && event.data.revision == async.data.revision",
  });
  if (decided === null) return { action: "manual_followup", reviewId };
  if (decided.data?.reviewId !== reviewId || decided.data?.revision !== revision) {
    return { action: "review_binding_mismatch", reviewId };
  }
  const observed = decided.data.status;
  if (!allowedStatuses.has(observed)) {
    return { action: "manual_followup", reviewId };
  }
  return {
    action: observed === "succeeded" ? "inspect_private_results" : "review_failure",
    reviewId,
  };
}

export const mediaReview = inngest.createFunction(
  { id: "wait-for-media-review", triggers: { event: OPEN } },
  handleMediaReview,
);
