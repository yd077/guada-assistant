# Architecture

- Route existing backend import specifiers through exact Vite aliases to the project-backend adapters; this keeps generated Cloud files untouched while using one external project for browser sessions, authenticated calls, and privileged operations.
- Expose only the external URL and publishable key at build time, with shared public-config defaults for builds without secret environment injection; privileged credentials are read lazily on the server so they never enter the browser bundle.
- Signup admin alerts are sent over the user-provided SMTP (nodemailer, SMTP_* secrets) from the signup server function; failures are logged and never block signup.
- Self-hosting on Hostinger uses `build:hostinger` (NITRO_PRESET=node-server) and `start`; the preset is not pinned in vite.config so Lovable publishing keeps its default target.
