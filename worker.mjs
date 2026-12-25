export default {
  async fetch(req, { BUCKET: b }) {
    const p = new URL(req.url).pathname,
      m = req.method,
      k = p.slice(1),
      headers = { "Cache-Control": "no-store" };
    if (p === "/album.jpg")
      return new Response(
        Uint8Array.from(atob(COVER), (c) => c.charCodeAt(0)),
        {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "private,max-age=86400",
          },
        },
      );
    if (p === "/")
      return new Response(PAGE, {
        headers: { "Content-Type": "text/html;charset=utf-8" },
      });
    if (p === "/list") {
      let rows = [],
        cursor;
      do {
        let r = await b.list({ include: ["customMetadata"], cursor });
        rows.push(
          ...r.objects.map((o) => ({
            id: o.key,
            ...JSON.parse(o.customMetadata.info),
          })),
        );
        cursor = r.truncated ? r.cursor : null;
      } while (cursor);
      return Response.json(rows, { headers });
    }
    if (!/^g[a-z0-9-]{10,60}$/.test(k))
      return new Response("", { status: 404 });
    if (m === "GET") {
      let o = await b.get(k);
      return o
        ? new Response(o.body, {
            headers: { ...headers, "Content-Type": "image/jpeg" },
          })
        : new Response("", { status: 404 });
    }
    if (req.headers.get("x-gift") !== "1")
      return new Response("", { status: 403 });
    if (m === "DELETE") await b.delete(k);
    else if (m === "PUT") {
      let f = await req.formData(),
        info = f.get("info"),
        pic = f.get("pic");
      if (!info || info.length > 1500) return new Response("", { status: 400 });
      JSON.parse(info);
      if (!pic) pic = await (await b.get(k))?.arrayBuffer();
      if (!pic || (pic.size ?? pic.byteLength) > 5000000)
        return new Response("", { status: 400 });
      await b.put(k, pic, { customMetadata: { info } });
    } else return new Response("", { status: 405 });
    return Response.json(true);
  },
};
