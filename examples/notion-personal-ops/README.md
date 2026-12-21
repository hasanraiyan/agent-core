# Notion Personal Ops Agent

A reference domain agent for `@hasanraiyan/agent-core` that uses a host application's
existing Notion MCP connection to capture thoughts, retrieve project context, and
manage tasks.

## Architecture

- **Agent Core** owns agent execution, checkpoints, AG-UI streaming, run lifecycle,
  and durable approval interactions.
- **The host application** owns Notion authentication and exposes its connected
  Notion MCP operations as LangChain tools.
- **Notion** remains the source of truth for tasks, projects, decisions, and durable
  personal knowledge.
- This agent disables Agent Core long-term memory to avoid maintaining a second
  knowledge base.

## Integration

Import `createNotionPersonalOpsAgent` and provide tool groups from the host's
already-authenticated Notion connector:

```ts
import { createNotionPersonalOpsAgent } from './examples/notion-personal-ops/agent';

// Convert the host's connected Notion MCP operations into LangChain tools.
// Keep authentication and workspace selection in the host, never in this package.
const personalOps = createNotionPersonalOpsAgent({
  getTools: (ctx) => ({
    read: buildNotionReadTools(ctx),
    write: buildNotionWriteTools(ctx),
    sensitive: buildNotionSensitiveTools(ctx),
  }),
  sensitiveToolNames: ['share_notion_page', 'move_notion_page', 'archive_notion_page', 'delete_notion_page', 'schedule_notion_event', 'update_notion_schema'],
});

const runtime = createAgentServer({ agents: [personalOps], config: { /* ... */ } });
```

The `buildNotion*Tools` functions above are host-owned adapters, not functions
provided by Agent Core. They should enforce the authenticated user's workspace
scope and validate every input independently of the model prompt.

## Tool design

Recommended capabilities:

| Group | Examples | Policy |
|---|---|---|
| Read | Search tasks/projects/memories, fetch page, list database rows | Read-only |
| Write | Create task, update task status/priority, append a decision note | Only on clear user request |
| Sensitive | Share page, move page, archive/delete, schedule event, change schema | Durable HITL approval |

Use stable tool names and set `interruptOn: { tool_name: true }` for every
sensitive tool. The host adapter must also enforce authorization server-side;
prompt instructions and HITL are not substitutes for access control.

## Important implementation note

The example intentionally does not call Notion directly and does not introduce
a custom MCP server. It demonstrates the domain-agent boundary. The host app
connects the Notion MCP tools and passes them in, so multiple apps/agents can
reuse the same workspace and connector without coupling the runtime to Notion.
