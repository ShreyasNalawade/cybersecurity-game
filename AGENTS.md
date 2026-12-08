# AGENTS.md — Linux Quest

## Project Overview
**Linux Quest** is an interactive, game-based Linux & SOC Cybersecurity training platform built with React, Vite, Tailwind CSS, Zustand, xterm.js, Recharts, Framer Motion, React Router, and IndexedDB.

## Architectural Principles
1. **Modular & Extensible**: Keep the 15 core modules cleanly separated:
   - `src/engine/vfs/` — Virtual Filesystem (inodes, permissions, ownership, symlinks, serialization)
   - `src/engine/users/` — Virtual User & Permission System (users, groups, sudo, RBAC, `/etc/passwd`, `/etc/group`)
   - `src/engine/processes/` — Virtual Process Manager (PIDs, states, `ps`, `top`, `kill`, `pkill`, background jobs)
   - `src/engine/services/` — Virtual Service Manager (`systemctl`, `service`, unit states, port bindings)
   - `src/engine/packages/` — Virtual Package Manager (`apt`, `dpkg`, installed binaries)
   - `src/engine/network/` — Virtual Network Simulator (interfaces, routes, `ss`/`netstat`, `ping`, `curl`, `dig`, `ufw`)
   - `src/engine/logging/` — Virtual Logging Engine (`syslog`, `auth.log`, service logs, `journalctl`)
   - `src/engine/soc/` — SOC Simulator (security alerts, IOCs, attack scenarios, containment validation)
   - `src/engine/parser/` — Linux Command Parser (tokenizer, pipes, redirections, chaining, env vars, quoting)
   - `src/engine/shell/` — Shell Execution Engine (command registry, built-ins, pipeline execution, error formatting)
   - `src/engine/missions/` — Mission Engine (objective validators against live simulator state, hints, assessments)
   - `src/engine/progression/` — World & Level Progression + XP & Achievements
   - `src/storage/` — IndexedDB Progress Persistence
   - `src/data/levels/` — 30 Levels (0–29) across 6 Worlds
   - `src/components/` & `src/pages/` — UI, Terminal (`xterm.js`), Game Dashboard, World Map, SOC Console
2. **No Fake Terminals**: Every command must read/mutate the virtual simulator state. Mission objectives must validate against actual simulator state.
3. **Host Isolation**: Never execute user input on the host OS. All operations run strictly inside the in-memory/IndexedDB virtual simulator.
4. **Container-Ready**: Keep simulator execution behind a clean `SimulatorAdapter` interface so a real container backend (e.g. WebSocket/Docker) can be plugged in later without rewriting UI or mission logic.
5. **Testing & Verification**:
   - Run `npm test` (Vitest) after each phase before starting the next.
   - Run `npm run build` to verify production bundling.
   - Keep components small, reusable, and well-documented.
