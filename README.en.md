# Exámenes Anteriores ITCR

[Español](README.md)

Public repository for accessing and browsing past exams in PDF format. The static website is generated from the files and metadata hosted in the separate archive repository.

This project is independent and is not affiliated with TEC.

---

## Documentation and Contributions

For information on contributing, the project structure, or naming rules, please consult the **repository Wiki**:

**Wiki:** [https://github.com/rgdan/examenes-anteriores-itcr/wiki](https://github.com/rgdan/examenes-anteriores-itcr/wiki)

The Wiki contains:

* **[Development Documentation](https://github.com/rgdan/examenes-anteriores-itcr/wiki/Documentación-de-desarrollo):** Technical information about the website and generation scripts.

* **[Contribution Guide](https://github.com/rgdan/examenes-anteriores-itcr/wiki/Cómo-contribuir):** Steps to fork, clone locally, upload changes, and open a pull request in the archive repository.

* **[Naming and Conventions](https://github.com/rgdan/examenes-anteriores-itcr/wiki/Nomenclatura-y-Convenciones):** Rules for naming PDF files and structuring metadata.

---

## Partial Exam Numbers

Partial exam numbers in filenames must be positive integers without leading zeroes: `P1`, `P2`, …, `P10`, etc. There is no defined upper limit. `P0`, `P01`, and `P001` are invalid; the rules for `RP`, proficiency exams, and variations remain unchanged.

## Project Repositories

* **PDF Archive Repository:** [examenes-anteriores-itcr-archivos](https://github.com/rgdan/examenes-anteriores-itcr-archivos)
* **PDF Organization Tool Repository:** [examenes-anteriores-itcr-organizador](https://github.com/rgdan/examenes-anteriores-itcr-organizador)

---

## Workflow Diagram

```mermaid
flowchart TD
    classDef actor fill:#e1f5fe,stroke:#0288d1,stroke-width:2px,color:#01579b
    classDef app fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px,color:#4a148c
    classDef cicd fill:#fff3e0,stroke:#f57c00,stroke-width:2px,color:#e65100

    student["Student"]:::actor

    subgraph ClientApps ["Client Applications"]
        organizer["Exam Renaming Application"]:::app
        website["Web Application"]:::app
    end

    subgraph Pipeline ["Storage and Build Pipeline"]
        archive[("Exam Archive Repository")]:::cicd
        actions["GitHub Actions"]:::cicd
        index["Exam Index Generator"]:::cicd
        build["Next.js Build"]:::cicd
    end

    student -->|Renames exams with| organizer
    organizer -->|Renames and organizes files from| archive
    archive -->|Files and metadata| actions
    actions -->|Runs| index
    index -->|Generates index.json for| build
    build -->|Generates HTML and Open Graph images| actions
    actions -->|Publishes to GitHub Pages| website
    student -->|Browses past exams in| website
```

---

## Contact

For questions, contact [@eeepycar on Telegram](https://t.me/eeepycar).

---

## License

Copyright (c) 2026 rgdan.

This project's code is free software: you can redistribute it and modify it under the terms of the GNU Affero General Public License, version 3 or any later version (`AGPL-3.0-or-later`). It is distributed without any warranty. See [LICENSE](LICENSE) for the complete terms and the [source code](https://github.com/rgdan/examenes-anteriores-itcr).

This license applies to the website code; it does not grant rights to the exam PDFs or replace the licenses of third-party materials.
