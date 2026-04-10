# FlutterFlow MCP Server

## Project Overview
Custom MCP server that connects Claude Code to FlutterFlow projects via the FlutterFlow REST API. Built with TypeScript and the official MCP SDK.

## Architecture
- `src/index.ts` — entry point, registers all tools, connects stdio transport
- `src/api/flutterflow.ts` — FlutterFlow REST API client (base URL: `https://api.flutterflow.io/v2`)
- `src/utils/cache.ts` — local file cache stored at `~/.claude/mcp-servers/flutterflow-mcp/.ff-cache/<projectId>/`
- `src/tools/` — one file per tool group: projects, pages, config, yaml-ops, cli

## Tool Groups
- **projects.ts** — list_projects, sync_project, list_files, search_files
- **pages.ts** — list_pages, get_page, get_page_summary
- **config.ts** — get_theme, get_app_state, get_settings, get_api_endpoints, get_data_models, get_custom_code
- **yaml-ops.ts** — get_yaml, validate_yaml, update_yaml, clear_cache
- **cli.ts** — check_cli, export_code, deploy_firebase (wraps flutterflow_cli dart package)

## Development

```bash
npm install       # install dependencies
npm run build     # compile TypeScript to dist/
npm run dev       # run with hot reload via tsx (no build needed)
```

## Environment Variables
- `FLUTTERFLOW_API_TOKEN` — required, obtained from https://app.flutterflow.io/account

## Key Constraints
- Always call `validate_yaml` before `update_yaml` — changes to FlutterFlow are irreversible
- The cache is the source of truth for read operations after `sync_project` is run
- CLI tools (export_code, deploy_firebase) require `dart pub global activate flutterflow_cli`
- The server uses stdio transport — it does not serve HTTP

## FlutterFlow API Endpoints Used
- `POST /l/listProjects`
- `GET /listPartitionedFileNames?projectId=`
- `GET /projectYamls?projectId=`
- `POST /validateProjectYaml`
- `POST /updateProjectByYaml`
