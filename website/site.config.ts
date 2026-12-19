// Per-repo settings. Everything else in website/ is the shared docs template
// (templates/docs-fumadocs in the pipeline repo); keep repo-specific values here.
export const site = {
  name: "containers",
  repo: "mlrcbsousa/ft_containers",
  branch: "master",
  // label shown as ~/<path> in the header, lowercase like the design system
  path: "containers",
  description: "vector, stack, map and set rebuilt in C++98 on a red-black tree, checked line by line against the standard library under sanitizers, with a tree playground in the browser.",
  // GitHub Pages project path; overridden by DOCS_BASE_PATH (empty for a custom domain)
  basePath: process.env.DOCS_BASE_PATH ?? "/ft_containers",
  // the browser demo lives at <basePath>/demo/ (web/dist copied in by scripts/sync.mjs)
  demo: true,
  portfolio: "https://manuel.software/projects/containers",
  // public URL of the site (for absolute link-preview URLs); no trailing slash
  url: process.env.SITE_URL ?? "https://mlrcbsousa.github.io/ft_containers",
  // 1200×630 link-preview card, rendered by web/scripts/og.mjs into docs/assets/
  ogImage: "assets/og.jpg",
  ogAlt: "A red-black tree drawn node by node, with the operation log of rotations and recolourings",
};
