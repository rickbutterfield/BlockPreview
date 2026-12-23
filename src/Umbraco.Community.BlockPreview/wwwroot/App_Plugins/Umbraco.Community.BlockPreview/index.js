import { UMB_AUTH_CONTEXT as Mt } from "@umbraco-cms/backoffice/auth";
import { UmbContextToken as Vt, UmbContextConsumer as Rt } from "@umbraco-cms/backoffice/context-api";
import { DOMPurify as qt } from "@umbraco-cms/backoffice/external/dompurify";
import { nothing as Lt, html as le, ifDefined as Fe, css as ge, property as V, state as X, query as It, customElement as Ce } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_MANAGER_CONTEXT as Kt, UMB_BLOCK_WORKSPACE_CONTEXT as Xe } from "@umbraco-cms/backoffice/block";
import { UMB_PARENT_ENTITY_CONTEXT as $t } from "@umbraco-cms/backoffice/entity";
import { UmbLitElement as Wt } from "@umbraco-cms/backoffice/lit-element";
import { UMB_PROPERTY_DATASET_CONTEXT as zt } from "@umbraco-cms/backoffice/property";
import { UmbApiError as Gt, tryExecute as $ } from "@umbraco-cms/backoffice/resources";
import { observeMultiple as D, UmbStringState as Je } from "@umbraco-cms/backoffice/observable-api";
import { UmbControllerBase as ht } from "@umbraco-cms/backoffice/class-api";
import { UMB_BLOCK_GRID_ENTRY_CONTEXT as jt, UMB_BLOCK_GRID_MANAGER_CONTEXT as Ht } from "@umbraco-cms/backoffice/block-grid";
import { UMB_CONTENT_WORKSPACE_CONTEXT as j } from "@umbraco-cms/backoffice/content";
import { UMB_BLOCK_LIST_ENTRY_CONTEXT as Ft, UMB_BLOCK_LIST_MANAGER_CONTEXT as Xt } from "@umbraco-cms/backoffice/block-list";
import { UMB_BLOCK_SINGLE_ENTRY_CONTEXT as Jt, UMB_BLOCK_SINGLE_MANAGER_CONTEXT as Yt } from "@umbraco-cms/backoffice/block-single";
import { UMB_BLOCK_RTE_ENTRY_CONTEXT as Qt, UMB_BLOCK_RTE_MANAGER_CONTEXT as Zt } from "@umbraco-cms/backoffice/block-rte";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as es } from "@umbraco-cms/backoffice/document";
const ts = {
  bodySerializer: (t) => JSON.stringify(t, (e, s) => typeof s == "bigint" ? s.toString() : s)
};
function ss({
  onRequest: t,
  onSseError: e,
  onSseEvent: s,
  responseTransformer: i,
  responseValidator: r,
  sseDefaultRetryDelay: a,
  sseMaxRetryAttempts: o,
  sseMaxRetryDelay: f,
  sseSleepFn: b,
  url: x,
  ...S
}) {
  let E;
  const T = b ?? ((d) => new Promise((v) => setTimeout(v, d)));
  return { stream: async function* () {
    let d = a ?? 3e3, v = 0;
    const g = S.signal ?? new AbortController().signal;
    for (; !g.aborted; ) {
      v++;
      const C = S.headers instanceof Headers ? S.headers : new Headers(S.headers);
      E !== void 0 && C.set("Last-Event-ID", E);
      try {
        const u = {
          redirect: "follow",
          ...S,
          body: S.serializedBody,
          headers: C,
          signal: g
        };
        let p = new Request(x, u);
        t && (p = await t(x, u));
        const n = await (S.fetch ?? globalThis.fetch)(p);
        if (!n.ok) throw new Error(`SSE failed: ${n.status} ${n.statusText}`);
        if (!n.body) throw new Error("No body in SSE response");
        const h = n.body.pipeThrough(new TextDecoderStream()).getReader();
        let c = "";
        const y = () => {
          try {
            h.cancel();
          } catch {
          }
        };
        g.addEventListener("abort", y);
        try {
          for (; ; ) {
            const { done: m, value: _ } = await h.read();
            if (m) break;
            c += _, c = c.replace(/\r\n?/g, `
`);
            const A = c.split(`

`);
            c = A.pop() ?? "";
            for (const B of A) {
              const ae = B.split(`
`), P = [];
              let Ge;
              for (const M of ae)
                if (M.startsWith("data:"))
                  P.push(M.replace(/^data:\s*/, ""));
                else if (M.startsWith("event:"))
                  Ge = M.replace(/^event:\s*/, "");
                else if (M.startsWith("id:"))
                  E = M.replace(/^id:\s*/, "");
                else if (M.startsWith("retry:")) {
                  const He = Number.parseInt(M.replace(/^retry:\s*/, ""), 10);
                  Number.isNaN(He) || (d = He);
                }
              let K, je = !1;
              if (P.length) {
                const M = P.join(`
`);
                try {
                  K = JSON.parse(M), je = !0;
                } catch {
                  K = M;
                }
              }
              je && (r && await r(K), i && (K = await i(K))), s?.({
                data: K,
                event: Ge,
                id: E,
                retry: d
              }), P.length && (yield K);
            }
          }
        } finally {
          g.removeEventListener("abort", y), h.releaseLock();
        }
        break;
      } catch (u) {
        if (e?.(u), o !== void 0 && v >= o)
          break;
        const p = Math.min(d * 2 ** (v - 1), f ?? 3e4);
        await T(p);
      }
    }
  }() };
}
const is = (t) => {
  switch (t) {
    case "label":
      return ".";
    case "matrix":
      return ";";
    case "simple":
      return ",";
    default:
      return "&";
  }
}, rs = (t) => {
  switch (t) {
    case "form":
      return ",";
    case "pipeDelimited":
      return "|";
    case "spaceDelimited":
      return "%20";
    default:
      return ",";
  }
}, ns = (t) => {
  switch (t) {
    case "label":
      return ".";
    case "matrix":
      return ";";
    case "simple":
      return ",";
    default:
      return "&";
  }
}, dt = ({
  allowReserved: t,
  explode: e,
  name: s,
  style: i,
  value: r
}) => {
  if (!e) {
    const f = (t ? r : r.map((b) => encodeURIComponent(b))).join(rs(i));
    switch (i) {
      case "label":
        return `.${f}`;
      case "matrix":
        return `;${s}=${f}`;
      case "simple":
        return f;
      default:
        return `${s}=${f}`;
    }
  }
  const a = is(i), o = r.map((f) => i === "label" || i === "simple" ? t ? f : encodeURIComponent(f) : Ee({
    allowReserved: t,
    name: s,
    value: f
  })).join(a);
  return i === "label" || i === "matrix" ? a + o : o;
}, Ee = ({
  allowReserved: t,
  name: e,
  value: s
}) => {
  if (s == null)
    return "";
  if (typeof s == "object")
    throw new Error(
      "Deeply-nested arrays/objects aren’t supported. Provide your own `querySerializer()` to handle these."
    );
  return `${e}=${t ? s : encodeURIComponent(s)}`;
}, pt = ({
  allowReserved: t,
  explode: e,
  name: s,
  style: i,
  value: r,
  valueOnly: a
}) => {
  if (r instanceof Date)
    return a ? r.toISOString() : `${s}=${r.toISOString()}`;
  if (i !== "deepObject" && !e) {
    let b = [];
    Object.entries(r).forEach(([S, E]) => {
      b = [...b, S, t ? E : encodeURIComponent(E)];
    });
    const x = b.join(",");
    switch (i) {
      case "form":
        return `${s}=${x}`;
      case "label":
        return `.${x}`;
      case "matrix":
        return `;${s}=${x}`;
      default:
        return x;
    }
  }
  const o = ns(i), f = Object.entries(r).map(
    ([b, x]) => Ee({
      allowReserved: t,
      name: i === "deepObject" ? `${s}[${b}]` : b,
      value: x
    })
  ).join(o);
  return i === "label" || i === "matrix" ? o + f : f;
}, os = /\{[^{}]+\}/g, as = ({ path: t, url: e }) => {
  let s = e;
  const i = e.match(os);
  if (i)
    for (const r of i) {
      let a = !1, o = r.substring(1, r.length - 1), f = "simple";
      o.endsWith("*") && (a = !0, o = o.substring(0, o.length - 1)), o.startsWith(".") ? (o = o.substring(1), f = "label") : o.startsWith(";") && (o = o.substring(1), f = "matrix");
      const b = t[o];
      if (b == null)
        continue;
      if (Array.isArray(b)) {
        s = s.replace(r, dt({ explode: a, name: o, style: f, value: b }));
        continue;
      }
      if (typeof b == "object") {
        s = s.replace(
          r,
          pt({
            explode: a,
            name: o,
            style: f,
            value: b,
            valueOnly: !0
          })
        );
        continue;
      }
      if (f === "matrix") {
        s = s.replace(
          r,
          `;${Ee({
            name: o,
            value: b
          })}`
        );
        continue;
      }
      const x = encodeURIComponent(
        f === "label" ? `.${b}` : b
      );
      s = s.replace(r, x);
    }
  return s;
}, ls = ({
  baseUrl: t,
  path: e,
  query: s,
  querySerializer: i,
  url: r
}) => {
  const a = r.startsWith("/") ? r : `/${r}`;
  let o = (t ?? "") + a;
  e && (o = as({ path: e, url: o }));
  let f = s ? i(s) : "";
  return f.startsWith("?") && (f = f.substring(1)), f && (o += `?${f}`), o;
};
function Ye(t) {
  const e = t.body !== void 0;
  if (e && t.bodySerializer)
    return "serializedBody" in t ? t.serializedBody !== void 0 && t.serializedBody !== "" ? t.serializedBody : null : t.body !== "" ? t.body : null;
  if (e)
    return t.body;
}
const cs = async (t, e) => {
  const s = typeof e == "function" ? await e(t) : e;
  if (s)
    return t.scheme === "bearer" ? `Bearer ${s}` : t.scheme === "basic" ? `Basic ${btoa(s)}` : s;
}, ft = ({
  parameters: t = {},
  ...e
} = {}) => (i) => {
  const r = [];
  if (i && typeof i == "object")
    for (const a in i) {
      const o = i[a];
      if (o == null)
        continue;
      const f = t[a] || e;
      if (Array.isArray(o)) {
        const b = dt({
          allowReserved: f.allowReserved,
          explode: !0,
          name: a,
          style: "form",
          value: o,
          ...f.array
        });
        b && r.push(b);
      } else if (typeof o == "object") {
        const b = pt({
          allowReserved: f.allowReserved,
          explode: !0,
          name: a,
          style: "deepObject",
          value: o,
          ...f.object
        });
        b && r.push(b);
      } else {
        const b = Ee({
          allowReserved: f.allowReserved,
          name: a,
          value: o
        });
        b && r.push(b);
      }
    }
  return r.join("&");
}, us = (t) => {
  if (!t)
    return "stream";
  const e = t.split(";")[0]?.trim();
  if (e) {
    if (e.startsWith("application/json") || e.endsWith("+json"))
      return "json";
    if (e === "multipart/form-data")
      return "formData";
    if (["application/", "audio/", "image/", "video/"].some((s) => e.startsWith(s)))
      return "blob";
    if (e.startsWith("text/"))
      return "text";
  }
}, hs = (t, e) => e ? !!(t.headers.has(e) || t.query?.[e] || t.headers.get("Cookie")?.includes(`${e}=`)) : !1, ds = async ({
  security: t,
  ...e
}) => {
  for (const s of t) {
    if (hs(e, s.name))
      continue;
    const i = await cs(s, e.auth);
    if (!i)
      continue;
    const r = s.name ?? "Authorization";
    switch (s.in) {
      case "query":
        e.query || (e.query = {}), e.query[r] = i;
        break;
      case "cookie":
        e.headers.append("Cookie", `${r}=${i}`);
        break;
      case "header":
      default:
        e.headers.set(r, i);
        break;
    }
  }
}, Qe = (t) => ls({
  baseUrl: t.baseUrl,
  path: t.path,
  query: t.query,
  querySerializer: typeof t.querySerializer == "function" ? t.querySerializer : ft(t.querySerializer),
  url: t.url
}), Ze = (t, e) => {
  const s = { ...t, ...e };
  return s.baseUrl?.endsWith("/") && (s.baseUrl = s.baseUrl.substring(0, s.baseUrl.length - 1)), s.headers = bt(t.headers, e.headers), s;
}, ps = (t) => {
  const e = [];
  return t.forEach((s, i) => {
    e.push([i, s]);
  }), e;
}, bt = (...t) => {
  const e = new Headers();
  for (const s of t) {
    if (!s)
      continue;
    const i = s instanceof Headers ? ps(s) : Object.entries(s);
    for (const [r, a] of i)
      if (a === null)
        e.delete(r);
      else if (Array.isArray(a))
        for (const o of a)
          e.append(r, o);
      else a !== void 0 && e.set(
        r,
        typeof a == "object" ? JSON.stringify(a) : a
      );
  }
  return e;
};
class Ae {
  constructor() {
    this.fns = [];
  }
  clear() {
    this.fns = [];
  }
  eject(e) {
    const s = this.getInterceptorIndex(e);
    this.fns[s] && (this.fns[s] = null);
  }
  exists(e) {
    const s = this.getInterceptorIndex(e);
    return !!this.fns[s];
  }
  getInterceptorIndex(e) {
    return typeof e == "number" ? this.fns[e] ? e : -1 : this.fns.indexOf(e);
  }
  update(e, s) {
    const i = this.getInterceptorIndex(e);
    return this.fns[i] ? (this.fns[i] = s, e) : !1;
  }
  use(e) {
    return this.fns.push(e), this.fns.length - 1;
  }
}
const fs = () => ({
  error: new Ae(),
  request: new Ae(),
  response: new Ae()
}), bs = ft({
  allowReserved: !1,
  array: {
    explode: !0,
    style: "form"
  },
  object: {
    explode: !0,
    style: "deepObject"
  }
}), ys = {
  "Content-Type": "application/json"
}, yt = (t = {}) => ({
  ...ts,
  headers: ys,
  parseAs: "auto",
  querySerializer: bs,
  ...t
}), ms = (t = {}) => {
  let e = Ze(yt(), t);
  const s = () => ({ ...e }), i = (S) => (e = Ze(e, S), s()), r = fs(), a = async (S) => {
    const E = {
      ...e,
      ...S,
      fetch: S.fetch ?? e.fetch ?? globalThis.fetch,
      headers: bt(e.headers, S.headers),
      serializedBody: void 0
    };
    E.security && await ds({
      ...E,
      security: E.security
    }), E.requestValidator && await E.requestValidator(E), E.body !== void 0 && E.bodySerializer && (E.serializedBody = E.bodySerializer(E.body)), (E.body === void 0 || E.serializedBody === "") && E.headers.delete("Content-Type");
    const T = E, k = Qe(T);
    return { opts: T, url: k };
  }, o = async (S) => {
    const E = S.throwOnError ?? e.throwOnError, T = S.responseStyle ?? e.responseStyle;
    let k, w;
    try {
      const { opts: d, url: v } = await a(S), g = {
        redirect: "follow",
        ...d,
        body: Ye(d)
      };
      k = new Request(v, g);
      for (const n of r.request.fns)
        n && (k = await n(k, d));
      const C = d.fetch;
      w = await C(k);
      for (const n of r.response.fns)
        n && (w = await n(w, k, d));
      const u = {
        request: k,
        response: w
      };
      if (w.ok) {
        const n = (d.parseAs === "auto" ? us(w.headers.get("Content-Type")) : d.parseAs) ?? "json";
        if (w.status === 204 || w.headers.get("Content-Length") === "0") {
          let c;
          switch (n) {
            case "arrayBuffer":
            case "blob":
            case "text":
              c = await w[n]();
              break;
            case "formData":
              c = new FormData();
              break;
            case "stream":
              c = w.body;
              break;
            case "json":
            default:
              c = {};
              break;
          }
          return d.responseStyle === "data" ? c : {
            data: c,
            ...u
          };
        }
        let h;
        switch (n) {
          case "arrayBuffer":
          case "blob":
          case "formData":
          case "text":
            h = await w[n]();
            break;
          case "json": {
            const c = await w.text();
            h = c ? JSON.parse(c) : {};
            break;
          }
          case "stream":
            return d.responseStyle === "data" ? w.body : {
              data: w.body,
              ...u
            };
        }
        return n === "json" && (d.responseValidator && await d.responseValidator(h), d.responseTransformer && (h = await d.responseTransformer(h))), d.responseStyle === "data" ? h : {
          data: h,
          ...u
        };
      }
      const p = await w.text();
      let l;
      try {
        l = JSON.parse(p);
      } catch {
      }
      throw l ?? p;
    } catch (d) {
      let v = d;
      for (const g of r.error.fns)
        g && (v = await g(v, w, k, S));
      if (v = v || {}, E)
        throw v;
      return T === "data" ? void 0 : {
        error: v,
        request: k,
        response: w
      };
    }
  }, f = (S) => (E) => o({ ...E, method: S }), b = (S) => async (E) => {
    const { opts: T, url: k } = await a(E);
    return ss({
      ...T,
      body: T.body,
      method: S,
      onRequest: async (w, d) => {
        let v = new Request(w, d);
        for (const g of r.request.fns)
          g && (v = await g(v, T));
        return v;
      },
      serializedBody: Ye(T),
      url: k
    });
  };
  return {
    buildUrl: (S) => Qe({ ...e, ...S }),
    connect: f("CONNECT"),
    delete: f("DELETE"),
    get: f("GET"),
    getConfig: s,
    head: f("HEAD"),
    interceptors: r,
    options: f("OPTIONS"),
    patch: f("PATCH"),
    post: f("POST"),
    put: f("PUT"),
    request: o,
    setConfig: i,
    sse: {
      connect: b("CONNECT"),
      delete: b("DELETE"),
      get: b("GET"),
      head: b("HEAD"),
      options: b("OPTIONS"),
      patch: b("PATCH"),
      post: b("POST"),
      put: b("PUT"),
      trace: b("TRACE")
    },
    trace: f("TRACE")
  };
}, O = ms(yt({ baseUrl: "http://localhost:26294/", throwOnError: !0 }));
class q {
  static storeDocumentValues(e) {
    return (e.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/document-values",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  static previewGridBlock(e) {
    return (e.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/grid",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  /**
   * @deprecated
   */
  static getGridStylesheet(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/preview/grid/stylesheet", ...e });
  }
  static getGridStylesheets(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/preview/grid/stylesheets", ...e });
  }
  static previewListBlock(e) {
    return (e.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/list",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  /**
   * @deprecated
   */
  static getListStylesheet(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/preview/list/stylesheet", ...e });
  }
  static getListStylesheets(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/preview/list/stylesheets", ...e });
  }
  static previewRichTextMarkup(e) {
    return (e.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/rte",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  /**
   * @deprecated
   */
  static getRteStylesheet(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/preview/rte/stylesheet", ...e });
  }
  static getRteStylesheets(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/preview/rte/stylesheets", ...e });
  }
  static previewSingleBlock(e) {
    return (e.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/single",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  static getSingleBlockStylesheets(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/preview/single/stylesheets", ...e });
  }
  static getSettings(e) {
    return (e?.client ?? O).get({ url: "/umbraco/block-preview/api/v1/settings", ...e });
  }
}
const mt = new Vt("BlockPreviewContext"), ks = "javascript:;", vs = "umb-", ws = ["umb-block-grid-areas-container", "umb-block-grid-entries"], et = ["allow-scripts", "allow-popups", "allow-presentation"], _s = ["allow-same-origin", "allow-popups-to-escape-sandbox"], gs = [
  "https://www.youtube.com/embed/",
  "https://www.youtube-nocookie.com/embed/",
  "https://player.vimeo.com/video/",
  "https://www.google.com/maps/embed?",
  "https://www.google.com/maps/embed/"
], Se = qt(window);
Se.addHook("uponSanitizeAttribute", (t, e) => {
  t.nodeName === "A" && e.attrName === "href" && e.attrValue === ks && (e.forceKeepAttr = !0);
});
Se.addHook("beforeSanitizeElements", (t) => {
  if (t instanceof HTMLStyleElement && t.textContent) {
    const e = t.textContent.replace(/<(?=\d)/g, "< ").replace(/<(?=[/\w!])/g, "\\3C ");
    e !== t.textContent && (t.textContent = e);
  }
});
Se.addHook("afterSanitizeAttributes", (t) => {
  const e = t;
  if (t.nodeName.toLowerCase() === "use") {
    for (const r of ["href", "xlink:href"])
      e.hasAttribute(r) && !Cs(e.getAttribute(r)) && e.removeAttribute(r);
    return;
  }
  if (t.nodeName !== "IFRAME") return;
  const s = Es(e.getAttribute("src")) ? [...et, ..._s] : et, i = e.getAttribute("sandbox")?.toLowerCase().split(/\s+/);
  e.setAttribute("sandbox", s.filter((r) => !i || i.includes(r)).join(" "));
});
function Cs(t) {
  try {
    return new URL(t, window.location.href).origin === window.location.origin;
  } catch {
    return !1;
  }
}
function Es(t) {
  if (!t) return !1;
  try {
    const { href: e } = new URL(t, window.location.href);
    return gs.some((s) => e.startsWith(s));
  } catch {
    return !1;
  }
}
function Ss(t) {
  return t && Se.sanitize(t, {
    // Keep leading <style> elements, which DOMPurify would otherwise drop with the <head>.
    FORCE_BODY: !0,
    ADD_TAGS: ["iframe", "link", "use"],
    ADD_ATTR: ["allow", "allowfullscreen", "area-key", "part", "slot", "frameborder", "loading", "referrerpolicy", "sandbox", "scrolling", "target"],
    // Let web components in block views through, but never the back office's own elements.
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: (e) => {
        const s = e.toLowerCase();
        return !s.startsWith(vs) || ws.includes(s);
      },
      attributeNameCheck: (e) => !/^on/i.test(e),
      allowCustomizedBuiltInElements: !1
    }
  });
}
const As = "blockpreview:rendered", Ts = "blockpreview:beforerender";
function kt(t, e, s) {
  const i = new CustomEvent(t, {
    bubbles: !0,
    composed: !0,
    detail: s
  });
  return e.dispatchEvent(i), i;
}
function Te(t, e) {
  return kt(As, t, e);
}
function ce(t, e) {
  return kt(Ts, t, e);
}
function xs(t, e, s) {
  if (!t) return t;
  const i = s.filter((r) => r.contentKey === e);
  return i.some((r) => !r.culture || r.culture === t) ? t : i.find((r) => r.culture)?.culture ?? t;
}
const Us = [
  "Umbraco.BlockGrid",
  "Umbraco.BlockList",
  "Umbraco.SingleBlock",
  "Umbraco.RichText"
];
function tt(t, e) {
  if (!t.documentTypeKey || !t.values)
    return;
  const s = (i) => !i || !!e && i.toLowerCase() === e.toLowerCase();
  return {
    documentTypeKey: t.documentTypeKey,
    names: (t.variants ?? []).filter((i) => !i.segment && s(i.culture)).map((i) => ({ culture: i.culture ?? null, name: i.name })),
    values: t.values.filter((i) => !i.segment && s(i.culture)).filter((i) => !Us.includes(i.editorAlias ?? "")).map((i) => ({
      alias: i.alias,
      culture: i.culture ?? null,
      segment: i.segment ?? null,
      value: i.value
    }))
  };
}
const Ps = 2 * 1024 * 1024, Bs = 4;
class Os {
  constructor(e) {
    this.store = e;
  }
  #e = /* @__PURE__ */ new Map();
  getKey(e) {
    if (!e)
      return Promise.resolve(void 0);
    const s = JSON.stringify(e), i = this.#e.get(s);
    if (i)
      return this.#e.delete(s), this.#e.set(s, i), i.promise;
    if (new Blob([JSON.stringify(s)]).size > Ps)
      return Promise.resolve(void 0);
    const r = {
      promise: this.store(s).catch(() => {
      }).then((a) => (r.key = a || void 0, !r.key && this.#e.get(s) === r && this.#e.delete(s), r.key))
    };
    return this.#e.set(s, r), this.#e.size > Bs && this.#e.delete(this.#e.keys().next().value), r.promise;
  }
  /**
   * Forgets a key the server no longer has, so the next `getKey` stores the values again. Previews that shared
   * the key each report it; only the first report has an effect.
   */
  forget(e) {
    for (const [s, i] of this.#e)
      i.key === e && this.#e.delete(s);
  }
}
var Ns = (function() {
  const t = () => {
  }, e = {
    morphStyle: "outerHTML",
    callbacks: {
      beforeNodeAdded: t,
      afterNodeAdded: t,
      beforeNodeMorphed: t,
      afterNodeMorphed: t,
      beforeNodeRemoved: t,
      afterNodeRemoved: t,
      beforeAttributeUpdated: t
    },
    head: {
      style: "merge",
      shouldPreserve: (k) => k.getAttribute("im-preserve") === "true",
      shouldReAppend: (k) => k.getAttribute("im-re-append") === "true",
      shouldRemove: t,
      afterHeadMorphed: t
    },
    restoreFocus: !0
  };
  function s(k, w, d = {}) {
    const v = S(k), g = E(w), C = x(v, g, d);
    return f(
      C,
      v,
      g,
      /** @param {MorphContext} ctx */
      (u) => {
        const p = r(u, () => u.morphStyle === "innerHTML" ? (a(u, v, g), Array.from(v.childNodes)) : i(u, v, g));
        return u.pantry.remove(), p;
      }
    );
  }
  function i(k, w, d) {
    const v = E(w);
    return a(
      k,
      v,
      d,
      // these two optional params are the secret sauce
      w,
      // start point for iteration
      w.nextSibling
      // end point for iteration
    ), Array.from(v.childNodes);
  }
  function r(k, w) {
    if (!k.config.restoreFocus) return w();
    let d = (
      /** @type {HTMLInputElement|HTMLTextAreaElement|null} */
      k.doc.activeElement
    );
    if (!(T.inputElement(d) || T.textAreaElement(d)))
      return w();
    const { id: v, selectionStart: g, selectionEnd: C } = d, u = w();
    if (v && v !== k.doc.activeElement?.getAttribute("id") && (d = k.target.querySelector(
      `[id="${CSS.escape(v)}"]`
    ), d?.focus()), d && !d.selectionEnd && C)
      try {
        d.setSelectionRange(g, C);
      } catch {
      }
    return u;
  }
  const a = /* @__PURE__ */ (function() {
    function k(l, n, h, c = null, y = null) {
      T.templateElement(n) && T.templateElement(h) && (n = n.content, h = h.content), c ||= n.firstChild;
      for (const m of h.childNodes) {
        if (c && c != y) {
          const A = d(
            l,
            m,
            c,
            y
          );
          if (A) {
            A !== c && g(l, c, A), o(A, m, l), c = A.nextSibling;
            continue;
          }
        }
        if (T.element(m)) {
          const A = (
            /** @type {String} */
            m.getAttribute("id")
          );
          if (l.persistentIds.has(A)) {
            const B = C(
              n,
              A,
              c,
              l
            );
            o(B, m, l), c = B.nextSibling;
            continue;
          }
        }
        const _ = w(
          n,
          m,
          c,
          l
        );
        _ && (c = _.nextSibling);
      }
      for (; c && c != y; ) {
        const m = c;
        c = c.nextSibling, v(l, m);
      }
    }
    function w(l, n, h, c) {
      if (c.callbacks.beforeNodeAdded(n) === !1) return null;
      if (c.idMap.has(n)) {
        const y = c.doc.createElementNS(
          /** @type {Element} */
          n.namespaceURI,
          /** @type {Element} */
          n.localName
        );
        return l.insertBefore(y, h), o(y, n, c), c.callbacks.afterNodeAdded(y), y;
      } else {
        const y = c.doc.importNode(n, !0);
        return l.insertBefore(y, h), c.callbacks.afterNodeAdded(y), y;
      }
    }
    const d = /* @__PURE__ */ (function() {
      function l(c, y, m, _) {
        let A = null, B = y.nextSibling, ae = 0, P = m;
        for (; P && P != _; ) {
          if (h(P, y)) {
            if (n(c, P, y))
              return P;
            A === null && (c.idMap.has(P) || (A = P));
          }
          if (A === null && B && h(P, B) && (ae++, B = B.nextSibling, ae >= 2 && (A = void 0)), c.activeElementAndParents.includes(P)) break;
          P = P.nextSibling;
        }
        return A || null;
      }
      function n(c, y, m) {
        let _ = c.idMap.get(y), A = c.idMap.get(m);
        if (!A || !_) return !1;
        for (const B of _)
          if (A.has(B))
            return !0;
        return !1;
      }
      function h(c, y) {
        const m = (
          /** @type {Element} */
          c
        ), _ = (
          /** @type {Element} */
          y
        );
        return m.nodeType === _.nodeType && m.tagName === _.tagName && // If oldElt has an `id` with possible state and it doesn't match newElt.id then avoid morphing.
        // We'll still match an anonymous node with an IDed newElt, though, because if it got this far,
        // its not persistent, and new nodes can't have any hidden state.
        // We can't use .id because of form input shadowing, and we can't count on .getAttribute's presence because it could be a document-fragment
        (!m.getAttribute?.("id") || m.getAttribute?.("id") === _.getAttribute?.("id"));
      }
      return l;
    })();
    function v(l, n) {
      if (n !== l.pantry)
        if (l.idMap.has(n))
          p(l.pantry, n, null);
        else {
          if (l.callbacks.beforeNodeRemoved(n) === !1) return;
          n.parentNode?.removeChild(n), l.callbacks.afterNodeRemoved(n);
        }
    }
    function g(l, n, h) {
      let c = n;
      for (; c && c !== h; ) {
        let y = (
          /** @type {Node} */
          c
        );
        c = c.nextSibling, v(l, y);
      }
      return c;
    }
    function C(l, n, h, c) {
      const y = `[id="${CSS.escape(n)}"]`, m = (
        /** @type {Element} - will always be found */
        // ctx.target.id unsafe because of form input shadowing
        // ctx.target could be a document fragment which doesn't have `getAttribute`
        c.target.getAttribute?.("id") === n && c.target || c.target.querySelector(y) || c.pantry.querySelector(y)
      );
      return u(m, c), p(l, m, h), m;
    }
    function u(l, n) {
      const h = (
        /** @type {String} */
        l.getAttribute("id")
      );
      for (; l = l.parentNode; ) {
        let c = n.idMap.get(l);
        c && (c.delete(h), c.size || n.idMap.delete(l));
      }
    }
    function p(l, n, h) {
      if (l.moveBefore)
        try {
          l.moveBefore(n, h);
        } catch {
          l.insertBefore(n, h);
        }
      else
        l.insertBefore(n, h);
    }
    return k;
  })(), o = /* @__PURE__ */ (function() {
    function k(u, p, l) {
      return l.ignoreActive && u === l.doc.activeElement ? null : (l.callbacks.beforeNodeMorphed(u, p) === !1 || (T.headElement(u) && l.head.style === "none" || (T.headElement(u) && l.head.style !== "morph" ? b(
        u,
        /** @type {HTMLHeadElement} */
        p,
        l
      ) : (w(u, p, l), C(u, l) || a(l, u, p))), l.callbacks.afterNodeMorphed(u, p)), u);
    }
    function w(u, p, l) {
      let n = p.nodeType;
      if (n === 1) {
        const h = (
          /** @type {Element} */
          u
        ), c = (
          /** @type {Element} */
          p
        ), y = h.attributes, m = c.attributes;
        for (const _ of m)
          h.getAttribute(_.name) !== _.value && (g(_.name, h, "update", l) || h.setAttributeNode(
            /** @type {Attr} */
            _.cloneNode()
          ));
        for (let _ = y.length - 1; 0 <= _; _--) {
          const A = y[_];
          if (A && !c.hasAttribute(A.name)) {
            if (g(A.name, h, "remove", l))
              continue;
            h.removeAttribute(A.name);
          }
        }
        C(h, l) || d(h, c, l);
      }
      (n === 8 || n === 3) && u.nodeValue !== p.nodeValue && (u.nodeValue = p.nodeValue);
    }
    function d(u, p, l) {
      if (T.inputElement(u) && T.inputElement(p) && p.type !== "file") {
        let n = p.value, h = u.value;
        v(u, p, "checked", l), v(u, p, "disabled", l), p.hasAttribute("value") ? h !== n && (g("value", u, "update", l) || (u.setAttribute("value", n), u.value = n)) : g("value", u, "remove", l) || (u.value = "", u.removeAttribute("value"));
      } else if (T.optionElement(u) && T.optionElement(p))
        v(u, p, "selected", l);
      else if (T.textAreaElement(u) && T.textAreaElement(p)) {
        let n = p.value, h = u.value;
        if (g("value", u, "update", l))
          return;
        n !== h && (u.value = n), u.firstChild && u.firstChild.nodeValue !== n && (u.firstChild.nodeValue = n);
      }
    }
    function v(u, p, l, n) {
      const h = p[l], c = u[l];
      if (h !== c) {
        const y = g(
          l,
          u,
          "update",
          n
        );
        y || (u[l] = p[l]), h ? y || u.setAttribute(l, "") : g(l, u, "remove", n) || u.removeAttribute(l);
      }
    }
    function g(u, p, l, n) {
      return u === "value" && n.ignoreActiveValue && p === n.doc.activeElement ? !0 : n.callbacks.beforeAttributeUpdated(u, p, l) === !1;
    }
    function C(u, p) {
      return !!p.ignoreActiveValue && u === p.doc.activeElement && u !== p.doc.body;
    }
    return k;
  })();
  function f(k, w, d, v) {
    if (k.head.block && k.head.style !== "none") {
      const g = w.querySelector("head"), C = d.querySelector("head");
      if (g && C) {
        const u = b(g, C, k);
        return Promise.all(u).then(() => {
          const p = Object.assign(k, {
            head: {
              block: !1,
              style: "none"
            }
          });
          return v(p);
        });
      }
    }
    return v(k);
  }
  function b(k, w, d) {
    let v = [], g = [], C = [], u = [], p = /* @__PURE__ */ new Map();
    for (const n of w.children)
      p.set(n.outerHTML, n);
    for (const n of k.children) {
      let h = p.has(n.outerHTML), c = d.head.shouldReAppend(n), y = d.head.shouldPreserve(n);
      h || y ? c ? g.push(n) : (p.delete(n.outerHTML), C.push(n)) : d.head.style === "append" ? c && (g.push(n), u.push(n)) : d.head.shouldRemove(n) !== !1 && g.push(n);
    }
    u.push(...p.values());
    let l = [];
    for (const n of u) {
      let h = (
        /** @type {ChildNode} */
        d.doc.createRange().createContextualFragment(n.outerHTML).firstChild
      );
      if (d.callbacks.beforeNodeAdded(h) !== !1) {
        if ("href" in h && h.href || "src" in h && h.src) {
          let c, y = new Promise(function(m) {
            c = m;
          });
          h.addEventListener("load", function() {
            c();
          }), l.push(y);
        }
        k.appendChild(h), d.callbacks.afterNodeAdded(h), v.push(h);
      }
    }
    for (const n of g)
      d.callbacks.beforeNodeRemoved(n) !== !1 && (k.removeChild(n), d.callbacks.afterNodeRemoved(n));
    return d.head.afterHeadMorphed(k, {
      added: v,
      kept: C,
      removed: g
    }), l;
  }
  const x = /* @__PURE__ */ (function() {
    function k(l, n, h) {
      const { persistentIds: c, idMap: y } = u(l, n), m = w(h), _ = m.morphStyle || "outerHTML";
      if (!["innerHTML", "outerHTML"].includes(_))
        throw `Do not understand how to morph style ${_}`;
      if (_ === "innerHTML" && !l.append)
        throw `Cannot morph the innerHTML of a ${l.nodeName} node, as it cannot have children`;
      const A = m.head.style || "merge";
      if (!["merge", "append", "morph", "none"].includes(A))
        throw `Do not understand how to morph head style ${A}`;
      const B = l.ownerDocument;
      return {
        target: l,
        newContent: n,
        doc: B,
        config: m,
        morphStyle: _,
        ignoreActive: m.ignoreActive,
        ignoreActiveValue: m.ignoreActiveValue,
        restoreFocus: m.restoreFocus,
        idMap: y,
        persistentIds: c,
        pantry: d(B),
        activeElementAndParents: v(l, B),
        callbacks: m.callbacks,
        head: m.head
      };
    }
    function w(l) {
      let n = Object.assign({}, e);
      return Object.assign(n, l), n.callbacks = Object.assign(
        {},
        e.callbacks,
        l.callbacks
      ), n.head = Object.assign({}, e.head, l.head), n;
    }
    function d(l) {
      const n = l.createElement("div");
      return n.hidden = !0, l.documentElement.append(n), n;
    }
    function v(l, n) {
      let h = [], c = n.activeElement;
      if (c?.tagName !== "BODY" && l.contains(c))
        for (; c && (h.push(c), c !== l); )
          c = c.parentElement;
      return h;
    }
    function g(l) {
      let n = [];
      const h = (
        /** @type {Partial<Element>} */
        l
      );
      for (const y of h.querySelectorAll?.("[id]") ?? []) {
        const m = y.getAttribute("id");
        m && n.push({ elt: y, id: m });
      }
      const c = h.getAttribute?.("id");
      return c && n.push({ elt: (
        /** @type {Element} */
        l
      ), id: c }), n;
    }
    function C(l, n, h, c) {
      for (const { elt: y, id: m } of c)
        if (n.has(m)) {
          let _ = y;
          for (; _; ) {
            let A = l.get(_);
            if (A == null && (A = /* @__PURE__ */ new Set(), l.set(_, A)), A.add(m), _ === h) break;
            _ = _.parentElement;
          }
        }
    }
    function u(l, n) {
      const h = g(l), c = g(n), y = p(h, c);
      let m = /* @__PURE__ */ new Map();
      C(m, y, l, h);
      const _ = n.__idiomorphRoot || n;
      return C(m, y, _, c), { persistentIds: y, idMap: m };
    }
    function p(l, n) {
      let h = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Map();
      for (const { elt: m, id: _ } of l)
        c.has(_) ? h.add(_) : c.set(_, m.tagName);
      let y = /* @__PURE__ */ new Set();
      for (const { elt: m, id: _ } of n)
        y.has(_) ? h.add(_) : c.get(_) === m.tagName && y.add(_);
      for (const m of h)
        y.delete(m);
      return h.size && console.warn(
        "[Warning] duplicate ids found during morph, state loss within these elements is possible:",
        Array.from(h)
      ), y;
    }
    return k;
  })(), { normalizeElement: S, normalizeParent: E } = /* @__PURE__ */ (function() {
    const k = /* @__PURE__ */ new WeakSet();
    function w(C) {
      return T.document(C) ? C.documentElement : (
        /** @type {Element} */
        C
      );
    }
    function d(C) {
      if (C == null)
        return document.createElement("div");
      if (typeof C == "string")
        return d(g(C));
      if (k.has(
        /** @type {Element} */
        C
      ))
        return (
          /** @type {Element} */
          C
        );
      if (T.node(C)) {
        if (C.parentNode)
          return (
            /** @type {any} */
            new v(C)
          );
        {
          const u = document.createElement("div");
          return u.append(C), u;
        }
      } else {
        const u = document.createElement("div");
        for (const p of [...C])
          u.append(p);
        return u;
      }
    }
    class v {
      /** @param {Node} node */
      constructor(u) {
        this.originalNode = u, this.realParentNode = /** @type {Element} */
        u.parentNode, this.previousSibling = u.previousSibling, this.nextSibling = u.nextSibling;
      }
      /** @returns {Node[]} */
      get childNodes() {
        const u = [];
        let p = this.previousSibling ? this.previousSibling.nextSibling : this.realParentNode.firstChild;
        for (; p && p != this.nextSibling; )
          u.push(p), p = p.nextSibling;
        return u;
      }
      /**
       * @param {string} selector
       * @returns {Element[]}
       */
      querySelectorAll(u) {
        return this.childNodes.reduce(
          (p, l) => {
            if (T.element(l)) {
              l.matches(u) && p.push(l);
              const n = l.querySelectorAll(u);
              for (let h = 0; h < n.length; h++)
                p.push(n[h]);
            }
            return p;
          },
          /** @type {Element[]} */
          []
        );
      }
      /**
       * @param {Node} node
       * @param {Node} referenceNode
       * @returns {Node}
       */
      insertBefore(u, p) {
        return this.realParentNode.insertBefore(u, p);
      }
      /**
       * @param {Node} node
       * @param {Node} referenceNode
       * @returns {Node}
       */
      moveBefore(u, p) {
        return this.realParentNode.moveBefore(u, p);
      }
      /**
       * for later use with populateIdMapWithTree to halt upwards iteration
       * @returns {Node}
       */
      get __idiomorphRoot() {
        return this.originalNode;
      }
    }
    function g(C) {
      let u = new DOMParser(), p = C.replace(
        /<svg(\s[^>]*>|>)([\s\S]*?)<\/svg>/gim,
        ""
      );
      if (p.match(/<\/html>/) || p.match(/<\/head>/) || p.match(/<\/body>/)) {
        let l = u.parseFromString(C, "text/html");
        if (l.doctype?.remove(), p.match(/<\/html>/))
          return k.add(l), l;
        {
          let n = l.firstChild;
          return n && k.add(n), n;
        }
      } else {
        let n = (
          /** @type {HTMLTemplateElement} */
          u.parseFromString(
            "<body><template>" + C + "</template></body>",
            "text/html"
          ).body.querySelector("template").content
        );
        return k.add(n), n;
      }
    }
    return { normalizeElement: w, normalizeParent: d };
  })(), T = /* @__PURE__ */ (function() {
    const k = (d) => d instanceof Element || d?.nodeType === Node.ELEMENT_NODE, w = (d, v) => k(d) && d.localName === v && d.namespaceURI === "http://www.w3.org/1999/xhtml";
    return {
      element: k,
      /** @param {unknown} value @returns {value is Node} */
      node: (d) => d instanceof Node || typeof /** @type {any} */
      d?.nodeType == "number",
      /** @param {Node | null | undefined} value @returns {value is Document} */
      document: (d) => d instanceof Document || d?.nodeType === Node.DOCUMENT_NODE,
      /** @param {Node | null | undefined} value @returns {value is HTMLTemplateElement} */
      templateElement: (d) => w(d, "template"),
      /** @param {Node | null | undefined} value @returns {value is HTMLHeadElement} */
      headElement: (d) => w(d, "head"),
      /** @param {Node | null | undefined} value @returns {value is HTMLInputElement} */
      inputElement: (d) => w(d, "input"),
      /** @param {Node | null | undefined} value @returns {value is HTMLOptionElement} */
      optionElement: (d) => w(d, "option"),
      /** @param {Node | null | undefined} value @returns {value is HTMLTextAreaElement} */
      textAreaElement: (d) => w(d, "textarea")
    };
  })();
  return {
    morph: s,
    defaults: e
  };
})();
function Ds(t, e) {
  const s = document.createElement("template");
  s.innerHTML = e;
  const i = s.content;
  if (st(t) !== st(i)) {
    t.replaceChildren(i);
    return;
  }
  Ns.morph(t, i, {
    morphStyle: "innerHTML",
    // ignoreActiveValue/restoreFocus are left off: Idiomorph checks
    // document.activeElement, which is never inside this shadow root, so they'd do
    // nothing here. Focus still survives because focused nodes are kept, not rebuilt.
    // Previews have no head of their own to merge.
    head: { style: "none" },
    callbacks: {
      beforeNodeMorphed: (r, a) => (r instanceof HTMLIFrameElement && a instanceof Element && Vs(r, a), !0),
      beforeAttributeUpdated: (r, a, o) => !Ms(r, a, o)
    }
  });
}
function Ms(t, e, s) {
  return e.localName === "umb-block-grid-entries" && (s === "remove" || t === "style");
}
function Vs(t, e) {
  if (["src", "sandbox"].every((r) => t.getAttribute(r) === e.getAttribute(r))) return;
  const { parentNode: s, nextSibling: i } = t;
  t.remove();
  for (const r of t.getAttributeNames()) t.removeAttribute(r);
  for (const r of e.attributes) t.setAttributeNode(r.cloneNode());
  s?.insertBefore(t, i);
}
function st(t) {
  return Array.from(t.querySelectorAll("[id]"), (e) => {
    const s = [];
    for (let i = e.parentElement; i && i !== t; i = i.parentElement)
      s.push(i.tagName);
    return `${s.reverse().join(">")}#${e.id}`;
  }).join(`
`);
}
const Rs = 300;
function qs(t, e, s) {
  const i = (e.areas?.length ?? 0) > 0, r = !t.layoutAreas && !!e.layoutAreas;
  return i && r && s.managerObserved ? { kind: "render", reason: "layout-areas-arrived" } : s.hasMarkup && !!e.layout && (e.layout.columnSpan !== t.layout?.columnSpan || e.layout.rowSpan !== t.layout?.rowSpan) ? { kind: "debounce", reason: "resized", delayMs: Rs } : { kind: "none" };
}
const Ls = 300;
class vt {
  #e;
  schedule(e, s) {
    clearTimeout(this.#e), this.#e = setTimeout(s, e);
  }
  cancel() {
    clearTimeout(this.#e);
  }
}
class Is extends vt {
}
var Ks = Object.defineProperty, R = (t, e, s, i) => {
  for (var r = void 0, a = t.length - 1, o; a >= 0; a--)
    (o = t[a]) && (r = o(e, s, r) || r);
  return r && Ks(e, s, r), r;
};
const $s = ["UUI-ACTION-BAR", "UMB-BLOCK-ACTION", "UMB-BLOCK-SCALE-HANDLER"], Ws = 'summary, label, input[type="checkbox"], input[type="radio"]';
function zs(t) {
  const e = t.find((s) => s.matches("a, button, input, select, textarea, summary, label"));
  return e?.matches(Ws) ? !(e instanceof HTMLLabelElement) || !!e.control : !1;
}
function it(t) {
  return t.some((i) => i instanceof Element && $s.includes(i.tagName)) ? !t.some(
    (i) => i instanceof Element && i.tagName === "UUI-BUTTON" && (i.getAttribute("href") ?? "").includes("block/edit")
  ) : !1;
}
class U extends Wt {
  constructor() {
    super(), this._workspaceContextResolved = !1, this._isNewDocument = !1, this._htmlMarkup = "", this._isLoading = !1, this._error = null, this._stylesheetsAdopted = !1, this._requestId = 0, this._isConnected = !1, this._exposes = [], this._pointerStartPos = null, this.#t = new vt(), this.#i = !1, this.#a = !1, this._handleAnchorNavGuard = (e) => {
      it(e.composedPath()) && e.preventDefault();
    }, this.consumeContext(mt, async (e) => {
      this._blockPreviewContext = e, this.observeOwnerContentType(), this.observeParentEntity(), await this.setupContextObservers();
    });
  }
  #e;
  #t;
  #i;
  /** Finds the block workspace the block editor sits in, starting from the editor's own element. */
  #r;
  /** The anchor and markup last morphed, so a new anchor (or new markup) is patched once. */
  #s;
  #o;
  #a;
  connectedCallback() {
    super.connectedCallback(), this._isConnected = !0, this.addEventListener("click", this._handleAnchorNavGuard, { capture: !0 }), this.#i && (this.#i = !1, this.#t.cancel(), this.renderBlockPreview()), this.#u();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._isConnected = !1, this.#t.cancel(), this.removeEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  willUpdate(e) {
    super.willUpdate(e), (this._error || !this._htmlMarkup) && this.#s?.isConnected && (ce(this, this.#n(this.#s)), this.#s = void 0, this.#o = void 0);
  }
  updated(e) {
    super.updated(e), this.#c(), (e.has("content") || e.has("settings")) && (this._htmlMarkup ? this.scheduleRefresh() : this.renderBlockPreview());
  }
  /** Renders again once the editor pauses, whether the block or the document around it changed. */
  scheduleRefresh() {
    this.#i = !0, this.#t.schedule(Ls, () => {
      this.#i = !1, this.renderBlockPreview();
    });
  }
  /**
   * Patches `_htmlMarkup` into the preview anchor instead of replacing it, so scroll,
   * focus, script state and nested area previews survive a refresh. Runs after each
   * Lit update; does nothing unless the anchor or the markup has changed.
   */
  #c() {
    const e = this._previewAnchor;
    if (!e) {
      this.#s = void 0, this.#o = void 0;
      return;
    }
    e === this.#s && this._htmlMarkup === this.#o || (e === this.#s && ce(this, this.#n(e)), Ds(e, this._htmlMarkup), this.#s = e, this.#o = this._htmlMarkup, Te(this, this.#n(e)));
  }
  /**
   * A move, such as a drag-sort, takes the preview off the page and puts it back, and
   * scripts may have stopped their components in between. Fire the usual pair, so one
   * that did stop starts again and one that didn't is torn down first, not doubled up.
   * Waits a microtask so that several moves in a row are announced once.
   */
  #u() {
    !this.#s || this.#a || (this.#a = !0, queueMicrotask(() => {
      this.#a = !1;
      const e = this.#s;
      e?.isConnected && (ce(this, this.#n(e)), Te(this, this.#n(e)));
    }));
  }
  #n(e) {
    return {
      root: e,
      contentKey: this.contentKey,
      contentElementTypeAlias: this._blockContext.contentElementTypeAlias,
      blockEditorAlias: this._blockContext.blockEditorAlias,
      documentKey: this._blockContext.unique
    };
  }
  // region Shared context observers
  observePropertyDataset() {
    this.consumeContext(zt, (e) => {
      e && (this._blockContext.culture = e.getVariantId().culture ?? "");
    });
  }
  // endregion
  // region Workspace helpers
  /**
   * Shared handler called once the workspace context provides a unique + documentTypeUnique.
   * Sets up block context, triggers block value observation, and loads stylesheets.
   */
  async handleWorkspaceData(e, s) {
    !this._isConnected || !s || (this._blockContext.unique = e?.toString() ?? "", this._blockPreviewContext?.setUnique(this._blockContext.unique), this._blockContext.documentTypeUnique = this._ownerContentTypeUnique ?? s, this._blockPreviewContext?.setDocumentTypeUnique(this._blockContext.documentTypeUnique), this._workspaceContextResolved = !0, this.observeBlockValue(), await this.fetchAndLoadStylesheets());
  }
  /**
   * Observe the block workspace the block editor sits in, to resolve the content type that owns
   * the block-editor property. The document/node key still comes from the content workspace
   * (see #297); only the owning content type differs when nested.
   *
   * The lookup starts from the editor's own element, not from this preview. A block with inline
   * editing on hosts a block workspace around its areas, so for a block in one of those areas the
   * workspace nearest the preview is that block's, which doesn't own the editor (#151).
   */
  observeOwnerContentType() {
    this.consumeContext(Kt, (e) => {
      this.#r?.destroy(), this.#r = void 0, e && (this.#r = new Rt(
        e.getHostElement(),
        Xe,
        (s) => this.#h(s)
      ), this.#r.hostConnected());
    });
  }
  #h(e) {
    this.observe(
      e?.content.structure.contentTypeUniques,
      (s) => {
        const i = s?.[0];
        !i || i === this._ownerContentTypeUnique || (this._ownerContentTypeUnique = i, this._blockContext.documentTypeUnique !== i && (this._blockContext.documentTypeUnique = i, this._blockPreviewContext?.setDocumentTypeUnique(i), this._workspaceContextResolved && this.renderBlockPreview()));
      },
      "_observeOwnerContentType"
    );
  }
  /**
   * Observe the parent of the document. A document that has not been saved yet cannot be
   * found on the server, which then renders the preview against this parent instead.
   */
  observeParentEntity() {
    this.consumeContext($t, (e) => {
      e && this.observe(e.parent, (s) => {
        const i = s?.unique ?? "";
        i !== this._blockContext.parentUnique && (this._blockContext.parentUnique = i, this._isNewDocument && this._workspaceContextResolved && this.renderBlockPreview());
      });
    });
  }
  /** Tracks whether the document workspace is creating a new document. */
  observeIsNewDocument(e) {
    this.observe(e, (s) => {
      this._isNewDocument = s === !0;
    });
  }
  /**
   * Observe the document's unsaved values and name. They are overlaid on the server, so a block view that reads
   * the page (for example `Umbraco.AssignedContentItem`) sees what the editor sees rather than the saved values.
   * A change re-renders the preview once the editor pauses, so typing does not send a request per keystroke.
   */
  observeDocumentValues(e) {
    !e?.values || !e.variants || !e.structure?.contentTypeUniques || this.observe(
      D([e.values, e.variants, e.structure.contentTypeUniques]),
      ([s, i, r]) => {
        this._documentValues = {
          documentTypeKey: r?.[0],
          values: s,
          variants: i
        };
        const a = JSON.stringify(tt(this._documentValues, this.previewCulture)), o = this.#e;
        this.#e = a, !(o === void 0 || o === a || !this._workspaceContextResolved) && this.scheduleRefresh();
      },
      "_observeDocumentValues"
    );
  }
  /**
   * Fallback workspace observation via UMB_BLOCK_WORKSPACE_CONTEXT.
   * Used when the primary workspace context is unavailable (e.g. nested block editing).
   */
  observeBlockWorkspaceFallback() {
    this._workspaceContextResolved || !this._blockPreviewContext || this._blockContext.unique !== "" || this.consumeContext(Xe, async (e) => {
      e && this.observe(e.content.structure.contentTypeUniques, async (s) => {
        const i = s[0];
        !this._isConnected || !i || (this._blockContext.unique = this._blockPreviewContext?.getUnique() ?? "", !this._blockContext.unique && this._blockContext.workspaceEditContentPath && (this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath)), this._blockContext.documentTypeUnique = this._ownerContentTypeUnique ?? i, this.observeBlockValue(), await this.fetchAndLoadStylesheets());
      });
    });
  }
  async fetchAndLoadStylesheets() {
    if (this._stylesheetsAdopted || !this._blockPreviewContext) return;
    const e = await this.fetchStylesheets();
    if (e && e.length > 0) {
      const s = await Promise.all(
        e.map((o) => this._blockPreviewContext.getOrCreateStylesheet(o))
      );
      if (this._stylesheetsAdopted) return;
      const i = this.renderRoot, r = this.#s, a = !!r?.isConnected;
      a && ce(this, this.#n(r)), i.adoptedStyleSheets = [...i.adoptedStyleSheets, ...s], this._stylesheetsAdopted = !0, a && Te(this, this.#n(r));
    }
  }
  // endregion
  // region Preview rendering
  resolveUniqueFromContext() {
    this._blockPreviewContext != null && this._blockContext.unique === "" && (this._blockContext.unique = this._blockPreviewContext.getUnique(), !this._blockContext.unique && this._blockContext.workspaceEditContentPath && (this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath))), this._blockPreviewContext != null && this._blockContext.documentTypeUnique === "" && (this._blockContext.documentTypeUnique = this._blockPreviewContext.getDocumentTypeUnique());
  }
  /**
   * The culture to render the preview in: the culture being edited, or the culture the
   * block was first created in when it hasn't been created in this one yet (#340).
   */
  get previewCulture() {
    return xs(this._blockContext.culture, this._blockContext.contentUdi, this._exposes);
  }
  /**
   * Stores the block value's exposes and re-renders an existing preview when they change
   * the preview culture, e.g. once the block is created in the culture being edited.
   */
  setExposes(e) {
    const s = this.previewCulture;
    this._exposes = e ?? [], this._htmlMarkup && this.previewCulture !== s && this.renderBlockPreview();
  }
  async renderBlockPreview() {
    if (!this._isConnected || (this.resolveUniqueFromContext(), !this.validatePreviewData()))
      return;
    this._isLoading = !0, this._error = null;
    const e = ++this._requestId, s = this._blockPreviewContext;
    try {
      if (!await this.#l(e, s)) return;
      let i = await s.requestQueue.enqueue(
        () => this.callPreviewApi()
      );
      if (this._requestId !== e) return;
      const r = i.documentValuesMissing ? this._blockContext.documentValuesKey : void 0;
      if (r && (s.forgetDocumentValuesKey(r), !await this.#l(e, s) || this._blockContext.documentValuesKey && (i = await s.requestQueue.enqueue(
        () => this.callPreviewApi()
      ), this._requestId !== e)))
        return;
      const { data: a, error: o } = i;
      a != null ? (this._htmlMarkup = Ss(a), this._isLoading = !1) : o ? (this._error = Gt.isUmbApiError(o) ? o.message : this.localize.term("blockPreview_renderError"), this._isLoading = !1) : this._isLoading = !1;
    } catch (i) {
      if (this._requestId !== e) return;
      this._error = this.localize.term("blockPreview_renderFailed"), this._isLoading = !1, console.error("Block preview error:", i);
    }
  }
  /**
   * Stores the document's unsaved values and puts their key on the block context.
   * @returns {Promise<boolean>} False when a newer render started meanwhile. The key is left alone then,
   * because that render may be queued and still has to send its own.
   */
  async #l(e, s) {
    const i = this._documentValues ? await s.getDocumentValuesKey(
      tt(this._documentValues, this.previewCulture)
    ) : void 0;
    return this._requestId !== e ? !1 : (this._blockContext.documentValuesKey = i, !0);
  }
  /**
   * Validates that sufficient data is available for a preview request.
   * Subclasses may override to add additional checks (e.g. contentUdi).
   */
  validatePreviewData() {
    const e = this._blockContext;
    return e.unique !== "" && e.blockEditorAlias !== "" && e.contentElementTypeAlias !== "";
  }
  // endregion
  // region Utilities
  extractUniqueFromWorkspacePath(e) {
    const s = e.match(/\/workspace\/document\/edit\/([a-f0-9-]{36})/i);
    return s ? s[1] : "";
  }
  _handlePointerDown(e) {
    this._pointerStartPos = { x: e.clientX, y: e.clientY };
  }
  _handleClick(e) {
    const s = e.composedPath(), i = e.currentTarget ? s.indexOf(e.currentTarget) : -1, r = (i >= 0 ? s.slice(0, i) : s).filter((b) => b instanceof Element), a = r.some((b) => b.hasAttribute("data-block-preview-interactive"));
    if (("pointerType" in e ? e.pointerType : "") !== "") {
      if (!this._pointerStartPos && !a) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
      const b = Math.abs(e.clientX - (this._pointerStartPos?.x ?? e.clientX)), x = Math.abs(e.clientY - (this._pointerStartPos?.y ?? e.clientY));
      if (this._pointerStartPos = null, b > 5 || x > 5) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
    }
    if (this._pointerStartPos = null, it(s)) {
      e.preventDefault(), e.stopPropagation();
      return;
    }
    if (s.filter((b) => b instanceof Element && b.tagName === "A" && b.hasAttribute("data-block-preview-link")).length > 0) {
      e.preventDefault(), e.stopPropagation();
      const b = s.find((x) => x instanceof Element && x.tagName === "A" && x.classList.contains("block-preview-edit"));
      b instanceof Element ? window.history.pushState({}, "", b.getAttribute("href")) : window.history.pushState({}, "", this._blockContext.workspaceEditContentPath);
      return;
    }
    if (!r.some((b) => b.matches("a.block-preview-edit, umb-block-grid-entries")) && a) {
      e.stopPropagation(), zs(r) || e.preventDefault();
      return;
    }
  }
  /** A form in a preview must never submit: that would navigate the back office away. */
  _handleSubmit(e) {
    e.preventDefault();
  }
  // endregion
  // region Rendering
  render() {
    return le`
            ${this._isLoading && !this._htmlMarkup ? le`<div class="preview-alert preview-alert-info"><uui-loader></uui-loader> <umb-localize key="blockPreview_loading">Loading preview...</umb-localize></div>` : this._error ? le`<div class="preview-alert preview-alert-error" role="alert">${this._error}</div>` : this._htmlMarkup ? le`<a
                            href=${Fe(this._blockContext.workspaceEditContentPath)}
                            @pointerdown=${this._handlePointerDown}
                            @click=${this._handleClick}
                            @submit=${this._handleSubmit}
                            aria-label=${this.localize.term("blockPreview_editBlock")}
                            class="block-preview-edit"
							title=${Fe(this._blockContext.contentElementTypeAlias)}
                            aria-busy=${this._isLoading ? "true" : "false"}
                        ></a>` : Lt}
        `;
  }
  static {
    this.styles = [
      ge`
            a.block-preview-edit {
                display: block;
                color: inherit;
                text-decoration: inherit;
                border: 1px solid transparent;
                border-radius: 2px;
            }

            a.block-preview-edit:hover {
                border-color: var(--uui-color-interactive-emphasis, #3544b1);
            }

            /* The rich text editor sets "user-select: all" on its blocks, so pressing a control selects the whole
               block and focus jumps to the editor, where the next key would replace the block.
               ":where" lets any rule of the view's own win. */
            :where([data-block-preview-interactive]) {
                -webkit-user-select: text;
                user-select: text;
            }

            .preview-alert {
                background-color: var(--uui-color-danger, #f0ac00);
                border: 1px solid transparent;
                border-radius: 0;
                margin-bottom: 20px;
                padding: 8px 35px 8px 14px;
                position: relative;

                &, a, h4 {
                    color: #fff;
                }

                pre {
                    white-space: normal;
                }

                uui-loader {
                    color: #fff;
                    margin-right: 16px;
                }
            }

            .preview-alert-warning {
                background-color: var(--uui-color-warning, #f0ac00);
                border-color: transparent;
                color: #000;
            }

            .preview-alert-info {
                background-color: var(--uui-color-default, #3544b1);
                border-color: transparent;
                color: #fff;
            }

            .preview-alert-danger, .preview-alert-error {
                background-color: var(--uui-color-danger, #f0ac00);
                border-color: transparent;
                color: #fff;
            }
        `
    ];
  }
}
R([
  V({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "content");
R([
  V({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "settings");
R([
  V({ attribute: !1 })
], U.prototype, "contentKey");
R([
  V({ attribute: !1 })
], U.prototype, "config");
R([
  V({ attribute: !1 })
], U.prototype, "unpublished");
R([
  V({ attribute: !1 })
], U.prototype, "icon");
R([
  V({ attribute: !1 })
], U.prototype, "label");
R([
  X()
], U.prototype, "_htmlMarkup");
R([
  X()
], U.prototype, "_isLoading");
R([
  X()
], U.prototype, "_error");
R([
  It("a.block-preview-edit")
], U.prototype, "_previewAnchor");
const Gs = "Block-Preview-Document-Values-Missing";
class oe {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async #t(e) {
    const s = await $(this.#e, e), i = s.response;
    return { ...s, documentValuesMissing: i?.headers.get(Gs) === "true" };
  }
  async previewGridBlock(e, s) {
    return await this.#t(q.previewGridBlock({ body: e, query: s }));
  }
  async previewListBlock(e, s) {
    return await this.#t(q.previewListBlock({ body: e, query: s }));
  }
  async previewSingleBlock(e, s) {
    return await this.#t(q.previewSingleBlock({ body: e, query: s }));
  }
  async previewRichTextMarkup(e, s) {
    return await this.#t(q.previewRichTextMarkup({ body: e, query: s }));
  }
  async getGridStylesheets(e) {
    return await $(this.#e, q.getGridStylesheets({ query: e }));
  }
  async getListStylesheets(e) {
    return await $(this.#e, q.getListStylesheets({ query: e }));
  }
  async getSingleBlockStylesheets(e) {
    return await $(this.#e, q.getSingleBlockStylesheets({ query: e }));
  }
  async getRteStylesheets(e) {
    return await $(this.#e, q.getRteStylesheets({ query: e }));
  }
  async storeDocumentValues(e) {
    return await $(this.#e, q.storeDocumentValues({ body: e }), { disableNotifications: !0 });
  }
}
class js {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async getSettings() {
    return await $(this.#e, q.getSettings());
  }
}
class Hs extends ht {
  #e;
  constructor(e) {
    super(e), this.#e = new js(e);
  }
  async getSettings() {
    const e = await this.#e.getSettings();
    if (e && e?.data)
      return e.data;
  }
}
function wt(t, e) {
  for (const s of t ?? [])
    for (const i of s.areas ?? []) {
      if (i.items?.some((a) => a.contentKey === e)) return { parent: s, areaKey: i.key };
      const r = wt(i.items, e);
      if (r) return r;
    }
}
function Fs(t, e) {
  return e ? { ...e.parent, areas: [{ key: e.areaKey, items: [t] }] } : t;
}
function Xs(t, e, s) {
  if (!t) return "";
  const { contentKey: i, settingsKey: r } = t.parent;
  return JSON.stringify([
    t.areaKey,
    i,
    e?.find(({ key: a }) => a === i),
    s?.find(({ key: a }) => a === r)
  ]);
}
const _t = "UMB-BLOCK-GRID-ENTRY", De = "#actions, uui-action-bar", ve = "--block-preview-parent-actions-offset", Js = 8;
let xe;
const rt = /* @__PURE__ */ new WeakSet();
function Ys(t, e, s, i = Js) {
  const r = t.left + s, a = t.right + s;
  return r < e.right && a > e.left && t.top < e.bottom && t.bottom > e.top ? Math.ceil(a - e.left + i) : 0;
}
function Qs(t, e, s, i) {
  return s >= t.left && s <= t.right + e && i >= t.top && i <= t.bottom;
}
function Zs(t, e) {
  const s = t.indexOf(e);
  for (let i = s - 1; i >= 0; i--) {
    const r = t[i];
    if (r instanceof Element && r.tagName === _t)
      return r;
  }
}
function ei(t) {
  let e = t.getRootNode();
  for (; e instanceof ShadowRoot; ) {
    if (e.host.tagName === _t)
      return e.host;
    e = e.host.getRootNode();
  }
}
function ti(t) {
  rt.has(t) || (xe ??= new CSSStyleSheet(), xe.replaceSync(`
        :host { ${ve}: 0px; }
        ${De} { translate: calc(-1 * var(${ve})) 0; }
    `), t.adoptedStyleSheets = [...t.adoptedStyleSheets, xe], rt.add(t));
}
class si {
  #e;
  #t = 0;
  /** Starts watching the block grid entry that renders `host`. */
  attach(e) {
    this.detach();
    const s = ei(e);
    s?.shadowRoot && (ti(s.shadowRoot), s.addEventListener("pointermove", this.#i), s.addEventListener("pointerleave", this.#r), this.#e = s);
  }
  detach() {
    this.#e && (this.#e.removeEventListener("pointermove", this.#i), this.#e.removeEventListener("pointerleave", this.#r), this.#s(0), this.#e = void 0);
  }
  #i = (e) => {
    const s = this.#e, i = s?.shadowRoot?.querySelector(De)?.getBoundingClientRect();
    if (!s || !i || this.#t && Qs(i, this.#t, e.clientX, e.clientY)) return;
    const r = Zs(e.composedPath(), s)?.shadowRoot?.querySelector(De);
    this.#s(r ? Ys(i, r.getBoundingClientRect(), this.#t) : 0);
  };
  #r = () => this.#s(0);
  #s(e) {
    !this.#e || e === this.#t || (this.#t = e, e ? this.#e.style.setProperty(ve, `${e}px`) : this.#e.style.removeProperty(ve));
  }
}
var ii = Object.defineProperty, ri = Object.getOwnPropertyDescriptor, gt = (t) => {
  throw TypeError(t);
}, Ct = (t, e, s, i) => {
  for (var r = i > 1 ? void 0 : i ? ri(e, s) : e, a = t.length - 1, o; a >= 0; a--)
    (o = t[a]) && (r = (i ? o(e, s, r) : o(r)) || r);
  return i && r && ii(e, s, r), r;
}, qe = (t, e, s) => e.has(t) || gt("Cannot " + s), N = (t, e, s) => (qe(t, e, "read from private field"), s ? s.call(t) : e.get(t)), I = (t, e, s) => e.has(t) ? gt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), z = (t, e, s, i) => (qe(t, e, "write to private field"), e.set(t, s), s), W = (t, e, s) => (qe(t, e, "access private method"), s), Q, ue, L, Me, Et, Z, he, ie, we, G, St, _e;
const ni = "block-grid-preview";
let re = class extends U {
  constructor() {
    super(), I(this, L), I(this, Q), I(this, ue, new si()), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      settingsUdi: "",
      blockEditorAlias: "",
      culture: "",
      workspaceEditContentPath: "",
      contentElementTypeAlias: "",
      contentElementTypeKey: "",
      areas: [],
      layout: void 0,
      layoutAreas: void 0,
      blockIndex: 0
    }, this._blockGridValue = {
      layout: {},
      expose: [],
      contentData: [],
      settingsData: []
    }, I(this, Z, !1), I(this, he, new Is()), I(this, ie), I(this, we, ""), I(this, G), z(this, Q, new oe(this));
  }
  set blockGridValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockGridValue = e;
  }
  get blockGridValue() {
    return this._blockGridValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await W(this, L, Et).call(this);
  }
  connectedCallback() {
    super.connectedCallback(), N(this, ue).attach(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), N(this, he).cancel(), z(this, G, void 0), N(this, ue).detach();
  }
  updated(t) {
    super.updated(t), W(this, L, Me).call(this);
  }
  observeBlockValue() {
    this.consumeContext(jt, async (t) => {
      t && this.observe(
        D([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey,
          t.areas,
          t.layout,
          t.layoutAreas
        ]),
        async ([
          e,
          s,
          i,
          r,
          a,
          o,
          f,
          b
        ]) => {
          const x = this._blockContext.layout?.columnSpan, S = this._blockContext.layout?.rowSpan, E = this._blockContext.layoutAreas;
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = a ?? "", this._blockContext.areas = o, this._blockContext.layout = f, this._blockContext.layoutAreas = b, W(this, L, Me).call(this), !N(this, Z) && this._blockContext.contentUdi && (z(this, Z, !0), await W(this, L, St).call(this));
          const T = qs(
            { layoutAreas: E, layout: { columnSpan: x, rowSpan: S } },
            { areas: o, layoutAreas: b, layout: f },
            { hasMarkup: !!this._htmlMarkup, managerObserved: N(this, Z) }
          );
          T.kind === "render" ? (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": W(this, L, _e).call(this) }
          }, this.renderBlockPreview()) : T.kind === "debounce" && (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": W(this, L, _e).call(this) }
          }, N(this, he).schedule(T.delayMs, () => this.renderBlockPreview()));
        }
      );
    });
  }
  async callPreviewApi() {
    return await N(this, Q).previewGridBlock(
      JSON.stringify(this.blockGridValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
        parentKey: this._blockContext.parentUnique || void 0,
        documentValuesKey: this._blockContext.documentValuesKey,
        contentElementAlias: this._blockContext.contentElementTypeAlias,
        documentTypeUnique: this._blockContext.documentTypeUnique,
        contentUdi: this._blockContext.contentUdi,
        settingsUdi: this._blockContext.settingsUdi,
        culture: this.previewCulture,
        blockIndex: this._blockContext.blockIndex
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await N(this, Q).getGridStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
Q = /* @__PURE__ */ new WeakMap();
ue = /* @__PURE__ */ new WeakMap();
L = /* @__PURE__ */ new WeakSet();
Me = function() {
  const t = this.renderRoot.querySelectorAll("umb-block-grid-entries[area-key]");
  for (const e of t) {
    const s = this._blockContext.areas.find(({ key: i }) => i === e.getAttribute("area-key"));
    s && (e.layoutColumns = s.columnSpan);
  }
};
Et = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
Z = /* @__PURE__ */ new WeakMap();
he = /* @__PURE__ */ new WeakMap();
ie = /* @__PURE__ */ new WeakMap();
we = /* @__PURE__ */ new WeakMap();
G = /* @__PURE__ */ new WeakMap();
St = async function() {
  this.consumeContext(Ht, (t) => {
    t && this.observe(
      D([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([e, s, i, r, a]) => {
        this._blockContext.blockEditorAlias = a ?? "", z(this, ie, wt(i, this._blockContext.contentUdi));
        const o = Xs(N(this, ie), e, s), f = o !== N(this, we);
        z(this, we, o);
        const b = [e, s, r, a], x = !N(this, G) || b.some((S, E) => S !== N(this, G)[E]);
        z(this, G, b), this.blockGridValue = {
          contentData: e ?? [],
          settingsData: s ?? [],
          expose: r ?? [],
          layout: { "Umbraco.BlockGrid": W(this, L, _e).call(this) }
        }, this.setExposes(r), this._blockContext.blockIndex = (e ?? []).findIndex((S) => S.key === this._blockContext.contentUdi), !(!x && !f) && (!this._htmlMarkup && !this._isLoading && this._isConnected ? this.renderBlockPreview() : f && this.scheduleRefresh());
      }
    );
  });
};
_e = function() {
  const e = {
    areas: this._blockContext.areas.map((s) => ({
      key: s.key,
      items: this._blockContext.layoutAreas?.find((r) => r.key === s.key)?.items ?? []
    })),
    columnSpan: this._blockContext.layout?.columnSpan ?? 0,
    rowSpan: this._blockContext.layout?.rowSpan ?? 0,
    // A new block renders before its layout entry arrives (#322), so fall back to the
    // entry's own keys: an empty contentKey can't be read as a Guid on the server.
    contentKey: this._blockContext.layout?.contentKey || this._blockContext.contentUdi,
    settingsKey: this._blockContext.layout?.settingsKey || this._blockContext.settingsUdi || void 0
  };
  return [Fs(e, N(this, ie))];
};
re.styles = [
  ...U.styles,
  ge`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
Ct([
  V({ attribute: !1 })
], re.prototype, "blockGridValue", 1);
re = Ct([
  Ce(ni)
], re);
var oi = Object.defineProperty, ai = Object.getOwnPropertyDescriptor, At = (t) => {
  throw TypeError(t);
}, Le = (t, e, s, i) => {
  for (var r = i > 1 ? void 0 : i ? ai(e, s) : e, a = t.length - 1, o; a >= 0; a--)
    (o = t[a]) && (r = (i ? o(e, s, r) : o(r)) || r);
  return i && r && oi(e, s, r), r;
}, Ie = (t, e, s) => e.has(t) || At("Cannot " + s), Ue = (t, e, s) => (Ie(t, e, "read from private field"), e.get(t)), Pe = (t, e, s) => e.has(t) ? At("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), nt = (t, e, s, i) => (Ie(t, e, "write to private field"), e.set(t, s), s), ot = (t, e, s) => (Ie(t, e, "access private method"), s), ee, de, Tt, pe, xt;
const li = "block-list-preview";
let H = class extends U {
  constructor() {
    super(), Pe(this, de), Pe(this, ee), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      settingsUdi: "",
      blockEditorAlias: "",
      culture: "",
      workspaceEditContentPath: "",
      contentElementTypeAlias: "",
      contentElementTypeKey: "",
      blockIndex: 0
    }, this._blockListValue = {
      layout: {},
      expose: [],
      contentData: [],
      settingsData: []
    }, Pe(this, pe, !1), nt(this, ee, new oe(this));
  }
  set blockListValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockListValue = e;
  }
  get blockListValue() {
    return this._blockListValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await ot(this, de, Tt).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Ft, (t) => {
      t && this.observe(
        D([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey
        ]),
        async ([
          e,
          s,
          i,
          r,
          a
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = a ?? "", !Ue(this, pe) && this._blockContext.contentUdi && (nt(this, pe, !0), await ot(this, de, xt).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await Ue(this, ee).previewListBlock(
      JSON.stringify(this.blockListValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
        parentKey: this._blockContext.parentUnique || void 0,
        documentValuesKey: this._blockContext.documentValuesKey,
        contentElementAlias: this._blockContext.contentElementTypeAlias,
        documentTypeUnique: this._blockContext.documentTypeUnique,
        contentUdi: this._blockContext.contentUdi,
        settingsUdi: this._blockContext.settingsUdi,
        culture: this.previewCulture,
        blockIndex: this._blockContext.blockIndex
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await Ue(this, ee).getListStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
ee = /* @__PURE__ */ new WeakMap();
de = /* @__PURE__ */ new WeakSet();
Tt = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
pe = /* @__PURE__ */ new WeakMap();
xt = function() {
  this.consumeContext(Xt, (t) => {
    t && this.observe(
      D([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([
        e,
        s,
        i,
        r,
        a
      ]) => {
        this._blockContext.blockEditorAlias = a ?? "", this.blockListValue = {
          contentData: e?.filter((o) => o.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((o) => o.key === this._blockContext.settingsUdi) ?? [],
          expose: r?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.BlockList": i?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this.setExposes(r), this._blockContext.blockIndex = e?.indexOf(this.blockListValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
H.styles = [
  ...U.styles,
  ge`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
Le([
  X()
], H.prototype, "_blockListValue", 2);
Le([
  V({ attribute: !1 })
], H.prototype, "blockListValue", 1);
H = Le([
  Ce(li)
], H);
var ci = Object.defineProperty, ui = Object.getOwnPropertyDescriptor, Ut = (t) => {
  throw TypeError(t);
}, Ke = (t, e, s, i) => {
  for (var r = i > 1 ? void 0 : i ? ui(e, s) : e, a = t.length - 1, o; a >= 0; a--)
    (o = t[a]) && (r = (i ? o(e, s, r) : o(r)) || r);
  return i && r && ci(e, s, r), r;
}, $e = (t, e, s) => e.has(t) || Ut("Cannot " + s), Be = (t, e, s) => ($e(t, e, "read from private field"), e.get(t)), Oe = (t, e, s) => e.has(t) ? Ut("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), at = (t, e, s, i) => ($e(t, e, "write to private field"), e.set(t, s), s), lt = (t, e, s) => ($e(t, e, "access private method"), s), te, fe, Pt, be, Bt;
const hi = "block-single-preview";
let F = class extends U {
  constructor() {
    super(), Oe(this, fe), Oe(this, te), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      settingsUdi: "",
      blockEditorAlias: "",
      culture: "",
      workspaceEditContentPath: "",
      contentElementTypeAlias: "",
      contentElementTypeKey: "",
      blockIndex: 0
    }, this._blockSingleValue = {
      layout: {},
      expose: [],
      contentData: [],
      settingsData: []
    }, Oe(this, be, !1), at(this, te, new oe(this));
  }
  set blockSingleValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockSingleValue = e;
  }
  get blockSingleValue() {
    return this._blockSingleValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await lt(this, fe, Pt).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Jt, (t) => {
      t && this.observe(
        D([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey
        ]),
        async ([
          e,
          s,
          i,
          r,
          a
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = a ?? "", Be(this, be) || (at(this, be, !0), await lt(this, fe, Bt).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await Be(this, te).previewSingleBlock(
      JSON.stringify(this.blockSingleValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
        parentKey: this._blockContext.parentUnique || void 0,
        documentValuesKey: this._blockContext.documentValuesKey,
        contentElementAlias: this._blockContext.contentElementTypeAlias,
        documentTypeUnique: this._blockContext.documentTypeUnique,
        contentUdi: this._blockContext.contentUdi,
        settingsUdi: this._blockContext.settingsUdi,
        culture: this.previewCulture,
        blockIndex: this._blockContext.blockIndex
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await Be(this, te).getSingleBlockStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
te = /* @__PURE__ */ new WeakMap();
fe = /* @__PURE__ */ new WeakSet();
Pt = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
be = /* @__PURE__ */ new WeakMap();
Bt = function() {
  this.consumeContext(Yt, (t) => {
    t && this.observe(
      D([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([
        e,
        s,
        i,
        r,
        a
      ]) => {
        this._blockContext.blockEditorAlias = a ?? "", this.blockSingleValue = {
          contentData: e?.filter((o) => o.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((o) => o.key === this._blockContext.settingsUdi) ?? [],
          expose: r?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.SingleBlock": i?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this.setExposes(r), this._blockContext.blockIndex = e?.indexOf(this.blockSingleValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
F.styles = [
  ...U.styles,
  ge`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
Ke([
  X()
], F.prototype, "_blockSingleValue", 2);
Ke([
  V({ attribute: !1 })
], F.prototype, "blockSingleValue", 1);
F = Ke([
  Ce(hi)
], F);
const di = [
  "mousedown",
  "keydown",
  "keypress",
  "keyup",
  "beforeinput",
  "input",
  "cut",
  "copy",
  "paste",
  "compositionstart",
  "compositionupdate",
  "compositionend"
], ct = ["dragstart", "dragenter", "dragover", "drop"];
var pi = Object.defineProperty, fi = Object.getOwnPropertyDescriptor, Ot = (t) => {
  throw TypeError(t);
}, We = (t, e, s, i) => {
  for (var r = i > 1 ? void 0 : i ? fi(e, s) : e, a = t.length - 1, o; a >= 0; a--)
    (o = t[a]) && (r = (i ? o(e, s, r) : o(r)) || r);
  return i && r && pi(e, s, r), r;
}, ze = (t, e, s) => e.has(t) || Ot("Cannot " + s), J = (t, e, s) => (ze(t, e, "read from private field"), s ? s.call(t) : e.get(t)), Y = (t, e, s) => e.has(t) ? Ot("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), Ne = (t, e, s, i) => (ze(t, e, "write to private field"), e.set(t, s), s), ut = (t, e, s) => (ze(t, e, "access private method"), s), se, Ve, ye, Nt, me, ke, Dt;
const bi = "rich-text-preview";
let ne = class extends U {
  constructor() {
    super(), Y(this, ye), Y(this, se), Y(this, Ve, (t) => {
      const e = t.composedPath(), s = e.slice(0, e.indexOf(this)).filter((i) => i instanceof Element);
      s.some((i) => i.hasAttribute("data-block-preview-interactive")) && (ct.includes(t.type) && !s[0].matches("input, textarea") || t instanceof DragEvent && t.dataTransfer?.types.includes("Files") || (t.stopPropagation(), t instanceof KeyboardEvent && t.type === "keydown" && (t.ctrlKey || t.metaKey || t.altKey) && (window.dispatchEvent(new KeyboardEvent("keydown", t)) || t.preventDefault())));
    }), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      settingsUdi: "",
      blockEditorAlias: "",
      culture: "",
      workspaceEditContentPath: "",
      contentElementTypeAlias: "",
      contentElementTypeKey: "",
      blockIndex: 0
    }, this._blockRteValue = {
      layout: {},
      expose: [],
      contentData: [],
      settingsData: []
    }, Y(this, me, !1), Y(this, ke, !1), Ne(this, se, new oe(this)), [...di, ...ct].forEach((t) => this.addEventListener(t, J(this, Ve)));
  }
  set blockRteValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockRteValue = e;
  }
  get blockRteValue() {
    return this._blockRteValue;
  }
  setupContextObservers() {
    this.observePropertyDataset(), this.observeBlockValue(), ut(this, ye, Nt).call(this);
  }
  observeBlockValue() {
    J(this, me) || (Ne(this, me, !0), this.consumeContext(Qt, (t) => {
      t != null && this.observe(
        D([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey
        ]),
        async ([
          e,
          s,
          i,
          r,
          a
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = a ?? "", !J(this, ke) && this._blockContext.contentUdi && (Ne(this, ke, !0), await ut(this, ye, Dt).call(this));
        }
      );
    }));
  }
  async callPreviewApi() {
    return await J(this, se).previewRichTextMarkup(
      JSON.stringify(this.blockRteValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
        parentKey: this._blockContext.parentUnique || void 0,
        documentValuesKey: this._blockContext.documentValuesKey,
        contentElementAlias: this._blockContext.contentElementTypeAlias,
        documentTypeUnique: this._blockContext.documentTypeUnique,
        culture: this.previewCulture
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await J(this, se).getRteStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
};
se = /* @__PURE__ */ new WeakMap();
Ve = /* @__PURE__ */ new WeakMap();
ye = /* @__PURE__ */ new WeakSet();
Nt = function() {
  try {
    this.consumeContext(es, (t) => {
      t && (this._workspaceContextResolved = !0, this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.contentTypeUnique]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
me = /* @__PURE__ */ new WeakMap();
ke = /* @__PURE__ */ new WeakMap();
Dt = function() {
  this.consumeContext(Zt, (t) => {
    t != null && this.observe(
      D([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([
        e,
        s,
        i,
        r,
        a
      ]) => {
        this._blockContext.blockEditorAlias = a ?? "", this.blockRteValue = {
          contentData: e?.filter((o) => o.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((o) => o.key === this._blockContext.settingsUdi) ?? [],
          expose: r?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.RichText": i?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this.setExposes(r), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
We([
  X()
], ne.prototype, "_blockRteValue", 2);
We([
  V({ attribute: !1 })
], ne.prototype, "blockRteValue", 1);
ne = We([
  Ce(bi)
], ne);
class yi {
  #e;
  #t = 0;
  #i = [];
  constructor(e = 3) {
    this.#e = e;
  }
  /**
   * Enqueue a task to run with concurrency limiting.
   * If fewer than `maxConcurrent` tasks are active, the task runs immediately.
   * Otherwise it waits until a slot is available.
   */
  async enqueue(e) {
    this.#t >= this.#e && await new Promise((s) => {
      this.#i.push(s);
    }), this.#t++;
    try {
      return await e();
    } finally {
      this.#t--, this.#i.length > 0 && this.#i.shift()();
    }
  }
}
const mi = /\\[\s\S]|"[^"\\]*(?:\\[\s\S][^"\\]*)*"|'[^'\\]*(?:\\[\s\S][^'\\]*)*'|\/\*[\s\S]*?\*\/|url\(\s*(?:"([^"\\]*(?:\\[\s\S][^"\\]*)*)"|'([^'\\]*(?:\\[\s\S][^'\\]*)*)'|([^'"()\s\\]+))\s*\)/gi, ki = /^(?:#|[a-z][a-z\d+.-]*:)/i;
function vi(t, e) {
  return t.replace(mi, (s, i, r, a) => {
    const o = i ?? r ?? a;
    if (!o || o.includes("\\") || ki.test(o))
      return s;
    try {
      return `url("${new URL(o, e).href}")`;
    } catch {
      return s;
    }
  });
}
class Re extends ht {
  #e = new yi(3);
  #t = /* @__PURE__ */ new Map();
  /** Shared concurrency-limited queue for preview API requests. */
  get requestQueue() {
    return this.#e;
  }
  // Node key cache used as a fallback when a preview cannot reach its content
  // workspace directly (e.g. when nested inside another block, whose workspace
  // context shadows the document workspace under the shared 'UmbWorkspaceContext'
  // alias).
  #i = new Je("");
  #r = new Je("");
  #s;
  constructor(e) {
    super(e);
    const s = new oe(this);
    this.#s = new Os(async (i) => (await s.storeDocumentValues(i)).data ?? void 0);
  }
  /**
   * Stores the editor's unsaved document values on the server and returns the key the preview endpoints take.
   * Previews that ask with the same values share one request. Resolves to undefined when nothing was stored,
   * in which case the preview renders the saved values.
   */
  getDocumentValuesKey(e) {
    return this.#s.getKey(e);
  }
  /** Forgets a key the server no longer has. The next `getDocumentValuesKey` stores the values again. */
  forgetDocumentValuesKey(e) {
    this.#s.forget(e);
  }
  getUnique() {
    return this.#i.getValue();
  }
  async setUnique(e) {
    e !== "" && this.#i.setValue(e);
  }
  getDocumentTypeUnique() {
    return this.#r.getValue();
  }
  async setDocumentTypeUnique(e) {
    e !== "" && this.#r.setValue(e);
  }
  getOrCreateStylesheet(e) {
    const s = this.#t.get(e);
    if (s) return s;
    const i = fetch(e).then(async (r) => {
      const a = await r.text(), o = new CSSStyleSheet();
      return o.replaceSync(vi(a, r.url || new URL(e, document.baseURI).href)), o;
    });
    return this.#t.set(e, i), i;
  }
}
const wi = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BlockPreviewContext: Re,
  default: Re
}, Symbol.toStringTag, { value: "Module" })), _i = [
  {
    type: "globalContext",
    alias: "BlockPreview.Context",
    name: "BlockPreview Context",
    js: () => Promise.resolve().then(() => wi)
  }
], gi = _i, Ci = [
  {
    type: "localization",
    alias: "BlockPreview.Localization.En",
    name: "BlockPreview English Localization",
    meta: {
      culture: "en"
    },
    js: () => import("./en-BNTuLdKT.js")
  }
], Ei = Ci, $i = async (t, e) => {
  t.consumeContext(Mt, async (s) => {
    if (!s) return;
    const i = s.getOpenApiConfiguration();
    O.setConfig({
      baseUrl: i?.base ?? "",
      auth: i?.token ?? void 0,
      credentials: i?.credentials ?? "same-origin"
    }), O.interceptors.request.use(async (f, b) => {
      const x = await i.token();
      return f.headers.set("Authorization", `Bearer ${x}`), f;
    });
    const a = await new Hs(t).getSettings();
    let o = [];
    if (a) {
      if (a.blockGrid.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.GridCustomView",
          name: "BlockPreview Grid Custom View",
          element: re,
          forBlockEditor: "block-grid"
        };
        a.blockGrid.contentTypes?.length !== 0 && (f.forContentTypeAlias = a.blockGrid.contentTypes), o.push(f);
      }
      if (a.blockList.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.ListCustomView",
          name: "BlockPreview List Custom View",
          element: H,
          forBlockEditor: "block-list"
        };
        a.blockList.contentTypes?.length !== 0 && (f.forContentTypeAlias = a.blockList.contentTypes), o.push(f);
      }
      if (a.singleBlock.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.SingleBlockCustomView",
          name: "BlockPreview Single Block Custom View",
          element: F,
          forBlockEditor: "block-single"
        };
        a.singleBlock.contentTypes?.length !== 0 && (f.forContentTypeAlias = a.singleBlock.contentTypes), o.push(f);
      }
      if (a.richText.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.RichTextCustomView",
          name: "BlockPreview Rich Text Custom View",
          element: ne,
          forBlockEditor: "block-rte"
        };
        a.richText.contentTypes?.length !== 0 && (f.forContentTypeAlias = a.richText.contentTypes), o.push(f);
      }
    }
    e.registerMany([
      ...o,
      ...gi,
      ...Ei
    ]), t.provideContext(mt, new Re(t));
  });
};
export {
  Ts as BLOCK_PREVIEW_BEFORE_RENDER_EVENT,
  As as BLOCK_PREVIEW_RENDERED_EVENT,
  re as BlockGridPreviewCustomView,
  H as BlockListPreviewCustomView,
  U as BlockPreviewBaseElement,
  F as BlockSinglePreviewCustomView,
  oe as PreviewDataSource,
  ne as RichTextPreviewCustomView,
  js as SettingsDataSource,
  Hs as SettingsRepository,
  it as isBlockActionNavigation,
  $i as onInit
};
//# sourceMappingURL=index.js.map
