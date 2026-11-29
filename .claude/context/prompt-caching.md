# Prompt caching

Part of the project context; index: [../PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md).

## Next steps

1. Prompt caching, open points (with the local LLM server side):
   - cross-mode reuse needs an identical tool list in every mode; headless mode leaves out tools that
     need approval (6 vs 13 in ACP, 16 in the extension) and the system prompt gates guidance on the
     declared tools. Declaring all tools and refusing at call time would change headless behaviour; not
     done;
   - prelude order: upstream deliberately puts the deferred-tools reminder last (pinned by an upstream
     test); decide from server captures whether the environment block (date + full folder structure)
     or the deferred-tools list changes more often before changing it;
   - possibly move the per-project memory directory path out of the middle of the auto-memory section;
   - Server findings: this model resumes only from saved states (end of system prompt + tools, start
     of the last message and of its final parts; a hint within 128 tokens after the restore point is
     skipped), so reuse snaps to those checkpoints; tool definitions are rendered before the system
     prompt text. The state cache holds only ~14 states, so the server will not add checkpoints (e.g.
     at part boundaries inside the first user message); separate prefixes no longer evict each other.
   - Requests must extend the previous request unchanged to reach ~99%: anything that moves or
     disappears between turns (as the catalog and the unrecorded reminders did before 0007/0008)
     drops reuse to an earlier checkpoint. Still by design: another directory of the same project
     differs at the cwd in the environment block (~75%); the first message after switching between
     headless and ACP is cold (different tool lists).

## Gotchas / things not to repeat

- Measuring prompt caching: point a provider's `baseUrl` (in a temporary HOME's
  `.mariadb-shell-agent/settings.json`) at a recording stub, run the CLI (`-p`, `--continue`, or `--acp` with a
  small JSON-RPC client) to capture real requests, then replay them against the server with
  `max_tokens: 1` and read `usage.prompt_tokens_details.cached_tokens`. Network behaviour: a Node
  `--import` hook wrapping `dns.lookup` and `net.Socket.prototype.connect` logs every lookup and
  connection.
