export default {
  async fetch(req, { BUCKET: b }) {
    const p = new URL(req.url).pathname,
      m = req.method,
      k = p.slice(1),
      headers = {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      };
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
    const fail = (status) => new Response("", { status, headers });
    if (m !== "POST") return fail(405);
    if (Number(req.headers.get("content-length")) > 5100000) return fail(413);
    try {
      const form = await req.formData(),
        token = form.get("token");
      if (typeof token !== "string" || !/^[a-f0-9-]{36}$/.test(token))
        return fail(400);
      const previous = await b.head(k);
      if (previous && previous.customMetadata.owner !== token) return fail(403);
      if (form.get("action") === "delete") {
        if (!previous) return fail(404);
        await b.delete(k);
        return Response.json(true, { headers });
      }
      const { year, recipient, what, who, thanks } = JSON.parse(
        form.get("info"),
      );
      if (
        !/^20[0-9]{2}$/.test(year) ||
        !["Me", "Dad", "Mom", "Sister"].includes(recipient) ||
        typeof what !== "string" ||
        what.length > 65 ||
        typeof who !== "string" ||
        who.length > 55
      )
        return fail(400);
      const time = previous
        ? JSON.parse(previous.customMetadata.info).time
        : Date.now();
      const info = JSON.stringify({
        year,
        recipient,
        what,
        who,
        thanks: !!thanks,
        time,
      }).replace(
        /[\u0080-\uffff]/g,
        (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
      );
      let pic = form.get("pic");
      if (pic) {
        if (pic.type !== "image/jpeg" || pic.size > 5000000) return fail(415);
        const bytes = new Uint8Array(await pic.slice(0, 3).arrayBuffer());
        if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255)
          return fail(400);
      } else if (previous) pic = await (await b.get(k)).arrayBuffer();
      else return fail(400);
      const result = await b.put(
        k,
        pic instanceof ArrayBuffer ? pic : await pic.arrayBuffer(),
        {
          customMetadata: { info, owner: token },
          onlyIf: previous
            ? { etagMatches: previous.etag }
            : { etagDoesNotMatch: "*" },
        },
      );
      return result ? Response.json(true, { headers }) : fail(409);
    } catch (error) {
      console.error(error.name, error.message.slice(0, 120));
      return fail(400);
    }
  },
};
