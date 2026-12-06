# Media review window in Inngest

This native Inngest function handles an existing [Giky API](https://gikyapi.com/) task observed in needs_review. Bring an application that already has permission to read the task. Project the observation into an internal event with a review ID, known state and revision. The workflow waits up to 30 minutes for the same review ID and revision, then returns an operator action.

It distinguishes a timed-out review, a matched success, a matched failure and stale or nonterminal evidence. A timeout asks for manual follow-up. Nothing in the workflow retries the media task, downloads an output, issues a refund or creates work. Keep each review ID bound to one authorized task, and send a resolution only after the wait is registered. The sample event is private application data and is not the provider's webhook payload.

Use Node.js 22 or later and run:

    npm ci
    npm test

The official InngestTestEngine verifies the real wait step and its arguments with a synthetic event. A separate fixture exercises the same function handler with five synthetic wait outcomes. It does not run the Inngest server or verify managed delivery. Read the [Giky API docs](https://gikyapi.com/docs/) for actual existing task states and authorization.
