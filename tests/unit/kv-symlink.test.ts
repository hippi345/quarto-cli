/*
 * kv-symlink.test.ts
 *
 * Copyright (C) 2026 Posit Software, PBC
 *
 * Deno KV cannot open a database through a symbolic link (#15603).
 */

import { assertEquals } from "../asserts.ts";
import { unitTest } from "../test.ts";
import { withTempDir } from "../utils.ts";
import { join } from "../../src/deno_ral/path.ts";
import { openKv } from "../../src/deno_ral/kv.ts";

unitTest(
  "kv - openKv works when the cache folder is reached through a symbolic link",
  () =>
    withTempDir(async (dir) => {
      const real = join(dir, "real-cache");
      await Deno.mkdir(join(real, "sass"), { recursive: true });
      const link = join(dir, "link-cache");
      await Deno.symlink(real, link);

      const kv = await openKv(join(link, "sass", "sass.kv"));
      try {
        await kv.set(["k"], 42);
        assertEquals((await kv.get<number>(["k"])).value, 42);
      } finally {
        kv.close();
      }
    }, "quarto-kv-symlink"),
);
