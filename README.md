# `@lucid-softworks/http-timeout`

Abort-aware fetch deadlines.

```ts
import { fetchWithTimeout } from "@lucid-softworks/http-timeout";

const response = await fetchWithTimeout("https://api.example", 5_000);
```

Caller signals are combined with the deadline signal. Expiry aborts with a
contextual `HttpTimeoutError`, and timers are always cleared after settlement.
