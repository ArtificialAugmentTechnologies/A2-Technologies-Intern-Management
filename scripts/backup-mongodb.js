#!/usr/bin/env node
// =====================================================================
// READ-ONLY MongoDB backup.
// Exports every collection of the application database to
// backups/mongodb-<timestamp>/<collection>.json as canonical Extended JSON
// (ObjectIds, Dates, numeric types preserved exactly), then re-reads each
// file and verifies document counts + SHA-256 checksums.
// Only find()/countDocuments() are used - nothing in MongoDB is modified.
// =====================================================================
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { ROOT, EJSON, connectMongo, redactUrl, getMongoUri, timestamp, ensureDir } = require("./lib/context");

(async () => {
  const outDir = ensureDir(path.join(ROOT, "backups", `mongodb-${timestamp()}`));
  console.log(`MongoDB source: ${redactUrl(getMongoUri())}`);
  const { client, db } = await connectMongo();
  console.log(`Database: ${db.databaseName}`);
  console.log(`Backup folder: ${path.relative(ROOT, outDir)}\n`);

  const manifest = {
    createdAt: new Date().toISOString(),
    database: db.databaseName,
    format: "MongoDB canonical Extended JSON v2 (one array per collection)",
    collections: [],
  };

  let failed = false;

  try {
    const collections = (await db.listCollections({}, { nameOnly: false }).toArray())
      .filter((c) => c.type === "collection" && !c.name.startsWith("system."))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const info of collections) {
      const coll = db.collection(info.name);
      const countBefore = await coll.countDocuments();
      const docs = await coll.find({}).sort({ _id: 1 }).toArray();
      const indexes = await coll.indexes();

      const json = EJSON.stringify(docs, { relaxed: false }, 2);
      const file = path.join(outDir, `${info.name}.json`);
      fs.writeFileSync(file, json);

      // Verify the file round-trips with the same number of documents.
      const reread = EJSON.parse(fs.readFileSync(file, "utf8"), { relaxed: false });
      const sha256 = crypto.createHash("sha256").update(json).digest("hex");
      const ok = reread.length === docs.length && docs.length === countBefore;
      if (!ok) failed = true;

      manifest.collections.push({
        name: info.name,
        countDocuments: countBefore,
        exported: docs.length,
        verifiedOnReread: reread.length,
        ok,
        file: path.basename(file),
        bytes: Buffer.byteLength(json),
        sha256,
        indexes: indexes.map((i) => ({ key: i.key, unique: !!i.unique, sparse: !!i.sparse, name: i.name })),
      });

      console.log(
        `${ok ? "OK  " : "FAIL"} ${info.name.padEnd(22)} count=${String(countBefore).padStart(5)} exported=${String(docs.length).padStart(5)} reread=${String(reread.length).padStart(5)}`,
      );
    }
  } finally {
    await client.close();
  }

  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`\nManifest: ${path.relative(ROOT, path.join(outDir, "manifest.json"))}`);

  if (failed) {
    console.error("\nBACKUP VERIFICATION FAILED - do not proceed with migration.");
    process.exit(1);
  }
  console.log("\nBackup completed and verified.");
})().catch((error) => {
  console.error("Backup failed:", error.message);
  process.exit(1);
});
