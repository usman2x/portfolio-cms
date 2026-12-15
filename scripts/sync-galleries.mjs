// Copies each case study's gallery (images, alt text, captions) from the content repo
// (../portfolio/projects/<slug>/index.md) into scripts/core-content, where seed-api.mjs reads it.
// Usage: npm run content:sync-galleries [-- /path/to/portfolio]
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { posts } from "./seed-data.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const contentRepo = resolve(process.argv[2] || join(here, "../../portfolio"));
const imagesRoot = join(here, "core-content/images");
const unquote = (value) => value.trim().replace(/^"(.*)"$/, "$1").replace(/\\"/g, '"');

// Reads the `gallery:` list from the frontmatter. Each item is `- file:` followed by indented
// `key: value` lines; nothing else in the frontmatter is needed here.
const readGallery = (markdown) => {
  const frontmatter = markdown.split(/^---$/m)[1] || "";
  const items = [];
  let inGallery = false;
  for (const line of frontmatter.split("\n")) {
    if (/^gallery:\s*$/.test(line)) { inGallery = true; continue; }
    if (inGallery && /^\S/.test(line)) break;
    const start = line.match(/^\s+- file:\s*(.+)$/);
    const field = line.match(/^\s+(alt|caption):\s*(.+)$/);
    if (inGallery && start) items.push({ file: unquote(start[1]) });
    else if (inGallery && field && items.length) items.at(-1)[field[1]] = unquote(field[2]);
  }
  return items;
};

const galleries = {};
for (const post of posts.filter((entry) => entry.tagSlugs.includes("case-study"))) {
  const source = join(contentRepo, "projects", post.slug);
  const items = readGallery(await readFile(join(source, "index.md"), "utf8"));
  if (!items.length) continue;
  const target = join(imagesRoot, post.slug);
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  galleries[post.slug] = [];
  for (const item of items) {
    if (!item.alt) throw new Error(`${post.slug}: ${item.file} has no alt text`);
    await copyFile(join(source, item.file), join(target, basename(item.file)));
    galleries[post.slug].push({ file: basename(item.file), alt: item.alt, caption: item.caption || "" });
  }
  console.log(`${post.slug}: ${items.length} images`);
}

await writeFile(join(here, "core-content/galleries.json"), `${JSON.stringify(galleries, null, 2)}\n`);
