# MariaDB Shell Agent in Zed

Use MariaDB Shell Agent as an external agent in [Zed](https://zed.dev/) through the Agent Client Protocol (ACP). You can mention files with `@` in the Agent Panel and return to earlier conversations in the Threads Sidebar.

![Zed Editor Overview](https://img.alicdn.invalid/imgextra/i1/O1CN01aAhU311GwEoNh27FP_!!6000000000686-2-tps-3024-1898.png)

## Install from the ACP Registry (recommended)

Zed manages the MariaDB Shell Agent package for you. You can skip the global CLI installation.

1. Open Zed's command palette and run `zed: acp registry`. You can also open **Agent Settings** → **External Agents** → **Add Agent** → **Install from Registry**.
2. Find **MariaDB Shell Agent** and click **Install**.

   ![ACP Registry](https://img.alicdn.invalid/imgextra/i4/O1CN0186ybL61EeG35fHFjy_!!6000000000376-2-tps-3056-1705.png)

3. In the Agent Panel, start a new thread with **MariaDB Shell Agent**. Sign in if prompted, then send a message to confirm you get a reply.

   ![MariaDB Shell Agent ACP Installed](https://img.alicdn.invalid/imgextra/i1/O1CN01OXHhoR1J8irAvjs8F_!!6000000000984-2-tps-1247-703.png)

## Migrate from the legacy Zed extension

[Zed deprecated agent server extensions](https://zed.dev/docs/extensions/agent-servers) in v1.5.0. The old MariaDB Shell Agent extension runs CLI `0.10.0` even if you update your global CLI.

If you installed MariaDB Shell Agent from the Extensions panel, check whether it already appears in the ACP Registry as installed. If needed, install it using the steps above. Confirm that the registry agent replies in a new thread before removing the old extension from the Extensions panel.

## Use a local CLI as a custom agent

Choose this option if you want to manage the CLI version yourself. Install [Node.js 22 or later](https://nodejs.org/) and run the following commands in a terminal.

```bash
npm install -g @qwen-code/qwen-code
mariadb-shell-agent --version
```

In Zed, open **Agent Settings** → **External Agents** → **Add Agent** → **Add Custom Agent**. Add the following entry to your settings. If you already have an `agent_servers` object, add only the `MariaDB Shell Agent (local)` entry inside it.

```json
{
  "agent_servers": {
    "MariaDB Shell Agent (local)": {
      "type": "custom",
      "command": "qwen",
      "args": ["--acp"]
    }
  }
}
```

Start a new thread with **MariaDB Shell Agent (local)** in the Agent Panel.

![MariaDB Shell Agent Integration](https://img.alicdn.invalid/imgextra/i1/O1CN013s61L91dSE1J7MTgO_!!6000000003734-2-tps-2592-1234.png)

## Troubleshooting

- If the registry agent is missing, run `zed: acp registry` and check that **MariaDB Shell Agent** is installed.
- If Zed cannot find your local CLI, set `command` to the full path to the `mariadb-shell-agent` executable.
- If the agent does not respond, run `dev: open acp logs` from the command palette. When [reporting an issue](https://github.invalid/QwenLM/qwen-code/issues), include your Zed version, installation method, and the relevant log messages with secrets removed.
