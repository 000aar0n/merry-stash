import test from "node:test";
import assert from "node:assert/strict";
import app from "./dist/server/index.js";
test("save, edit without losing the image, list and delete", async () => {
  const data = new Map();
  const BUCKET = {
    put: async (key, pic, opt) => {
      const body = await new Response(pic).arrayBuffer();
      data.set(key, { key, body, arrayBuffer: async () => body, ...opt });
    },
    get: (k) => data.get(k),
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
  f.set("info", '{"what":"Hat"}');
  f.set("pic", new Blob(["photo"]));
  assert.ok((await call(id, "PUT", f)).ok);
  f.delete("pic");
  f.set("info", '{"thanks":true}');
  assert.ok((await call(id, "PUT", f)).ok);
  assert.equal(await (await call(id)).text(), "photo");
  assert.deepEqual(await (await call("list")).json(), [{ id, thanks: true }]);
  await call(id, "DELETE");
  assert.equal(data.size, 0);
});
