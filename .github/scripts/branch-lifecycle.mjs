const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const api = "https://api.github.com/repos/" + repo;
const q = String.fromCharCode(96);
const grace = 30 * 60 * 1000;
const headers = { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" };
if (!repo || !token) throw new Error("Missing GitHub environment.");
async function call(path, options = {}) {
  const res = await fetch(api + path, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error((options.method || "GET") + " " + path + " => " + res.status + " " + await res.text());
  return res.status === 204 ? null : res.json();
}
const encPath = (s) => s.split("/").map(encodeURIComponent).join("/");
const eligible = (b) => typeof b === "string" && /^(?:feature|feat|fix|chore|docs)\/[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(b) && !b.split("/").some(part => !part || part === "." || part === ".." || part.endsWith(".lock")) && !b.includes("//") && !b.includes("@{");
const tagName = (b) => "archive/" + b;
async function getRegister() {
  const f = await call("/contents/docs/BRANCH_CLEANUP.md?ref=development");
  if (!f) throw new Error("Cleanup register missing on development.");
  return { sha: f.sha, text: Buffer.from(f.content, "base64").toString("utf8") };
}
function rowsFrom(text) {
  const rows = [];
  for (const line of text.split("\n")) {
    if (!line.startsWith("|") || !line.includes("`")) continue;
    const c = line.split("|").slice(1, -1).map(x => x.trim());
    if (c.length < 4) continue;
    const branch = c[1].replaceAll(q, "");
    if (!eligible(branch)) continue;
    const match = c[2].match(/#(\d+)/);
    rows.push({ branch, pr: match ? Number(match[1]) : null, status: c[3] || "Active", sha: (c[4] || "").replaceAll(q, ""), archiveRef: (c[5] || "").replaceAll(q, ""), archivedAt: c[6] === "—" ? "" : c[6], deletedAt: c[7] === "—" ? "" : c[7], recovery: c[8] === "—" ? "" : (c[8] || "") });
  }
  return rows;
}
async function updateRegister(data) {
  const current = await getRegister();
  const rows = rowsFrom(current.text);
  let row = rows.find(x => x.branch === data.branch);
  if (!row) { row = { branch: data.branch, pr: data.pr || null, status: "Active", sha: "", archiveRef: "", archivedAt: "", deletedAt: "", recovery: "" }; rows.push(row); }
  Object.assign(row, data);
  rows.sort((a,b) => (a.pr || 999999) - (b.pr || 999999));
  const cell = x => x ? String(x).replaceAll("|", "\\|") : "—";
  const output = [
    "# Feature branch lifecycle register", "",
    "This register is maintained by the recoverable branch lifecycle automation. Merged feature/*, feat/*, fix/*, chore/*, and docs/* branches targeting development are eligible.", "",
    "| Order | Branch | PR | Status | Archived commit SHA | Archive ref | Archived at (UTC) | Deleted at (UTC) | Recovery |",
    "|---:|---|---:|---|---|---|---|---|---|",
    ...rows.map((x,i) => "| " + (i+1) + " | " + q + x.branch + q + " | " + (x.pr ? "[#" + x.pr + "](https://github.com/" + repo + "/pull/" + x.pr + ")" : "—") + " | " + cell(x.status) + " | " + (x.sha ? q+x.sha+q : "—") + " | " + (x.archiveRef ? q+x.archiveRef+q : "—") + " | " + cell(x.archivedAt) + " | " + cell(x.deletedAt) + " | " + cell(x.recovery) + " |"),
    "", "## Lifecycle and recovery policy", "",
    "1. Every eligible merged topic branch is archived under archive/*; an annotated tag is preferred, with an archive branch used when tag-ref creation is blocked.",
    "2. The archive is verified against the exact PR head SHA; a mismatch blocks deletion.",
    "3. The original branch remains available for a minimum 30-minute grace period after its recovery archive is created.",
    "4. A scheduled cleanup runs every 30 minutes. It verifies the PR was merged into development, the archive is at least 30 minutes old, and the original branch still points to the exact archived PR head SHA before deletion. A moved branch is skipped.",
    "5. Archive refs under archive/* are permanent and excluded from cleanup.",
    "6. Use Actions → Recoverable branch lifecycle → Run workflow → cleanup for a guarded archive-and-delete pass, or restore to recreate a deleted branch. Type yes to confirm restoration.",
    "7. main, development, open PR branches, fork branches, and branches outside the supported topic prefixes are never deleted.", "",
    "## Status meanings", "",
    "- **Active** — feature branch still exists and has not yet been archived.",
    "- **Pending archive** — original remote ref is absent; the merged PR commit still needs an archive tag.",
    "- **Archived** — exact commit is backed up; 30-minute grace period is in progress.",
    "- **Deleted** — original branch ref was deleted; archive remains restorable.",
    "- **Restored** — original branch name was recreated from the archive; automatic cleanup skips it until a new lifecycle is explicitly established.", ""
  ].join("\n");
  if (output === current.text) return;
  await call("/contents/docs/BRANCH_CLEANUP.md", { method: "PUT", body: JSON.stringify({ message: "docs: update recoverable branch lifecycle register", content: Buffer.from(output).toString("base64"), sha: current.sha, branch: "development" }) });
}
async function getTag(name) { return call("/git/ref/tags/" + encPath(name)); }
async function getArchive(branch) {
  const name = tagName(branch);
  const tagRef = await getTag(name);
  if (tagRef && tagRef.object.type === "tag") {
    const tag = await call("/git/tags/" + tagRef.object.sha);
    if (tag && tag.object.type === "commit") return { kind: "tag", sha: tag.object.sha, archivedAt: tag.tagger?.date || "" };
  }
  const branchRef = await call("/git/ref/heads/" + encPath(name));
  if (branchRef && branchRef.object.type === "commit") {
    const row = rowsFrom((await getRegister()).text).find(x => x.branch === branch);
    return { kind: "branch", sha: branchRef.object.sha, archivedAt: row?.archivedAt || new Date().toISOString() };
  }
  return null;
}
async function archive(pr) {
  const branch = pr.head.ref;
  if (!pr.merged_at || pr.base.ref !== "development" || pr.head.repo?.full_name !== repo || !eligible(branch)) return;
  const name = tagName(branch);
  let backup = await getArchive(branch);
  if (!backup) {
    const tag = await call("/git/tags", { method: "POST", body: JSON.stringify({ tag: name, message: "CrateMind recovery archive for " + branch + " from PR #" + pr.number, object: pr.head.sha, type: "commit", tagger: { name: "CrateMind Branch Lifecycle", email: "actions@users.noreply.github.com", date: new Date().toISOString() } }) });
    try {
      await call("/git/refs", { method: "POST", body: JSON.stringify({ ref: "refs/tags/" + name, sha: tag.sha }) });
    } catch (error) {
      console.log("Tag ref unavailable for " + branch + "; attempting permanent archive branch fallback.");
      const existing = await call("/git/ref/heads/" + encPath(name));
      if (!existing) await call("/git/refs", { method: "POST", body: JSON.stringify({ ref: "refs/heads/" + name, sha: pr.head.sha }) });
    }
    backup = await getArchive(branch);
  }
  if (!backup || backup.sha !== pr.head.sha) throw new Error("Archive SHA mismatch or missing backup; deletion blocked for " + branch);
  const prior = rowsFrom((await getRegister()).text).find(x => x.branch === branch);
  if (prior?.status !== "Restored" && prior?.status !== "Deleted") {
    await updateRegister({ branch, pr: pr.number, status: "Archived", sha: pr.head.sha, archiveRef: name, archivedAt: backup.archivedAt || new Date().toISOString(), deletedAt: "", recovery: backup.kind === "tag" ? "Restore workflow available" : "Restore workflow available (archive branch)" });
  }
  console.log("Verified " + backup.kind + " archive " + name + " -> " + pr.head.sha);
}
async function mergedFeaturePRs() {
  const prs = await call("/pulls?state=closed&base=development&per_page=100");
  return (prs || []).filter(p => p.merged_at && p.head.repo?.full_name === repo && eligible(p.head.ref));
}
async function archiveBacklog() {
  const failures = [];
  for (const p of await mergedFeaturePRs()) {
    try { await archive(p); }
    catch (error) {
      failures.push("PR #" + p.number + " (" + p.head.ref + "): " + error.message);
      console.log("Archive skipped without deleting anything: " + failures[failures.length - 1]);
    }
  }
  if (failures.length) console.log("Backlog archive finished with " + failures.length + " item(s) requiring manual review.");
  else console.log("Backlog archive completed successfully.");
  console.log("This operation never deletes branches.");
}
async function cleanup() {
  for (const p of await mergedFeaturePRs()) {
    const branch = p.head.ref, name = tagName(branch);
    const prior = rowsFrom((await getRegister()).text).find(x => x.branch === branch);
    if (prior?.status === "Restored" || prior?.status === "Deleted") { console.log("Previously restored/deleted branch is protected from repeat cleanup: " + branch); continue; }
    const backup = await getArchive(branch);
    if (!backup || backup.sha !== p.head.sha) { console.log("No matching archive; skip " + branch); continue; }
    const archived = Date.parse(backup.archivedAt || prior?.archivedAt || "");
    if (!Number.isFinite(archived) || Date.now() - archived < grace) { console.log("Grace period active; skip " + branch); continue; }
    const branchRef = await call("/git/ref/heads/" + encPath(branch));
    if (!branchRef) {
      if (prior?.status !== "Deleted") await updateRegister({ branch, pr: p.number, status: "Deleted", sha: p.head.sha, archiveRef: name, archivedAt: backup.archivedAt, deletedAt: new Date().toISOString(), recovery: "Available" });
      continue;
    }
    if (branchRef.object.sha !== p.head.sha) { console.log("Branch moved; skip " + branch); continue; }
    await call("/git/refs/heads/" + encPath(branch), { method: "DELETE" });
    await updateRegister({ branch, pr: p.number, status: "Deleted", sha: p.head.sha, archiveRef: name, archivedAt: backup.archivedAt, deletedAt: new Date().toISOString(), recovery: "Available" });
    console.log("Deleted " + branch + "; retained " + name + ".");
  }
}
async function restore(branch) {
  if (!eligible(branch)) throw new Error("Only supported topic branches can be restored.");
  const backup = await getArchive(branch);
  if (!backup) throw new Error("No archive found for " + branch);
  if (await call("/git/ref/heads/" + encPath(branch))) throw new Error("Branch already exists; refusing to overwrite.");
  await call("/git/refs", { method: "POST", body: JSON.stringify({ ref: "refs/heads/" + branch, sha: backup.sha }) });
  await updateRegister({ branch, sha: backup.sha, archiveRef: tagName(branch), status: "Restored", recovery: "Restored " + new Date().toISOString() });
  console.log("Restored " + branch + " at " + backup.sha);
}
const event = process.env.EVENT_NAME;
const headCommitMessage = process.env.HEAD_COMMIT_MESSAGE || "";
const isRegisterOnlyAutomationCommit = headCommitMessage.startsWith("docs: update recoverable branch lifecycle register");
if (event === "pull_request") {
  if (process.env.PR_ACTION === "closed" && process.env.PR_MERGED === "true") {
    const p = await call("/pulls/" + Number(process.env.PR_NUMBER));
    if (p) await archive(p);
  }
} else if (event === "push" && isRegisterOnlyAutomationCommit) {
  console.log("Skipping register-only automation commit; this prevents a self-triggering push loop.");
} else if (event === "push") { await archiveBacklog(); await cleanup(); }
else if (event === "schedule") await cleanup();
else if (event === "workflow_dispatch") {
  if (process.env.INPUT_ACTION === "archive_backlog") await archiveBacklog();
  else if (process.env.INPUT_ACTION === "cleanup") { await archiveBacklog(); await cleanup(); }
  else if (process.env.INPUT_ACTION === "restore") {
    if (process.env.INPUT_CONFIRM_RESTORE !== "yes") throw new Error("Set confirm_restore to yes.");
    await restore(process.env.INPUT_BRANCH || "");
  } else throw new Error("Unsupported workflow action.");
} else console.log("No action for event " + event);
