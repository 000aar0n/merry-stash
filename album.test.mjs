import test from "node:test";
import assert from "node:assert/strict";
import app from "./dist/server/index.js";
test("save, edit without losing the image, list and delete", async () => {
  const data = new Map();
  const BUCKET = {
    put: async (key, pic, opt) => {
      const body = await new Response(pic).arrayBuffer();
      data.set(key, { key, body, arrayBuffer: async () => body, ...opt });
      return true;
    },
    get: (k) => data.get(k),
    head: (k) => data.get(k),
    list: () => ({ objects: [...data.values()] }),
    delete: (k) => data.delete(k),
  };
  const call = (p, method = "GET", body) =>
    app.fetch(
      new Request("https://test/" + p, {
        method,
        body,
        headers: { "x-gift": "1" },
      }),
      { BUCKET },
    );
  const f = new FormData(),
    id = "g12345678900";
  const info = {
    year: "2026",
    recipient: "Me",
    what: "Hat",
    who: "",
    thanks: false,
  };
  const token = crypto.randomUUID();
  f.set("token", token);
  f.set("info", JSON.stringify(info));
  f.set(
    "pic",
    new Blob([new Uint8Array([255, 216, 255, 217])], { type: "image/jpeg" }),
  );
  assert.ok((await call(id, "POST", f)).ok);
  f.delete("pic");
  f.set("info", JSON.stringify({ ...info, thanks: true }));
  assert.ok((await call(id, "POST", f)).ok);
  const list = await (await call("list")).json();
  assert.equal(list[0].thanks, true);
  assert.ok(!JSON.stringify(list).includes(token));
  f.set("action", "delete");
  f.set("token", crypto.randomUUID());
  assert.equal((await call(id, "POST", f)).status, 403);
  f.set("token", token);
  assert.ok((await call(id, "POST", f)).ok);
  assert.equal(data.size, 0);
});
