export interface Project {
  title: string;
  slug: string;
  description: string;
  url?: string;
  repo?: string;
  tags: string[];
  year: number;
  status: "active" | "archived" | "shipped";
}

export const projects: Project[] = [
  {
    title: "Superkeys",
    slug: "superkeys",
    description: "A macOS menu bar app that turns Caps Lock and right Command into two private keys for opening apps, arranging windows and moving between desktops. Native Swift, free and open source under the GPL.",
    url: "https://superkeys.space",
    repo: "https://github.com/Rxmeez/superkeys-space",
    tags: ["swift", "macos", "keyboard", "productivity", "developer-tools"],
    year: 2026,
    status: "shipped",
  },
  {
    title: "Freshet",
    slug: "freshet",
    description: "An event-driven orchestrator for dbt on BigQuery. Instead of cron schedules, each model gets a maximum lag behind its source data, and Freshet works out what to build and when. Tested end to end against a sandbox BigQuery project, not yet in production.",
    repo: "https://github.com/Rxmeez/freshet",
    tags: ["typescript", "dbt", "bigquery", "data-engineering", "postgres"],
    year: 2026,
    status: "active",
  },
  {
    title: "Bitlathe",
    slug: "bitlathe",
    description: "A native macOS toolbox for developers. Paste JSON, a JWT, a timestamp, Base64 or a cron expression and it works out what it is and shows the most useful result. Runs offline, with a command line tool and an MCP server for AI agents.",
    repo: "https://github.com/Rxmeez/bitlathe",
    tags: ["swift", "swiftui", "macos", "cli", "developer-tools"],
    year: 2026,
    status: "shipped",
  },
  {
    title: "ox-db",
    slug: "ox-db",
    description: "A macOS desktop database client built with Wails: a Go backend with a React and TypeScript frontend. SQL editor and Jupyter-style notebooks for PostgreSQL and BigQuery, with DuckDB caching for queries across databases.",
    repo: "https://github.com/Rxmeez/ox-db",
    tags: ["go", "typescript", "sql", "database", "developer-tools"],
    year: 2025,
    status: "active",
  },
  {
    title: "bragdoc",
    slug: "bragdoc",
    description: "A second brain for tracking what you worked on. Built to solve the problem of forgetting your own accomplishments when it matters most — performance reviews, interviews, and 1:1s.",
    repo: "https://github.com/Rxmeez/bragdoc",
    tags: ["typescript", "productivity", "developer-tools"],
    year: 2025,
    status: "archived",
  },
  {
    title: "Self-Driving Car — Behavioral Cloning",
    slug: "sdcnd-behavioral-cloning",
    description: "Udacity Self-Driving Car Nanodegree project using deep neural networks and convolutional neural networks (CNNs) to clone human driving behavior in a simulator. Built end-to-end autonomous steering prediction pipeline.",
    repo: "https://github.com/Rxmeez/SDCND-1-BehaviorialCloning",
    tags: ["machine-learning", "deep-learning", "computer-vision", "tensorflow", "python"],
    year: 2017,
    status: "archived",
  },
];
