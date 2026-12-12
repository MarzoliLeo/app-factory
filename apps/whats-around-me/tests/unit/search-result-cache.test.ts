import { describe, expect, it } from "vitest";

import { SearchResultCache } from "../../app/services/search/search-result-cache";

describe("SearchResultCache", () => {
  const keepAll = () => true;

  it("answers a repeated search from memory", async () => {
    const cache = new SearchResultCache<string>(60_000, 10);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    expect(await cache.remember("?q=Cesena", load, keepAll)).toBe("result 1");
    expect(await cache.remember("?q=Cesena", load, keepAll)).toBe("result 1");
    expect(loads).toBe(1);
  });

  it("asks again once the result is too old", async () => {
    let time = 0;
    const cache = new SearchResultCache<string>(1000, 10, () => time);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    await cache.remember("?q=Cesena", load, keepAll);
    time = 1000;
    expect(await cache.remember("?q=Cesena", load, keepAll)).toBe("result 2");
  });

  it("does not keep results that fail the check, nor anything after clear", async () => {
    const cache = new SearchResultCache<string>(60_000, 10);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    await cache.remember("?q=Forlì", load, () => false);
    expect(await cache.remember("?q=Forlì", load, keepAll)).toBe("result 2");
    cache.clear();
    expect(await cache.remember("?q=Forlì", load, keepAll)).toBe("result 3");
  });

  it("forgets the oldest search when full", async () => {
    const cache = new SearchResultCache<string>(60_000, 2);
    let loads = 0;
    const load = async () => `result ${++loads}`;
    await cache.remember("a", load, keepAll);
    await cache.remember("b", load, keepAll);
    await cache.remember("c", load, keepAll);
    expect(await cache.remember("b", load, keepAll)).toBe("result 2");
    expect(await cache.remember("a", load, keepAll)).toBe("result 4");
  });
});
