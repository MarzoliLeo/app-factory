import { describe, expect, it } from "vitest";

import { PageDataCache } from "../../app/services/page-data-cache";

describe("PageDataCache", () => {
  const keepAll = { maxAgeMs: 60_000 };

  it("answers a repeated search from memory", async () => {
    const cache = new PageDataCache(10);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    expect(await cache.remember("?q=Cesena", load, keepAll)).toBe("result 1");
    expect(await cache.remember("?q=Cesena", load, keepAll)).toBe("result 1");
    expect(loads).toBe(1);
  });

  it("asks again once the result is too old", async () => {
    let time = 0;
    const cache = new PageDataCache(10, () => time);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    await cache.remember("?q=Cesena", load, keepAll);
    time = 60_000;
    expect(await cache.remember("?q=Cesena", load, keepAll)).toBe("result 2");
  });

  it("does not keep results that fail the check, nor anything after clear", async () => {
    const cache = new PageDataCache(10);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    await cache.remember("?q=Forlì", load, { ...keepAll, keep: () => false });
    expect(await cache.remember("?q=Forlì", load, keepAll)).toBe("result 2");
    cache.clear();
    expect(await cache.remember("?q=Forlì", load, keepAll)).toBe("result 3");
  });

  it("forgets the oldest search when full", async () => {
    const cache = new PageDataCache(2);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    await cache.remember("a", load, keepAll);
    await cache.remember("b", load, keepAll);
    await cache.remember("c", load, keepAll);
    expect(await cache.remember("b", load, keepAll)).toBe("result 2");
    expect(await cache.remember("a", load, keepAll)).toBe("result 4");
  });

  it("changes in place only the pages asked for", async () => {
    const cache = new PageDataCache(10);
    await cache.remember("search?q=Cesena", async () => ["a"], keepAll);
    await cache.remember("/saved", async () => ["a"], keepAll);
    cache.change<string[]>("search", (ids) => [...ids, "b"]);
    cache.change("/saved", () => null);
    const reload = async () => ["again"];
    expect(await cache.remember("search?q=Cesena", reload, keepAll)).toEqual(["a", "b"]);
    expect(await cache.remember("/saved", reload, keepAll)).toEqual(["again"]);
  });
});
