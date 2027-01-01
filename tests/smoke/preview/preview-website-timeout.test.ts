/*
 * preview-website-timeout.test.ts
 *
 * Copyright (C) 2026 Posit Software, PBC
 *
 * quarto preview --timeout of a website project exits after the last
 * live-reload client disconnects (#15604).
 */

import { assert } from "../../asserts.ts";
import { unitTest } from "../../test.ts";
import { withTempDir } from "../../utils.ts";
import {
  closeWebSocket,
  connectPreviewSocket,
  startPreview,
  stopPreview,
} from "./preview-helpers.ts";
import { join } from "../../../src/deno_ral/path.ts";
import { writeTextFileSync } from "../../../src/deno_ral/fs.ts";

unitTest(
  "preview - a website project exits after the last client disconnects with --timeout",
  () =>
    withTempDir(async (dir) => {
      writeTextFileSync(
        join(dir, "_quarto.yml"),
        "project:\n  type: website\n",
      );
      writeTextFileSync(
        join(dir, "index.qmd"),
        "---\ntitle: Home\n---\n\nHello.\n",
      );
      const run = await startPreview(dir, ["--timeout", "2"]);
      try {
        const ws = await connectPreviewSocket(run, 10000);
        await closeWebSocket(ws);
        const exited = await Promise.race([
          run.child.status.then(() => true),
          new Promise<boolean>((resolve) =>
            setTimeout(() => resolve(false), 30000)
          ),
        ]);
        assert(
          exited,
          `website preview still running 30 s after the last client closed\n${run.log()}`,
        );
      } finally {
        await stopPreview(run, false);
      }
    }, "quarto-preview-website-timeout"),
  { timeout: 180000 },
);
