# Reproduction and file-scope checklist

- Run README commands in an independent clone: offline install, eight tests, twelve verified PNGs, regeneration, then verification again.
- Compare the Worker SHA with KERNEL-PROVENANCE.json and the file allowlist with PUBLIC-FILES.json. The manifest excludes its own hash.
- LICENSE applies MIT with Copyright (c) 2026 AwesomeTexture; provenance and dependency inventory are in THIRD-PARTY-NOTICES.md.
- Only Windows / Node 24 was tested. Node 22 and other systems are not verified.
- Byte-level reproducibility is checked on the tested runtime; distinguish compressed PNG hashes from decoded RGBA hashes on other runtimes.
- This repository contains no parent website history, credentials, production configuration, analytics, external photos or competitor files.
- No deployment, GitHub Actions, cloud API calls or automatic publishing is configured.
- These experiments do not establish physical geometry, universal software conventions, 3D rendering accuracy or competitor superiority.
