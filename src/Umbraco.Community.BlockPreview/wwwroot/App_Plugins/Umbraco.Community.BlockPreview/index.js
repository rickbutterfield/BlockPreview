import { UMB_AUTH_CONTEXT as Dt } from "@umbraco-cms/backoffice/auth";
import { UmbContextToken as Mt, UmbContextConsumer as Vt } from "@umbraco-cms/backoffice/context-api";
import { DOMPurify as qt } from "@umbraco-cms/backoffice/external/dompurify";
import { nothing as Rt, html as le, ifDefined as Fe, css as ge, property as V, state as X, query as Lt, customElement as Ce } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_MANAGER_CONTEXT as It, UMB_BLOCK_WORKSPACE_CONTEXT as Xe } from "@umbraco-cms/backoffice/block";
import { UMB_PARENT_ENTITY_CONTEXT as Kt } from "@umbraco-cms/backoffice/entity";
import { UmbLitElement as $t } from "@umbraco-cms/backoffice/lit-element";
import { UMB_PROPERTY_DATASET_CONTEXT as Wt } from "@umbraco-cms/backoffice/property";
import { UmbApiError as zt, tryExecute as $ } from "@umbraco-cms/backoffice/resources";
import { observeMultiple as D, UmbStringState as Je } from "@umbraco-cms/backoffice/observable-api";
import { UmbControllerBase as ut } from "@umbraco-cms/backoffice/class-api";
import { UMB_BLOCK_GRID_ENTRY_CONTEXT as Gt, UMB_BLOCK_GRID_MANAGER_CONTEXT as jt } from "@umbraco-cms/backoffice/block-grid";
import { UMB_CONTENT_WORKSPACE_CONTEXT as j } from "@umbraco-cms/backoffice/content";
import { UMB_BLOCK_LIST_ENTRY_CONTEXT as Ht, UMB_BLOCK_LIST_MANAGER_CONTEXT as Ft } from "@umbraco-cms/backoffice/block-list";
import { UMB_BLOCK_SINGLE_ENTRY_CONTEXT as Xt, UMB_BLOCK_SINGLE_MANAGER_CONTEXT as Jt } from "@umbraco-cms/backoffice/block-single";
import { UMB_BLOCK_RTE_ENTRY_CONTEXT as Yt, UMB_BLOCK_RTE_MANAGER_CONTEXT as Qt } from "@umbraco-cms/backoffice/block-rte";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as Zt } from "@umbraco-cms/backoffice/document";
const ei = {
  bodySerializer: (t) => JSON.stringify(
    t,
    (e, i) => typeof i == "bigint" ? i.toString() : i
  )
}, ti = ({
  onRequest: t,
  onSseError: e,
  onSseEvent: i,
  responseTransformer: s,
  responseValidator: n,
  sseDefaultRetryDelay: l,
  sseMaxRetryAttempts: a,
  sseMaxRetryDelay: f,
  sseSleepFn: b,
  url: E,
  ...y
}) => {
  let x;
  const T = b ?? ((h) => new Promise((_) => setTimeout(_, h)));
  return { stream: async function* () {
    let h = l ?? 3e3, _ = 0;
    const C = y.signal ?? new AbortController().signal;
    for (; !C.aborted; ) {
      _++;
      const g = y.headers instanceof Headers ? y.headers : new Headers(y.headers);
      x !== void 0 && g.set("Last-Event-ID", x);
      try {
        const c = {
          redirect: "follow",
          ...y,
          body: y.serializedBody,
          headers: g,
          signal: C
        };
        let p = new Request(E, c);
        t && (p = await t(E, c));
        const o = await (y.fetch ?? globalThis.fetch)(p);
        if (!o.ok)
          throw new Error(
            `SSE failed: ${o.status} ${o.statusText}`
          );
        if (!o.body) throw new Error("No body in SSE response");
        const d = o.body.pipeThrough(new TextDecoderStream()).getReader();
        let u = "";
        const m = () => {
          try {
            d.cancel();
          } catch {
          }
        };
        C.addEventListener("abort", m);
        try {
          for (; ; ) {
            const { done: k, value: w } = await d.read();
            if (k) break;
            u += w;
            const S = u.split(`

`);
            u = S.pop() ?? "";
            for (const B of S) {
              const ae = B.split(`
`), P = [];
              let Ge;
              for (const M of ae)
                if (M.startsWith("data:"))
                  P.push(M.replace(/^data:\s*/, ""));
                else if (M.startsWith("event:"))
                  Ge = M.replace(/^event:\s*/, "");
                else if (M.startsWith("id:"))
                  x = M.replace(/^id:\s*/, "");
                else if (M.startsWith("retry:")) {
                  const He = Number.parseInt(
                    M.replace(/^retry:\s*/, ""),
                    10
                  );
                  Number.isNaN(He) || (h = He);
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
              je && (n && await n(K), s && (K = await s(K))), i?.({
                data: K,
                event: Ge,
                id: x,
                retry: h
              }), P.length && (yield K);
            }
          }
        } finally {
          C.removeEventListener("abort", m), d.releaseLock();
        }
        break;
      } catch (c) {
        if (e?.(c), a !== void 0 && _ >= a)
          break;
        const p = Math.min(
          h * 2 ** (_ - 1),
          f ?? 3e4
        );
        await T(p);
      }
    }
  }() };
}, ii = (t) => {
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
}, si = (t) => {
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
}, ni = (t) => {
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
}, ht = ({
  allowReserved: t,
  explode: e,
  name: i,
  style: s,
  value: n
}) => {
  if (!e) {
    const f = (t ? n : n.map((b) => encodeURIComponent(b))).join(si(s));
    switch (s) {
      case "label":
        return `.${f}`;
      case "matrix":
        return `;${i}=${f}`;
      case "simple":
        return f;
      default:
        return `${i}=${f}`;
    }
  }
  const l = ii(s), a = n.map((f) => s === "label" || s === "simple" ? t ? f : encodeURIComponent(f) : Ee({
    allowReserved: t,
    name: i,
    value: f
  })).join(l);
  return s === "label" || s === "matrix" ? l + a : a;
}, Ee = ({
  allowReserved: t,
  name: e,
  value: i
}) => {
  if (i == null)
    return "";
  if (typeof i == "object")
    throw new Error(
      "Deeply-nested arrays/objects aren’t supported. Provide your own `querySerializer()` to handle these."
    );
  return `${e}=${t ? i : encodeURIComponent(i)}`;
}, dt = ({
  allowReserved: t,
  explode: e,
  name: i,
  style: s,
  value: n,
  valueOnly: l
}) => {
  if (n instanceof Date)
    return l ? n.toISOString() : `${i}=${n.toISOString()}`;
  if (s !== "deepObject" && !e) {
    let b = [];
    Object.entries(n).forEach(([y, x]) => {
      b = [
        ...b,
        y,
        t ? x : encodeURIComponent(x)
      ];
    });
    const E = b.join(",");
    switch (s) {
      case "form":
        return `${i}=${E}`;
      case "label":
        return `.${E}`;
      case "matrix":
        return `;${i}=${E}`;
      default:
        return E;
    }
  }
  const a = ni(s), f = Object.entries(n).map(
    ([b, E]) => Ee({
      allowReserved: t,
      name: s === "deepObject" ? `${i}[${b}]` : b,
      value: E
    })
  ).join(a);
  return s === "label" || s === "matrix" ? a + f : f;
}, ri = /\{[^{}]+\}/g, oi = ({ path: t, url: e }) => {
  let i = e;
  const s = e.match(ri);
  if (s)
    for (const n of s) {
      let l = !1, a = n.substring(1, n.length - 1), f = "simple";
      a.endsWith("*") && (l = !0, a = a.substring(0, a.length - 1)), a.startsWith(".") ? (a = a.substring(1), f = "label") : a.startsWith(";") && (a = a.substring(1), f = "matrix");
      const b = t[a];
      if (b == null)
        continue;
      if (Array.isArray(b)) {
        i = i.replace(
          n,
          ht({ explode: l, name: a, style: f, value: b })
        );
        continue;
      }
      if (typeof b == "object") {
        i = i.replace(
          n,
          dt({
            explode: l,
            name: a,
            style: f,
            value: b,
            valueOnly: !0
          })
        );
        continue;
      }
      if (f === "matrix") {
        i = i.replace(
          n,
          `;${Ee({
            name: a,
            value: b
          })}`
        );
        continue;
      }
      const E = encodeURIComponent(
        f === "label" ? `.${b}` : b
      );
      i = i.replace(n, E);
    }
  return i;
}, ai = ({
  baseUrl: t,
  path: e,
  query: i,
  querySerializer: s,
  url: n
}) => {
  const l = n.startsWith("/") ? n : `/${n}`;
  let a = (t ?? "") + l;
  e && (a = oi({ path: e, url: a }));
  let f = i ? s(i) : "";
  return f.startsWith("?") && (f = f.substring(1)), f && (a += `?${f}`), a;
};
function li(t) {
  const e = t.body !== void 0;
  if (e && t.bodySerializer)
    return "serializedBody" in t ? t.serializedBody !== void 0 && t.serializedBody !== "" ? t.serializedBody : null : t.body !== "" ? t.body : null;
  if (e)
    return t.body;
}
const ci = async (t, e) => {
  const i = typeof e == "function" ? await e(t) : e;
  if (i)
    return t.scheme === "bearer" ? `Bearer ${i}` : t.scheme === "basic" ? `Basic ${btoa(i)}` : i;
}, pt = ({
  allowReserved: t,
  array: e,
  object: i
} = {}) => (n) => {
  const l = [];
  if (n && typeof n == "object")
    for (const a in n) {
      const f = n[a];
      if (f != null)
        if (Array.isArray(f)) {
          const b = ht({
            allowReserved: t,
            explode: !0,
            name: a,
            style: "form",
            value: f,
            ...e
          });
          b && l.push(b);
        } else if (typeof f == "object") {
          const b = dt({
            allowReserved: t,
            explode: !0,
            name: a,
            style: "deepObject",
            value: f,
            ...i
          });
          b && l.push(b);
        } else {
          const b = Ee({
            allowReserved: t,
            name: a,
            value: f
          });
          b && l.push(b);
        }
    }
  return l.join("&");
}, ui = (t) => {
  if (!t)
    return "stream";
  const e = t.split(";")[0]?.trim();
  if (e) {
    if (e.startsWith("application/json") || e.endsWith("+json"))
      return "json";
    if (e === "multipart/form-data")
      return "formData";
    if (["application/", "audio/", "image/", "video/"].some(
      (i) => e.startsWith(i)
    ))
      return "blob";
    if (e.startsWith("text/"))
      return "text";
  }
}, hi = (t, e) => e ? !!(t.headers.has(e) || t.query?.[e] || t.headers.get("Cookie")?.includes(`${e}=`)) : !1, di = async ({
  security: t,
  ...e
}) => {
  for (const i of t) {
    if (hi(e, i.name))
      continue;
    const s = await ci(i, e.auth);
    if (!s)
      continue;
    const n = i.name ?? "Authorization";
    switch (i.in) {
      case "query":
        e.query || (e.query = {}), e.query[n] = s;
        break;
      case "cookie":
        e.headers.append("Cookie", `${n}=${s}`);
        break;
      case "header":
      default:
        e.headers.set(n, s);
        break;
    }
  }
}, Ye = (t) => ai({
  baseUrl: t.baseUrl,
  path: t.path,
  query: t.query,
  querySerializer: typeof t.querySerializer == "function" ? t.querySerializer : pt(t.querySerializer),
  url: t.url
}), Qe = (t, e) => {
  const i = { ...t, ...e };
  return i.baseUrl?.endsWith("/") && (i.baseUrl = i.baseUrl.substring(0, i.baseUrl.length - 1)), i.headers = ft(t.headers, e.headers), i;
}, pi = (t) => {
  const e = [];
  return t.forEach((i, s) => {
    e.push([s, i]);
  }), e;
}, ft = (...t) => {
  const e = new Headers();
  for (const i of t) {
    if (!i)
      continue;
    const s = i instanceof Headers ? pi(i) : Object.entries(i);
    for (const [n, l] of s)
      if (l === null)
        e.delete(n);
      else if (Array.isArray(l))
        for (const a of l)
          e.append(n, a);
      else l !== void 0 && e.set(
        n,
        typeof l == "object" ? JSON.stringify(l) : l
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
    const i = this.getInterceptorIndex(e);
    this.fns[i] && (this.fns[i] = null);
  }
  exists(e) {
    const i = this.getInterceptorIndex(e);
    return !!this.fns[i];
  }
  getInterceptorIndex(e) {
    return typeof e == "number" ? this.fns[e] ? e : -1 : this.fns.indexOf(e);
  }
  update(e, i) {
    const s = this.getInterceptorIndex(e);
    return this.fns[s] ? (this.fns[s] = i, e) : !1;
  }
  use(e) {
    return this.fns.push(e), this.fns.length - 1;
  }
}
const fi = () => ({
  error: new Ae(),
  request: new Ae(),
  response: new Ae()
}), bi = pt({
  allowReserved: !1,
  array: {
    explode: !0,
    style: "form"
  },
  object: {
    explode: !0,
    style: "deepObject"
  }
}), yi = {
  "Content-Type": "application/json"
}, bt = (t = {}) => ({
  ...ei,
  headers: yi,
  parseAs: "auto",
  querySerializer: bi,
  ...t
}), mi = (t = {}) => {
  let e = Qe(bt(), t);
  const i = () => ({ ...e }), s = (E) => (e = Qe(e, E), i()), n = fi(), l = async (E) => {
    const y = {
      ...e,
      ...E,
      fetch: E.fetch ?? e.fetch ?? globalThis.fetch,
      headers: ft(e.headers, E.headers),
      serializedBody: void 0
    };
    y.security && await di({
      ...y,
      security: y.security
    }), y.requestValidator && await y.requestValidator(y), y.body !== void 0 && y.bodySerializer && (y.serializedBody = y.bodySerializer(y.body)), (y.body === void 0 || y.serializedBody === "") && y.headers.delete("Content-Type");
    const x = Ye(y);
    return { opts: y, url: x };
  }, a = async (E) => {
    const { opts: y, url: x } = await l(E), T = {
      redirect: "follow",
      ...y,
      body: li(y)
    };
    let v = new Request(x, T);
    for (const r of n.request.fns)
      r && (v = await r(v, y));
    const A = y.fetch;
    let h = await A(v);
    for (const r of n.response.fns)
      r && (h = await r(h, v, y));
    const _ = {
      request: v,
      response: h
    };
    if (h.ok) {
      const r = (y.parseAs === "auto" ? ui(h.headers.get("Content-Type")) : y.parseAs) ?? "json";
      if (h.status === 204 || h.headers.get("Content-Length") === "0") {
        let d;
        switch (r) {
          case "arrayBuffer":
          case "blob":
          case "text":
            d = await h[r]();
            break;
          case "formData":
            d = new FormData();
            break;
          case "stream":
            d = h.body;
            break;
          case "json":
          default:
            d = {};
            break;
        }
        return y.responseStyle === "data" ? d : {
          data: d,
          ..._
        };
      }
      let o;
      switch (r) {
        case "arrayBuffer":
        case "blob":
        case "formData":
        case "json":
        case "text":
          o = await h[r]();
          break;
        case "stream":
          return y.responseStyle === "data" ? h.body : {
            data: h.body,
            ..._
          };
      }
      return r === "json" && (y.responseValidator && await y.responseValidator(o), y.responseTransformer && (o = await y.responseTransformer(o))), y.responseStyle === "data" ? o : {
        data: o,
        ..._
      };
    }
    const C = await h.text();
    let g;
    try {
      g = JSON.parse(C);
    } catch {
    }
    const c = g ?? C;
    let p = c;
    for (const r of n.error.fns)
      r && (p = await r(c, h, v, y));
    if (p = p || {}, y.throwOnError)
      throw p;
    return y.responseStyle === "data" ? void 0 : {
      error: p,
      ..._
    };
  }, f = (E) => (y) => a({ ...y, method: E }), b = (E) => async (y) => {
    const { opts: x, url: T } = await l(y);
    return ti({
      ...x,
      body: x.body,
      headers: x.headers,
      method: E,
      onRequest: async (v, A) => {
        let h = new Request(v, A);
        for (const _ of n.request.fns)
          _ && (h = await _(h, x));
        return h;
      },
      url: T
    });
  };
  return {
    buildUrl: Ye,
    connect: f("CONNECT"),
    delete: f("DELETE"),
    get: f("GET"),
    getConfig: i,
    head: f("HEAD"),
    interceptors: n,
    options: f("OPTIONS"),
    patch: f("PATCH"),
    post: f("POST"),
    put: f("PUT"),
    request: a,
    setConfig: s,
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
}, O = mi(bt({
  baseUrl: "http://localhost:26293",
  throwOnError: !0
}));
class R {
  static previewGridBlock(e) {
    return (e?.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/grid",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  /**
   * @deprecated
   */
  static getGridStylesheet(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheet",
      ...e
    });
  }
  static getGridStylesheets(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheets",
      ...e
    });
  }
  static previewListBlock(e) {
    return (e?.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/list",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  /**
   * @deprecated
   */
  static getListStylesheet(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheet",
      ...e
    });
  }
  static getListStylesheets(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheets",
      ...e
    });
  }
  static previewRichTextMarkup(e) {
    return (e?.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/rte",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  /**
   * @deprecated
   */
  static getRteStylesheet(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheet",
      ...e
    });
  }
  static getRteStylesheets(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheets",
      ...e
    });
  }
  static previewSingleBlock(e) {
    return (e?.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/single",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  static storeDocumentValues(e) {
    return (e?.client ?? O).post({
      url: "/umbraco/block-preview/api/v1/preview/document-values",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  static getSingleBlockStylesheets(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/preview/single/stylesheets",
      ...e
    });
  }
  static getSettings(e) {
    return (e?.client ?? O).get({
      url: "/umbraco/block-preview/api/v1/settings",
      ...e
    });
  }
}
const yt = new Mt("BlockPreviewContext"), ki = "javascript:;", vi = "umb-", _i = ["umb-block-grid-areas-container", "umb-block-grid-entries"], Ze = ["allow-scripts", "allow-popups", "allow-presentation"], wi = ["allow-same-origin", "allow-popups-to-escape-sandbox"], gi = [
  "https://www.youtube.com/embed/",
  "https://www.youtube-nocookie.com/embed/",
  "https://player.vimeo.com/video/",
  "https://www.google.com/maps/embed?",
  "https://www.google.com/maps/embed/"
], Se = qt(window);
Se.addHook("uponSanitizeAttribute", (t, e) => {
  t.nodeName === "A" && e.attrName === "href" && e.attrValue === ki && (e.forceKeepAttr = !0);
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
    for (const n of ["href", "xlink:href"])
      e.hasAttribute(n) && !Ci(e.getAttribute(n)) && e.removeAttribute(n);
    return;
  }
  if (t.nodeName !== "IFRAME") return;
  const i = Ei(e.getAttribute("src")) ? [...Ze, ...wi] : Ze, s = e.getAttribute("sandbox")?.toLowerCase().split(/\s+/);
  e.setAttribute("sandbox", i.filter((n) => !s || s.includes(n)).join(" "));
});
function Ci(t) {
  try {
    return new URL(t, window.location.href).origin === window.location.origin;
  } catch {
    return !1;
  }
}
function Ei(t) {
  if (!t) return !1;
  try {
    const { href: e } = new URL(t, window.location.href);
    return gi.some((i) => e.startsWith(i));
  } catch {
    return !1;
  }
}
function Si(t) {
  return t && Se.sanitize(t, {
    // Keep leading <style> elements, which DOMPurify would otherwise drop with the <head>.
    FORCE_BODY: !0,
    ADD_TAGS: ["iframe", "link", "use"],
    ADD_ATTR: ["allow", "allowfullscreen", "area-key", "part", "slot", "frameborder", "loading", "referrerpolicy", "sandbox", "scrolling", "target"],
    // Let web components in block views through, but never the back office's own elements.
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: (e) => {
        const i = e.toLowerCase();
        return !i.startsWith(vi) || _i.includes(i);
      },
      attributeNameCheck: (e) => !/^on/i.test(e),
      allowCustomizedBuiltInElements: !1
    }
  });
}
const Ai = "blockpreview:rendered", Ti = "blockpreview:beforerender";
function mt(t, e, i) {
  const s = new CustomEvent(t, {
    bubbles: !0,
    composed: !0,
    detail: i
  });
  return e.dispatchEvent(s), s;
}
function Te(t, e) {
  return mt(Ai, t, e);
}
function ce(t, e) {
  return mt(Ti, t, e);
}
const xi = [
  "Umbraco.BlockGrid",
  "Umbraco.BlockList",
  "Umbraco.SingleBlock",
  "Umbraco.RichText"
];
function et(t, e) {
  if (!t.documentTypeKey || !t.values)
    return;
  const i = (s) => !s || !!e && s.toLowerCase() === e.toLowerCase();
  return {
    documentTypeKey: t.documentTypeKey,
    names: (t.variants ?? []).filter((s) => !s.segment && i(s.culture)).map((s) => ({ culture: s.culture ?? null, name: s.name })),
    values: t.values.filter((s) => !s.segment && i(s.culture)).filter((s) => !xi.includes(s.editorAlias ?? "")).map((s) => ({
      alias: s.alias,
      culture: s.culture ?? null,
      segment: s.segment ?? null,
      value: s.value
    }))
  };
}
const Ui = 2 * 1024 * 1024, Pi = 4;
class Bi {
  constructor(e) {
    this.store = e;
  }
  #e = /* @__PURE__ */ new Map();
  getKey(e) {
    if (!e)
      return Promise.resolve(void 0);
    const i = JSON.stringify(e), s = this.#e.get(i);
    if (s)
      return this.#e.delete(i), this.#e.set(i, s), s.promise;
    if (new Blob([JSON.stringify(i)]).size > Ui)
      return Promise.resolve(void 0);
    const n = {
      promise: this.store(i).catch(() => {
      }).then((l) => (n.key = l || void 0, !n.key && this.#e.get(i) === n && this.#e.delete(i), n.key))
    };
    return this.#e.set(i, n), this.#e.size > Pi && this.#e.delete(this.#e.keys().next().value), n.promise;
  }
  /**
   * Forgets a key the server no longer has, so the next `getKey` stores the values again. Previews that shared
   * the key each report it; only the first report has an effect.
   */
  forget(e) {
    for (const [i, s] of this.#e)
      s.key === e && this.#e.delete(i);
  }
}
var Oi = (function() {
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
      shouldPreserve: (v) => v.getAttribute("im-preserve") === "true",
      shouldReAppend: (v) => v.getAttribute("im-re-append") === "true",
      shouldRemove: t,
      afterHeadMorphed: t
    },
    restoreFocus: !0
  };
  function i(v, A, h = {}) {
    const _ = y(v), C = x(A), g = E(_, C, h);
    return f(
      g,
      _,
      C,
      /** @param {MorphContext} ctx */
      (c) => {
        const p = n(c, () => c.morphStyle === "innerHTML" ? (l(c, _, C), Array.from(_.childNodes)) : s(c, _, C));
        return c.pantry.remove(), p;
      }
    );
  }
  function s(v, A, h) {
    const _ = x(A);
    return l(
      v,
      _,
      h,
      // these two optional params are the secret sauce
      A,
      // start point for iteration
      A.nextSibling
      // end point for iteration
    ), Array.from(_.childNodes);
  }
  function n(v, A) {
    if (!v.config.restoreFocus) return A();
    let h = (
      /** @type {HTMLInputElement|HTMLTextAreaElement|null} */
      v.doc.activeElement
    );
    if (!(T.inputElement(h) || T.textAreaElement(h)))
      return A();
    const { id: _, selectionStart: C, selectionEnd: g } = h, c = A();
    if (_ && _ !== v.doc.activeElement?.getAttribute("id") && (h = v.target.querySelector(
      `[id="${CSS.escape(_)}"]`
    ), h?.focus()), h && !h.selectionEnd && g)
      try {
        h.setSelectionRange(C, g);
      } catch {
      }
    return c;
  }
  const l = /* @__PURE__ */ (function() {
    function v(r, o, d, u = null, m = null) {
      T.templateElement(o) && T.templateElement(d) && (o = o.content, d = d.content), u ||= o.firstChild;
      for (const k of d.childNodes) {
        if (u && u != m) {
          const S = h(
            r,
            k,
            u,
            m
          );
          if (S) {
            S !== u && C(r, u, S), a(S, k, r), u = S.nextSibling;
            continue;
          }
        }
        if (T.element(k)) {
          const S = (
            /** @type {String} */
            k.getAttribute("id")
          );
          if (r.persistentIds.has(S)) {
            const B = g(
              o,
              S,
              u,
              r
            );
            a(B, k, r), u = B.nextSibling;
            continue;
          }
        }
        const w = A(
          o,
          k,
          u,
          r
        );
        w && (u = w.nextSibling);
      }
      for (; u && u != m; ) {
        const k = u;
        u = u.nextSibling, _(r, k);
      }
    }
    function A(r, o, d, u) {
      if (u.callbacks.beforeNodeAdded(o) === !1) return null;
      if (u.idMap.has(o)) {
        const m = u.doc.createElementNS(
          /** @type {Element} */
          o.namespaceURI,
          /** @type {Element} */
          o.localName
        );
        return r.insertBefore(m, d), a(m, o, u), u.callbacks.afterNodeAdded(m), m;
      } else {
        const m = u.doc.importNode(o, !0);
        return r.insertBefore(m, d), u.callbacks.afterNodeAdded(m), m;
      }
    }
    const h = /* @__PURE__ */ (function() {
      function r(u, m, k, w) {
        let S = null, B = m.nextSibling, ae = 0, P = k;
        for (; P && P != w; ) {
          if (d(P, m)) {
            if (o(u, P, m))
              return P;
            S === null && (u.idMap.has(P) || (S = P));
          }
          if (S === null && B && d(P, B) && (ae++, B = B.nextSibling, ae >= 2 && (S = void 0)), u.activeElementAndParents.includes(P)) break;
          P = P.nextSibling;
        }
        return S || null;
      }
      function o(u, m, k) {
        let w = u.idMap.get(m), S = u.idMap.get(k);
        if (!S || !w) return !1;
        for (const B of w)
          if (S.has(B))
            return !0;
        return !1;
      }
      function d(u, m) {
        const k = (
          /** @type {Element} */
          u
        ), w = (
          /** @type {Element} */
          m
        );
        return k.nodeType === w.nodeType && k.tagName === w.tagName && // If oldElt has an `id` with possible state and it doesn't match newElt.id then avoid morphing.
        // We'll still match an anonymous node with an IDed newElt, though, because if it got this far,
        // its not persistent, and new nodes can't have any hidden state.
        // We can't use .id because of form input shadowing, and we can't count on .getAttribute's presence because it could be a document-fragment
        (!k.getAttribute?.("id") || k.getAttribute?.("id") === w.getAttribute?.("id"));
      }
      return r;
    })();
    function _(r, o) {
      if (o !== r.pantry)
        if (r.idMap.has(o))
          p(r.pantry, o, null);
        else {
          if (r.callbacks.beforeNodeRemoved(o) === !1) return;
          o.parentNode?.removeChild(o), r.callbacks.afterNodeRemoved(o);
        }
    }
    function C(r, o, d) {
      let u = o;
      for (; u && u !== d; ) {
        let m = (
          /** @type {Node} */
          u
        );
        u = u.nextSibling, _(r, m);
      }
      return u;
    }
    function g(r, o, d, u) {
      const m = `[id="${CSS.escape(o)}"]`, k = (
        /** @type {Element} - will always be found */
        // ctx.target.id unsafe because of form input shadowing
        // ctx.target could be a document fragment which doesn't have `getAttribute`
        u.target.getAttribute?.("id") === o && u.target || u.target.querySelector(m) || u.pantry.querySelector(m)
      );
      return c(k, u), p(r, k, d), k;
    }
    function c(r, o) {
      const d = (
        /** @type {String} */
        r.getAttribute("id")
      );
      for (; r = r.parentNode; ) {
        let u = o.idMap.get(r);
        u && (u.delete(d), u.size || o.idMap.delete(r));
      }
    }
    function p(r, o, d) {
      if (r.moveBefore)
        try {
          r.moveBefore(o, d);
        } catch {
          r.insertBefore(o, d);
        }
      else
        r.insertBefore(o, d);
    }
    return v;
  })(), a = /* @__PURE__ */ (function() {
    function v(c, p, r) {
      return r.ignoreActive && c === r.doc.activeElement ? null : (r.callbacks.beforeNodeMorphed(c, p) === !1 || (T.headElement(c) && r.head.style === "none" || (T.headElement(c) && r.head.style !== "morph" ? b(
        c,
        /** @type {HTMLHeadElement} */
        p,
        r
      ) : (A(c, p, r), g(c, r) || l(r, c, p))), r.callbacks.afterNodeMorphed(c, p)), c);
    }
    function A(c, p, r) {
      let o = p.nodeType;
      if (o === 1) {
        const d = (
          /** @type {Element} */
          c
        ), u = (
          /** @type {Element} */
          p
        ), m = d.attributes, k = u.attributes;
        for (const w of k)
          d.getAttribute(w.name) !== w.value && (C(w.name, d, "update", r) || d.setAttributeNode(
            /** @type {Attr} */
            w.cloneNode()
          ));
        for (let w = m.length - 1; 0 <= w; w--) {
          const S = m[w];
          if (S && !u.hasAttribute(S.name)) {
            if (C(S.name, d, "remove", r))
              continue;
            d.removeAttribute(S.name);
          }
        }
        g(d, r) || h(d, u, r);
      }
      (o === 8 || o === 3) && c.nodeValue !== p.nodeValue && (c.nodeValue = p.nodeValue);
    }
    function h(c, p, r) {
      if (T.inputElement(c) && T.inputElement(p) && p.type !== "file") {
        let o = p.value, d = c.value;
        _(c, p, "checked", r), _(c, p, "disabled", r), p.hasAttribute("value") ? d !== o && (C("value", c, "update", r) || (c.setAttribute("value", o), c.value = o)) : C("value", c, "remove", r) || (c.value = "", c.removeAttribute("value"));
      } else if (T.optionElement(c) && T.optionElement(p))
        _(c, p, "selected", r);
      else if (T.textAreaElement(c) && T.textAreaElement(p)) {
        let o = p.value, d = c.value;
        if (C("value", c, "update", r))
          return;
        o !== d && (c.value = o), c.firstChild && c.firstChild.nodeValue !== o && (c.firstChild.nodeValue = o);
      }
    }
    function _(c, p, r, o) {
      const d = p[r], u = c[r];
      if (d !== u) {
        const m = C(
          r,
          c,
          "update",
          o
        );
        m || (c[r] = p[r]), d ? m || c.setAttribute(r, "") : C(r, c, "remove", o) || c.removeAttribute(r);
      }
    }
    function C(c, p, r, o) {
      return c === "value" && o.ignoreActiveValue && p === o.doc.activeElement ? !0 : o.callbacks.beforeAttributeUpdated(c, p, r) === !1;
    }
    function g(c, p) {
      return !!p.ignoreActiveValue && c === p.doc.activeElement && c !== p.doc.body;
    }
    return v;
  })();
  function f(v, A, h, _) {
    if (v.head.block && v.head.style !== "none") {
      const C = A.querySelector("head"), g = h.querySelector("head");
      if (C && g) {
        const c = b(C, g, v);
        return Promise.all(c).then(() => {
          const p = Object.assign(v, {
            head: {
              block: !1,
              style: "none"
            }
          });
          return _(p);
        });
      }
    }
    return _(v);
  }
  function b(v, A, h) {
    let _ = [], C = [], g = [], c = [], p = /* @__PURE__ */ new Map();
    for (const o of A.children)
      p.set(o.outerHTML, o);
    for (const o of v.children) {
      let d = p.has(o.outerHTML), u = h.head.shouldReAppend(o), m = h.head.shouldPreserve(o);
      d || m ? u ? C.push(o) : (p.delete(o.outerHTML), g.push(o)) : h.head.style === "append" ? u && (C.push(o), c.push(o)) : h.head.shouldRemove(o) !== !1 && C.push(o);
    }
    c.push(...p.values());
    let r = [];
    for (const o of c) {
      let d = (
        /** @type {ChildNode} */
        h.doc.createRange().createContextualFragment(o.outerHTML).firstChild
      );
      if (h.callbacks.beforeNodeAdded(d) !== !1) {
        if ("href" in d && d.href || "src" in d && d.src) {
          let u, m = new Promise(function(k) {
            u = k;
          });
          d.addEventListener("load", function() {
            u();
          }), r.push(m);
        }
        v.appendChild(d), h.callbacks.afterNodeAdded(d), _.push(d);
      }
    }
    for (const o of C)
      h.callbacks.beforeNodeRemoved(o) !== !1 && (v.removeChild(o), h.callbacks.afterNodeRemoved(o));
    return h.head.afterHeadMorphed(v, {
      added: _,
      kept: g,
      removed: C
    }), r;
  }
  const E = /* @__PURE__ */ (function() {
    function v(r, o, d) {
      const { persistentIds: u, idMap: m } = c(r, o), k = A(d), w = k.morphStyle || "outerHTML";
      if (!["innerHTML", "outerHTML"].includes(w))
        throw `Do not understand how to morph style ${w}`;
      if (w === "innerHTML" && !r.append)
        throw `Cannot morph the innerHTML of a ${r.nodeName} node, as it cannot have children`;
      const S = k.head.style || "merge";
      if (!["merge", "append", "morph", "none"].includes(S))
        throw `Do not understand how to morph head style ${S}`;
      const B = r.ownerDocument;
      return {
        target: r,
        newContent: o,
        doc: B,
        config: k,
        morphStyle: w,
        ignoreActive: k.ignoreActive,
        ignoreActiveValue: k.ignoreActiveValue,
        restoreFocus: k.restoreFocus,
        idMap: m,
        persistentIds: u,
        pantry: h(B),
        activeElementAndParents: _(r, B),
        callbacks: k.callbacks,
        head: k.head
      };
    }
    function A(r) {
      let o = Object.assign({}, e);
      return Object.assign(o, r), o.callbacks = Object.assign(
        {},
        e.callbacks,
        r.callbacks
      ), o.head = Object.assign({}, e.head, r.head), o;
    }
    function h(r) {
      const o = r.createElement("div");
      return o.hidden = !0, r.documentElement.append(o), o;
    }
    function _(r, o) {
      let d = [], u = o.activeElement;
      if (u?.tagName !== "BODY" && r.contains(u))
        for (; u && (d.push(u), u !== r); )
          u = u.parentElement;
      return d;
    }
    function C(r) {
      let o = [];
      const d = (
        /** @type {Partial<Element>} */
        r
      );
      for (const m of d.querySelectorAll?.("[id]") ?? []) {
        const k = m.getAttribute("id");
        k && o.push({ elt: m, id: k });
      }
      const u = d.getAttribute?.("id");
      return u && o.push({ elt: (
        /** @type {Element} */
        r
      ), id: u }), o;
    }
    function g(r, o, d, u) {
      for (const { elt: m, id: k } of u)
        if (o.has(k)) {
          let w = m;
          for (; w; ) {
            let S = r.get(w);
            if (S == null && (S = /* @__PURE__ */ new Set(), r.set(w, S)), S.add(k), w === d) break;
            w = w.parentElement;
          }
        }
    }
    function c(r, o) {
      const d = C(r), u = C(o), m = p(d, u);
      let k = /* @__PURE__ */ new Map();
      g(k, m, r, d);
      const w = o.__idiomorphRoot || o;
      return g(k, m, w, u), { persistentIds: m, idMap: k };
    }
    function p(r, o) {
      let d = /* @__PURE__ */ new Set(), u = /* @__PURE__ */ new Map();
      for (const { elt: k, id: w } of r)
        u.has(w) ? d.add(w) : u.set(w, k.tagName);
      let m = /* @__PURE__ */ new Set();
      for (const { elt: k, id: w } of o)
        m.has(w) ? d.add(w) : u.get(w) === k.tagName && m.add(w);
      for (const k of d)
        m.delete(k);
      return d.size && console.warn(
        "[Warning] duplicate ids found during morph, state loss within these elements is possible:",
        Array.from(d)
      ), m;
    }
    return v;
  })(), { normalizeElement: y, normalizeParent: x } = /* @__PURE__ */ (function() {
    const v = /* @__PURE__ */ new WeakSet();
    function A(g) {
      return T.document(g) ? g.documentElement : (
        /** @type {Element} */
        g
      );
    }
    function h(g) {
      if (g == null)
        return document.createElement("div");
      if (typeof g == "string")
        return h(C(g));
      if (v.has(
        /** @type {Element} */
        g
      ))
        return (
          /** @type {Element} */
          g
        );
      if (T.node(g)) {
        if (g.parentNode)
          return (
            /** @type {any} */
            new _(g)
          );
        {
          const c = document.createElement("div");
          return c.append(g), c;
        }
      } else {
        const c = document.createElement("div");
        for (const p of [...g])
          c.append(p);
        return c;
      }
    }
    class _ {
      /** @param {Node} node */
      constructor(c) {
        this.originalNode = c, this.realParentNode = /** @type {Element} */
        c.parentNode, this.previousSibling = c.previousSibling, this.nextSibling = c.nextSibling;
      }
      /** @returns {Node[]} */
      get childNodes() {
        const c = [];
        let p = this.previousSibling ? this.previousSibling.nextSibling : this.realParentNode.firstChild;
        for (; p && p != this.nextSibling; )
          c.push(p), p = p.nextSibling;
        return c;
      }
      /**
       * @param {string} selector
       * @returns {Element[]}
       */
      querySelectorAll(c) {
        return this.childNodes.reduce(
          (p, r) => {
            if (T.element(r)) {
              r.matches(c) && p.push(r);
              const o = r.querySelectorAll(c);
              for (let d = 0; d < o.length; d++)
                p.push(o[d]);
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
      insertBefore(c, p) {
        return this.realParentNode.insertBefore(c, p);
      }
      /**
       * @param {Node} node
       * @param {Node} referenceNode
       * @returns {Node}
       */
      moveBefore(c, p) {
        return this.realParentNode.moveBefore(c, p);
      }
      /**
       * for later use with populateIdMapWithTree to halt upwards iteration
       * @returns {Node}
       */
      get __idiomorphRoot() {
        return this.originalNode;
      }
    }
    function C(g) {
      let c = new DOMParser(), p = g.replace(
        /<svg(\s[^>]*>|>)([\s\S]*?)<\/svg>/gim,
        ""
      );
      if (p.match(/<\/html>/) || p.match(/<\/head>/) || p.match(/<\/body>/)) {
        let r = c.parseFromString(g, "text/html");
        if (r.doctype?.remove(), p.match(/<\/html>/))
          return v.add(r), r;
        {
          let o = r.firstChild;
          return o && v.add(o), o;
        }
      } else {
        let o = (
          /** @type {HTMLTemplateElement} */
          c.parseFromString(
            "<body><template>" + g + "</template></body>",
            "text/html"
          ).body.querySelector("template").content
        );
        return v.add(o), o;
      }
    }
    return { normalizeElement: A, normalizeParent: h };
  })(), T = /* @__PURE__ */ (function() {
    const v = (h) => h instanceof Element || h?.nodeType === Node.ELEMENT_NODE, A = (h, _) => v(h) && h.localName === _ && h.namespaceURI === "http://www.w3.org/1999/xhtml";
    return {
      element: v,
      /** @param {unknown} value @returns {value is Node} */
      node: (h) => h instanceof Node || typeof /** @type {any} */
      h?.nodeType == "number",
      /** @param {Node | null | undefined} value @returns {value is Document} */
      document: (h) => h instanceof Document || h?.nodeType === Node.DOCUMENT_NODE,
      /** @param {Node | null | undefined} value @returns {value is HTMLTemplateElement} */
      templateElement: (h) => A(h, "template"),
      /** @param {Node | null | undefined} value @returns {value is HTMLHeadElement} */
      headElement: (h) => A(h, "head"),
      /** @param {Node | null | undefined} value @returns {value is HTMLInputElement} */
      inputElement: (h) => A(h, "input"),
      /** @param {Node | null | undefined} value @returns {value is HTMLOptionElement} */
      optionElement: (h) => A(h, "option"),
      /** @param {Node | null | undefined} value @returns {value is HTMLTextAreaElement} */
      textAreaElement: (h) => A(h, "textarea")
    };
  })();
  return {
    morph: i,
    defaults: e
  };
})();
function Ni(t, e) {
  const i = document.createElement("template");
  i.innerHTML = e;
  const s = i.content;
  if (tt(t) !== tt(s)) {
    t.replaceChildren(s);
    return;
  }
  Oi.morph(t, s, {
    morphStyle: "innerHTML",
    // ignoreActiveValue/restoreFocus are left off: Idiomorph checks
    // document.activeElement, which is never inside this shadow root, so they'd do
    // nothing here. Focus still survives because focused nodes are kept, not rebuilt.
    // Previews have no head of their own to merge.
    head: { style: "none" },
    callbacks: {
      beforeNodeMorphed: (n, l) => (n instanceof HTMLIFrameElement && l instanceof Element && Mi(n, l), !0),
      beforeAttributeUpdated: (n, l, a) => !Di(n, l, a)
    }
  });
}
function Di(t, e, i) {
  return e.localName === "umb-block-grid-entries" && (i === "remove" || t === "style");
}
function Mi(t, e) {
  if (["src", "sandbox"].every((n) => t.getAttribute(n) === e.getAttribute(n))) return;
  const { parentNode: i, nextSibling: s } = t;
  t.remove();
  for (const n of t.getAttributeNames()) t.removeAttribute(n);
  for (const n of e.attributes) t.setAttributeNode(n.cloneNode());
  i?.insertBefore(t, s);
}
function tt(t) {
  return Array.from(t.querySelectorAll("[id]"), (e) => {
    const i = [];
    for (let s = e.parentElement; s && s !== t; s = s.parentElement)
      i.push(s.tagName);
    return `${i.reverse().join(">")}#${e.id}`;
  }).join(`
`);
}
const Vi = 300;
function qi(t, e, i) {
  const s = (e.areas?.length ?? 0) > 0, n = !t.layoutAreas && !!e.layoutAreas;
  return s && n && i.managerObserved ? { kind: "render", reason: "layout-areas-arrived" } : i.hasMarkup && !!e.layout && (e.layout.columnSpan !== t.layout?.columnSpan || e.layout.rowSpan !== t.layout?.rowSpan) ? { kind: "debounce", reason: "resized", delayMs: Vi } : { kind: "none" };
}
const Ri = 300;
class kt {
  #e;
  schedule(e, i) {
    clearTimeout(this.#e), this.#e = setTimeout(i, e);
  }
  cancel() {
    clearTimeout(this.#e);
  }
}
class Li extends kt {
}
var Ii = Object.defineProperty, q = (t, e, i, s) => {
  for (var n = void 0, l = t.length - 1, a; l >= 0; l--)
    (a = t[l]) && (n = a(e, i, n) || n);
  return n && Ii(e, i, n), n;
};
const Ki = ["UUI-ACTION-BAR", "UMB-BLOCK-ACTION", "UMB-BLOCK-SCALE-HANDLER"], $i = 'summary, label, input[type="checkbox"], input[type="radio"]';
function Wi(t) {
  const e = t.find((i) => i.matches("a, button, input, select, textarea, summary, label"));
  return e?.matches($i) ? !(e instanceof HTMLLabelElement) || !!e.control : !1;
}
function it(t) {
  return t.some((s) => s instanceof Element && Ki.includes(s.tagName)) ? !t.some(
    (s) => s instanceof Element && s.tagName === "UUI-BUTTON" && (s.getAttribute("href") ?? "").includes("block/edit")
  ) : !1;
}
class U extends $t {
  constructor() {
    super(), this._workspaceContextResolved = !1, this._isNewDocument = !1, this._htmlMarkup = "", this._isLoading = !1, this._error = null, this._stylesheetsAdopted = !1, this._requestId = 0, this._isConnected = !1, this._pointerStartPos = null, this.#t = new kt(), this.#s = !1, this.#a = !1, this._handleAnchorNavGuard = (e) => {
      it(e.composedPath()) && e.preventDefault();
    }, this.consumeContext(yt, async (e) => {
      this._blockPreviewContext = e, this.observeOwnerContentType(), this.observeParentEntity(), await this.setupContextObservers();
    });
  }
  #e;
  #t;
  #s;
  /** Finds the block workspace the block editor sits in, starting from the editor's own element. */
  #n;
  /** The anchor and markup last morphed, so a new anchor (or new markup) is patched once. */
  #i;
  #o;
  #a;
  connectedCallback() {
    super.connectedCallback(), this._isConnected = !0, this.addEventListener("click", this._handleAnchorNavGuard, { capture: !0 }), this.#s && (this.#s = !1, this.#t.cancel(), this.renderBlockPreview()), this.#u();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._isConnected = !1, this.#t.cancel(), this.removeEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  willUpdate(e) {
    super.willUpdate(e), (this._error || !this._htmlMarkup) && this.#i?.isConnected && (ce(this, this.#r(this.#i)), this.#i = void 0, this.#o = void 0);
  }
  updated(e) {
    super.updated(e), this.#c(), (e.has("content") || e.has("settings")) && (this._htmlMarkup ? this.scheduleRefresh() : this.renderBlockPreview());
  }
  /** Renders again once the editor pauses, whether the block or the document around it changed. */
  scheduleRefresh() {
    this.#s = !0, this.#t.schedule(Ri, () => {
      this.#s = !1, this.renderBlockPreview();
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
      this.#i = void 0, this.#o = void 0;
      return;
    }
    e === this.#i && this._htmlMarkup === this.#o || (e === this.#i && ce(this, this.#r(e)), Ni(e, this._htmlMarkup), this.#i = e, this.#o = this._htmlMarkup, Te(this, this.#r(e)));
  }
  /**
   * A move, such as a drag-sort, takes the preview off the page and puts it back, and
   * scripts may have stopped their components in between. Fire the usual pair, so one
   * that did stop starts again and one that didn't is torn down first, not doubled up.
   * Waits a microtask so that several moves in a row are announced once.
   */
  #u() {
    !this.#i || this.#a || (this.#a = !0, queueMicrotask(() => {
      this.#a = !1;
      const e = this.#i;
      e?.isConnected && (ce(this, this.#r(e)), Te(this, this.#r(e)));
    }));
  }
  #r(e) {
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
    this.consumeContext(Wt, (e) => {
      e && (this._blockContext.culture = e.getVariantId().culture ?? "");
    });
  }
  // endregion
  // region Workspace helpers
  /**
   * Shared handler called once the workspace context provides a unique + documentTypeUnique.
   * Sets up block context, triggers block value observation, and loads stylesheets.
   */
  async handleWorkspaceData(e, i) {
    !this._isConnected || !i || (this._blockContext.unique = e?.toString() ?? "", this._blockPreviewContext?.setUnique(this._blockContext.unique), this._blockContext.documentTypeUnique = this._ownerContentTypeUnique ?? i, this._blockPreviewContext?.setDocumentTypeUnique(this._blockContext.documentTypeUnique), this._workspaceContextResolved = !0, this.observeBlockValue(), await this.fetchAndLoadStylesheets());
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
    this.consumeContext(It, (e) => {
      this.#n?.destroy(), this.#n = void 0, e && (this.#n = new Vt(
        e.getHostElement(),
        Xe,
        (i) => this.#h(i)
      ), this.#n.hostConnected());
    });
  }
  #h(e) {
    this.observe(
      e?.content.structure.contentTypeUniques,
      (i) => {
        const s = i?.[0];
        !s || s === this._ownerContentTypeUnique || (this._ownerContentTypeUnique = s, this._blockContext.documentTypeUnique !== s && (this._blockContext.documentTypeUnique = s, this._blockPreviewContext?.setDocumentTypeUnique(s), this._workspaceContextResolved && this.renderBlockPreview()));
      },
      "_observeOwnerContentType"
    );
  }
  /**
   * Observe the parent of the document. A document that has not been saved yet cannot be
   * found on the server, which then renders the preview against this parent instead.
   */
  observeParentEntity() {
    this.consumeContext(Kt, (e) => {
      e && this.observe(e.parent, (i) => {
        const s = i?.unique ?? "";
        s !== this._blockContext.parentUnique && (this._blockContext.parentUnique = s, this._isNewDocument && this._workspaceContextResolved && this.renderBlockPreview());
      });
    });
  }
  /** Tracks whether the document workspace is creating a new document. */
  observeIsNewDocument(e) {
    this.observe(e, (i) => {
      this._isNewDocument = i === !0;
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
      ([i, s, n]) => {
        this._documentValues = {
          documentTypeKey: n?.[0],
          values: i,
          variants: s
        };
        const l = JSON.stringify(et(this._documentValues, this._blockContext.culture)), a = this.#e;
        this.#e = l, !(a === void 0 || a === l || !this._workspaceContextResolved) && this.scheduleRefresh();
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
      e && this.observe(e.content.structure.contentTypeUniques, async (i) => {
        const s = i[0];
        !this._isConnected || !s || (this._blockContext.unique = this._blockPreviewContext?.getUnique() ?? "", !this._blockContext.unique && this._blockContext.workspaceEditContentPath && (this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath)), this._blockContext.documentTypeUnique = this._ownerContentTypeUnique ?? s, this.observeBlockValue(), await this.fetchAndLoadStylesheets());
      });
    });
  }
  async fetchAndLoadStylesheets() {
    if (this._stylesheetsAdopted || !this._blockPreviewContext) return;
    const e = await this.fetchStylesheets();
    if (e && e.length > 0) {
      const i = await Promise.all(
        e.map((a) => this._blockPreviewContext.getOrCreateStylesheet(a))
      );
      if (this._stylesheetsAdopted) return;
      const s = this.renderRoot, n = this.#i, l = !!n?.isConnected;
      l && ce(this, this.#r(n)), s.adoptedStyleSheets = [...s.adoptedStyleSheets, ...i], this._stylesheetsAdopted = !0, l && Te(this, this.#r(n));
    }
  }
  // endregion
  // region Preview rendering
  resolveUniqueFromContext() {
    this._blockPreviewContext != null && this._blockContext.unique === "" && (this._blockContext.unique = this._blockPreviewContext.getUnique(), !this._blockContext.unique && this._blockContext.workspaceEditContentPath && (this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath))), this._blockPreviewContext != null && this._blockContext.documentTypeUnique === "" && (this._blockContext.documentTypeUnique = this._blockPreviewContext.getDocumentTypeUnique());
  }
  async renderBlockPreview() {
    if (!this._isConnected || (this.resolveUniqueFromContext(), !this.validatePreviewData()))
      return;
    this._isLoading = !0, this._error = null;
    const e = ++this._requestId, i = this._blockPreviewContext;
    try {
      if (!await this.#l(e, i)) return;
      let s = await i.requestQueue.enqueue(
        () => this.callPreviewApi()
      );
      if (this._requestId !== e) return;
      const n = s.documentValuesMissing ? this._blockContext.documentValuesKey : void 0;
      if (n && (i.forgetDocumentValuesKey(n), !await this.#l(e, i) || this._blockContext.documentValuesKey && (s = await i.requestQueue.enqueue(
        () => this.callPreviewApi()
      ), this._requestId !== e)))
        return;
      const { data: l, error: a } = s;
      l != null ? (this._htmlMarkup = Si(l), this._isLoading = !1) : a ? (this._error = zt.isUmbApiError(a) ? a.message : this.localize.term("blockPreview_renderError"), this._isLoading = !1) : this._isLoading = !1;
    } catch (s) {
      if (this._requestId !== e) return;
      this._error = this.localize.term("blockPreview_renderFailed"), this._isLoading = !1, console.error("Block preview error:", s);
    }
  }
  /**
   * Stores the document's unsaved values and puts their key on the block context.
   * @returns {Promise<boolean>} False when a newer render started meanwhile. The key is left alone then,
   * because that render may be queued and still has to send its own.
   */
  async #l(e, i) {
    const s = this._documentValues ? await i.getDocumentValuesKey(
      et(this._documentValues, this._blockContext.culture)
    ) : void 0;
    return this._requestId !== e ? !1 : (this._blockContext.documentValuesKey = s, !0);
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
    const i = e.match(/\/workspace\/document\/edit\/([a-f0-9-]{36})/i);
    return i ? i[1] : "";
  }
  _handlePointerDown(e) {
    this._pointerStartPos = { x: e.clientX, y: e.clientY };
  }
  _handleClick(e) {
    const i = e.composedPath(), s = e.currentTarget ? i.indexOf(e.currentTarget) : -1, n = (s >= 0 ? i.slice(0, s) : i).filter((b) => b instanceof Element), l = n.some((b) => b.hasAttribute("data-block-preview-interactive"));
    if (("pointerType" in e ? e.pointerType : "") !== "") {
      if (!this._pointerStartPos && !l) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
      const b = Math.abs(e.clientX - (this._pointerStartPos?.x ?? e.clientX)), E = Math.abs(e.clientY - (this._pointerStartPos?.y ?? e.clientY));
      if (this._pointerStartPos = null, b > 5 || E > 5) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
    }
    if (this._pointerStartPos = null, it(i)) {
      e.preventDefault(), e.stopPropagation();
      return;
    }
    if (i.filter((b) => b instanceof Element && b.tagName === "A" && b.hasAttribute("data-block-preview-link")).length > 0) {
      e.preventDefault(), e.stopPropagation();
      const b = i.find((E) => E instanceof Element && E.tagName === "A" && E.classList.contains("block-preview-edit"));
      b instanceof Element ? window.history.pushState({}, "", b.getAttribute("href")) : window.history.pushState({}, "", this._blockContext.workspaceEditContentPath);
      return;
    }
    if (!n.some((b) => b.matches("a.block-preview-edit, umb-block-grid-entries")) && l) {
      e.stopPropagation(), Wi(n) || e.preventDefault();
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
                        ></a>` : Rt}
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
q([
  V({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "content");
q([
  V({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "settings");
q([
  V({ attribute: !1 })
], U.prototype, "contentKey");
q([
  V({ attribute: !1 })
], U.prototype, "config");
q([
  V({ attribute: !1 })
], U.prototype, "unpublished");
q([
  V({ attribute: !1 })
], U.prototype, "icon");
q([
  V({ attribute: !1 })
], U.prototype, "label");
q([
  X()
], U.prototype, "_htmlMarkup");
q([
  X()
], U.prototype, "_isLoading");
q([
  X()
], U.prototype, "_error");
q([
  Lt("a.block-preview-edit")
], U.prototype, "_previewAnchor");
const zi = "Block-Preview-Document-Values-Missing";
class oe {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async #t(e) {
    const i = await $(this.#e, e), s = i.response;
    return { ...i, documentValuesMissing: s?.headers.get(zi) === "true" };
  }
  async previewGridBlock(e, i) {
    return await this.#t(R.previewGridBlock({ body: e, query: i }));
  }
  async previewListBlock(e, i) {
    return await this.#t(R.previewListBlock({ body: e, query: i }));
  }
  async previewSingleBlock(e, i) {
    return await this.#t(R.previewSingleBlock({ body: e, query: i }));
  }
  async previewRichTextMarkup(e, i) {
    return await this.#t(R.previewRichTextMarkup({ body: e, query: i }));
  }
  async getGridStylesheets(e) {
    return await $(this.#e, R.getGridStylesheets({ query: e }));
  }
  async getListStylesheets(e) {
    return await $(this.#e, R.getListStylesheets({ query: e }));
  }
  async getSingleBlockStylesheets(e) {
    return await $(this.#e, R.getSingleBlockStylesheets({ query: e }));
  }
  async getRteStylesheets(e) {
    return await $(this.#e, R.getRteStylesheets({ query: e }));
  }
  async storeDocumentValues(e) {
    return await $(this.#e, R.storeDocumentValues({ body: e }), { disableNotifications: !0 });
  }
}
class Gi {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async getSettings() {
    return await $(this.#e, R.getSettings());
  }
}
class ji extends ut {
  #e;
  constructor(e) {
    super(e), this.#e = new Gi(e);
  }
  async getSettings() {
    const e = await this.#e.getSettings();
    if (e && e?.data)
      return e.data;
  }
}
function vt(t, e) {
  for (const i of t ?? [])
    for (const s of i.areas ?? []) {
      if (s.items?.some((l) => l.contentKey === e)) return { parent: i, areaKey: s.key };
      const n = vt(s.items, e);
      if (n) return n;
    }
}
function Hi(t, e) {
  return e ? { ...e.parent, areas: [{ key: e.areaKey, items: [t] }] } : t;
}
function Fi(t, e, i) {
  if (!t) return "";
  const { contentKey: s, settingsKey: n } = t.parent;
  return JSON.stringify([
    t.areaKey,
    s,
    e?.find(({ key: l }) => l === s),
    i?.find(({ key: l }) => l === n)
  ]);
}
const _t = "UMB-BLOCK-GRID-ENTRY", De = "#actions, uui-action-bar", ve = "--block-preview-parent-actions-offset", Xi = 8;
let xe;
const st = /* @__PURE__ */ new WeakSet();
function Ji(t, e, i, s = Xi) {
  const n = t.left + i, l = t.right + i;
  return n < e.right && l > e.left && t.top < e.bottom && t.bottom > e.top ? Math.ceil(l - e.left + s) : 0;
}
function Yi(t, e, i, s) {
  return i >= t.left && i <= t.right + e && s >= t.top && s <= t.bottom;
}
function Qi(t, e) {
  const i = t.indexOf(e);
  for (let s = i - 1; s >= 0; s--) {
    const n = t[s];
    if (n instanceof Element && n.tagName === _t)
      return n;
  }
}
function Zi(t) {
  let e = t.getRootNode();
  for (; e instanceof ShadowRoot; ) {
    if (e.host.tagName === _t)
      return e.host;
    e = e.host.getRootNode();
  }
}
function es(t) {
  st.has(t) || (xe ??= new CSSStyleSheet(), xe.replaceSync(`
        :host { ${ve}: 0px; }
        ${De} { translate: calc(-1 * var(${ve})) 0; }
    `), t.adoptedStyleSheets = [...t.adoptedStyleSheets, xe], st.add(t));
}
class ts {
  #e;
  #t = 0;
  /** Starts watching the block grid entry that renders `host`. */
  attach(e) {
    this.detach();
    const i = Zi(e);
    i?.shadowRoot && (es(i.shadowRoot), i.addEventListener("pointermove", this.#s), i.addEventListener("pointerleave", this.#n), this.#e = i);
  }
  detach() {
    this.#e && (this.#e.removeEventListener("pointermove", this.#s), this.#e.removeEventListener("pointerleave", this.#n), this.#i(0), this.#e = void 0);
  }
  #s = (e) => {
    const i = this.#e, s = i?.shadowRoot?.querySelector(De)?.getBoundingClientRect();
    if (!i || !s || this.#t && Yi(s, this.#t, e.clientX, e.clientY)) return;
    const n = Qi(e.composedPath(), i)?.shadowRoot?.querySelector(De);
    this.#i(n ? Ji(s, n.getBoundingClientRect(), this.#t) : 0);
  };
  #n = () => this.#i(0);
  #i(e) {
    !this.#e || e === this.#t || (this.#t = e, e ? this.#e.style.setProperty(ve, `${e}px`) : this.#e.style.removeProperty(ve));
  }
}
var is = Object.defineProperty, ss = Object.getOwnPropertyDescriptor, wt = (t) => {
  throw TypeError(t);
}, gt = (t, e, i, s) => {
  for (var n = s > 1 ? void 0 : s ? ss(e, i) : e, l = t.length - 1, a; l >= 0; l--)
    (a = t[l]) && (n = (s ? a(e, i, n) : a(n)) || n);
  return s && n && is(e, i, n), n;
}, Re = (t, e, i) => e.has(t) || wt("Cannot " + i), N = (t, e, i) => (Re(t, e, "read from private field"), i ? i.call(t) : e.get(t)), I = (t, e, i) => e.has(t) ? wt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), z = (t, e, i, s) => (Re(t, e, "write to private field"), e.set(t, i), i), W = (t, e, i) => (Re(t, e, "access private method"), i), Q, ue, L, Me, Ct, Z, he, se, _e, G, Et, we;
const ns = "block-grid-preview";
let ne = class extends U {
  constructor() {
    super(), I(this, L), I(this, Q), I(this, ue, new ts()), this._blockContext = {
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
    }, I(this, Z, !1), I(this, he, new Li()), I(this, se), I(this, _e, ""), I(this, G), z(this, Q, new oe(this));
  }
  set blockGridValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockGridValue = e;
  }
  get blockGridValue() {
    return this._blockGridValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await W(this, L, Ct).call(this);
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
    this.consumeContext(Gt, async (t) => {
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
          i,
          s,
          n,
          l,
          a,
          f,
          b
        ]) => {
          const E = this._blockContext.layout?.columnSpan, y = this._blockContext.layout?.rowSpan, x = this._blockContext.layoutAreas;
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = l ?? "", this._blockContext.areas = a, this._blockContext.layout = f, this._blockContext.layoutAreas = b, W(this, L, Me).call(this), !N(this, Z) && this._blockContext.contentUdi && (z(this, Z, !0), await W(this, L, Et).call(this));
          const T = qi(
            { layoutAreas: x, layout: { columnSpan: E, rowSpan: y } },
            { areas: a, layoutAreas: b, layout: f },
            { hasMarkup: !!this._htmlMarkup, managerObserved: N(this, Z) }
          );
          T.kind === "render" ? (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": W(this, L, we).call(this) }
          }, this.renderBlockPreview()) : T.kind === "debounce" && (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": W(this, L, we).call(this) }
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
        culture: this._blockContext.culture,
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
    const i = this._blockContext.areas.find(({ key: s }) => s === e.getAttribute("area-key"));
    i && (e.layoutColumns = i.columnSpan);
  }
};
Ct = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
Z = /* @__PURE__ */ new WeakMap();
he = /* @__PURE__ */ new WeakMap();
se = /* @__PURE__ */ new WeakMap();
_e = /* @__PURE__ */ new WeakMap();
G = /* @__PURE__ */ new WeakMap();
Et = async function() {
  this.consumeContext(jt, (t) => {
    t && this.observe(
      D([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([e, i, s, n, l]) => {
        this._blockContext.blockEditorAlias = l ?? "", z(this, se, vt(s, this._blockContext.contentUdi));
        const a = Fi(N(this, se), e, i), f = a !== N(this, _e);
        z(this, _e, a);
        const b = [e, i, n, l], E = !N(this, G) || b.some((y, x) => y !== N(this, G)[x]);
        z(this, G, b), this.blockGridValue = {
          contentData: e ?? [],
          settingsData: i ?? [],
          expose: n ?? [],
          layout: { "Umbraco.BlockGrid": W(this, L, we).call(this) }
        }, this._blockContext.blockIndex = (e ?? []).findIndex((y) => y.key === this._blockContext.contentUdi), !(!E && !f) && (!this._htmlMarkup && !this._isLoading && this._isConnected ? this.renderBlockPreview() : f && this.scheduleRefresh());
      }
    );
  });
};
we = function() {
  const e = {
    areas: this._blockContext.areas.map((i) => ({
      key: i.key,
      items: this._blockContext.layoutAreas?.find((n) => n.key === i.key)?.items ?? []
    })),
    columnSpan: this._blockContext.layout?.columnSpan ?? 0,
    rowSpan: this._blockContext.layout?.rowSpan ?? 0,
    // A new block renders before its layout entry arrives (#322), so fall back to the
    // entry's own keys: an empty contentKey can't be read as a Guid on the server.
    contentKey: this._blockContext.layout?.contentKey || this._blockContext.contentUdi,
    settingsKey: this._blockContext.layout?.settingsKey || this._blockContext.settingsUdi || void 0
  };
  return [Hi(e, N(this, se))];
};
ne.styles = [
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
gt([
  V({ attribute: !1 })
], ne.prototype, "blockGridValue", 1);
ne = gt([
  Ce(ns)
], ne);
var rs = Object.defineProperty, os = Object.getOwnPropertyDescriptor, St = (t) => {
  throw TypeError(t);
}, Le = (t, e, i, s) => {
  for (var n = s > 1 ? void 0 : s ? os(e, i) : e, l = t.length - 1, a; l >= 0; l--)
    (a = t[l]) && (n = (s ? a(e, i, n) : a(n)) || n);
  return s && n && rs(e, i, n), n;
}, Ie = (t, e, i) => e.has(t) || St("Cannot " + i), Ue = (t, e, i) => (Ie(t, e, "read from private field"), e.get(t)), Pe = (t, e, i) => e.has(t) ? St("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), nt = (t, e, i, s) => (Ie(t, e, "write to private field"), e.set(t, i), i), rt = (t, e, i) => (Ie(t, e, "access private method"), i), ee, de, At, pe, Tt;
const as = "block-list-preview";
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
    this.observePropertyDataset(), await rt(this, de, At).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Ht, (t) => {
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
          i,
          s,
          n,
          l
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = l ?? "", !Ue(this, pe) && this._blockContext.contentUdi && (nt(this, pe, !0), await rt(this, de, Tt).call(this));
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
        culture: this._blockContext.culture,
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
At = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
pe = /* @__PURE__ */ new WeakMap();
Tt = function() {
  this.consumeContext(Ft, (t) => {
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
        i,
        s,
        n,
        l
      ]) => {
        this._blockContext.blockEditorAlias = l ?? "", this.blockListValue = {
          contentData: e?.filter((a) => a.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((a) => a.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.BlockList": s?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockListValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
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
  Ce(as)
], H);
var ls = Object.defineProperty, cs = Object.getOwnPropertyDescriptor, xt = (t) => {
  throw TypeError(t);
}, Ke = (t, e, i, s) => {
  for (var n = s > 1 ? void 0 : s ? cs(e, i) : e, l = t.length - 1, a; l >= 0; l--)
    (a = t[l]) && (n = (s ? a(e, i, n) : a(n)) || n);
  return s && n && ls(e, i, n), n;
}, $e = (t, e, i) => e.has(t) || xt("Cannot " + i), Be = (t, e, i) => ($e(t, e, "read from private field"), e.get(t)), Oe = (t, e, i) => e.has(t) ? xt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), ot = (t, e, i, s) => ($e(t, e, "write to private field"), e.set(t, i), i), at = (t, e, i) => ($e(t, e, "access private method"), i), te, fe, Ut, be, Pt;
const us = "block-single-preview";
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
    }, Oe(this, be, !1), ot(this, te, new oe(this));
  }
  set blockSingleValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockSingleValue = e;
  }
  get blockSingleValue() {
    return this._blockSingleValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await at(this, fe, Ut).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Xt, (t) => {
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
          i,
          s,
          n,
          l
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = l ?? "", Be(this, be) || (ot(this, be, !0), await at(this, fe, Pt).call(this));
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
        culture: this._blockContext.culture,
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
Ut = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
be = /* @__PURE__ */ new WeakMap();
Pt = function() {
  this.consumeContext(Jt, (t) => {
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
        i,
        s,
        n,
        l
      ]) => {
        this._blockContext.blockEditorAlias = l ?? "", this.blockSingleValue = {
          contentData: e?.filter((a) => a.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((a) => a.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.SingleBlock": s?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockSingleValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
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
  Ce(us)
], F);
const hs = [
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
], lt = ["dragstart", "dragenter", "dragover", "drop"];
var ds = Object.defineProperty, ps = Object.getOwnPropertyDescriptor, Bt = (t) => {
  throw TypeError(t);
}, We = (t, e, i, s) => {
  for (var n = s > 1 ? void 0 : s ? ps(e, i) : e, l = t.length - 1, a; l >= 0; l--)
    (a = t[l]) && (n = (s ? a(e, i, n) : a(n)) || n);
  return s && n && ds(e, i, n), n;
}, ze = (t, e, i) => e.has(t) || Bt("Cannot " + i), J = (t, e, i) => (ze(t, e, "read from private field"), i ? i.call(t) : e.get(t)), Y = (t, e, i) => e.has(t) ? Bt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), Ne = (t, e, i, s) => (ze(t, e, "write to private field"), e.set(t, i), i), ct = (t, e, i) => (ze(t, e, "access private method"), i), ie, Ve, ye, Ot, me, ke, Nt;
const fs = "rich-text-preview";
let re = class extends U {
  constructor() {
    super(), Y(this, ye), Y(this, ie), Y(this, Ve, (t) => {
      const e = t.composedPath(), i = e.slice(0, e.indexOf(this)).filter((s) => s instanceof Element);
      i.some((s) => s.hasAttribute("data-block-preview-interactive")) && (lt.includes(t.type) && !i[0].matches("input, textarea") || t instanceof DragEvent && t.dataTransfer?.types.includes("Files") || (t.stopPropagation(), t instanceof KeyboardEvent && t.type === "keydown" && (t.ctrlKey || t.metaKey || t.altKey) && (window.dispatchEvent(new KeyboardEvent("keydown", t)) || t.preventDefault())));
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
    }, Y(this, me, !1), Y(this, ke, !1), Ne(this, ie, new oe(this)), [...hs, ...lt].forEach((t) => this.addEventListener(t, J(this, Ve)));
  }
  set blockRteValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockRteValue = e;
  }
  get blockRteValue() {
    return this._blockRteValue;
  }
  setupContextObservers() {
    this.observePropertyDataset(), this.observeBlockValue(), ct(this, ye, Ot).call(this);
  }
  observeBlockValue() {
    J(this, me) || (Ne(this, me, !0), this.consumeContext(Yt, (t) => {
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
          i,
          s,
          n,
          l
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = l ?? "", !J(this, ke) && this._blockContext.contentUdi && (Ne(this, ke, !0), await ct(this, ye, Nt).call(this));
        }
      );
    }));
  }
  async callPreviewApi() {
    return await J(this, ie).previewRichTextMarkup(
      JSON.stringify(this.blockRteValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
        parentKey: this._blockContext.parentUnique || void 0,
        documentValuesKey: this._blockContext.documentValuesKey,
        contentElementAlias: this._blockContext.contentElementTypeAlias,
        documentTypeUnique: this._blockContext.documentTypeUnique,
        culture: this._blockContext.culture
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await J(this, ie).getRteStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
};
ie = /* @__PURE__ */ new WeakMap();
Ve = /* @__PURE__ */ new WeakMap();
ye = /* @__PURE__ */ new WeakSet();
Ot = function() {
  try {
    this.consumeContext(Zt, (t) => {
      t && (this._workspaceContextResolved = !0, this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        D([t.unique, t.contentTypeUnique]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
me = /* @__PURE__ */ new WeakMap();
ke = /* @__PURE__ */ new WeakMap();
Nt = function() {
  this.consumeContext(Qt, (t) => {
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
        i,
        s,
        n,
        l
      ]) => {
        this._blockContext.blockEditorAlias = l ?? "", this.blockRteValue = {
          contentData: e?.filter((a) => a.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((a) => a.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.RichText": s?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
We([
  X()
], re.prototype, "_blockRteValue", 2);
We([
  V({ attribute: !1 })
], re.prototype, "blockRteValue", 1);
re = We([
  Ce(fs)
], re);
class bs {
  #e;
  #t = 0;
  #s = [];
  constructor(e = 3) {
    this.#e = e;
  }
  /**
   * Enqueue a task to run with concurrency limiting.
   * If fewer than `maxConcurrent` tasks are active, the task runs immediately.
   * Otherwise it waits until a slot is available.
   */
  async enqueue(e) {
    this.#t >= this.#e && await new Promise((i) => {
      this.#s.push(i);
    }), this.#t++;
    try {
      return await e();
    } finally {
      this.#t--, this.#s.length > 0 && this.#s.shift()();
    }
  }
}
const ys = /\\[\s\S]|"[^"\\]*(?:\\[\s\S][^"\\]*)*"|'[^'\\]*(?:\\[\s\S][^'\\]*)*'|\/\*[\s\S]*?\*\/|url\(\s*(?:"([^"\\]*(?:\\[\s\S][^"\\]*)*)"|'([^'\\]*(?:\\[\s\S][^'\\]*)*)'|([^'"()\s\\]+))\s*\)/gi, ms = /^(?:#|[a-z][a-z\d+.-]*:)/i;
function ks(t, e) {
  return t.replace(ys, (i, s, n, l) => {
    const a = s ?? n ?? l;
    if (!a || a.includes("\\") || ms.test(a))
      return i;
    try {
      return `url("${new URL(a, e).href}")`;
    } catch {
      return i;
    }
  });
}
class qe extends ut {
  #e = new bs(3);
  #t = /* @__PURE__ */ new Map();
  /** Shared concurrency-limited queue for preview API requests. */
  get requestQueue() {
    return this.#e;
  }
  // Node key cache used as a fallback when a preview cannot reach its content
  // workspace directly (e.g. when nested inside another block, whose workspace
  // context shadows the document workspace under the shared 'UmbWorkspaceContext'
  // alias).
  #s = new Je("");
  #n = new Je("");
  #i;
  constructor(e) {
    super(e);
    const i = new oe(this);
    this.#i = new Bi(async (s) => (await i.storeDocumentValues(s)).data ?? void 0);
  }
  /**
   * Stores the editor's unsaved document values on the server and returns the key the preview endpoints take.
   * Previews that ask with the same values share one request. Resolves to undefined when nothing was stored,
   * in which case the preview renders the saved values.
   */
  getDocumentValuesKey(e) {
    return this.#i.getKey(e);
  }
  /** Forgets a key the server no longer has. The next `getDocumentValuesKey` stores the values again. */
  forgetDocumentValuesKey(e) {
    this.#i.forget(e);
  }
  getUnique() {
    return this.#s.getValue();
  }
  async setUnique(e) {
    e !== "" && this.#s.setValue(e);
  }
  getDocumentTypeUnique() {
    return this.#n.getValue();
  }
  async setDocumentTypeUnique(e) {
    e !== "" && this.#n.setValue(e);
  }
  getOrCreateStylesheet(e) {
    const i = this.#t.get(e);
    if (i) return i;
    const s = fetch(e).then(async (n) => {
      const l = await n.text(), a = new CSSStyleSheet();
      return a.replaceSync(ks(l, n.url || new URL(e, document.baseURI).href)), a;
    });
    return this.#t.set(e, s), s;
  }
}
const vs = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BlockPreviewContext: qe,
  default: qe
}, Symbol.toStringTag, { value: "Module" })), _s = [
  {
    type: "globalContext",
    alias: "BlockPreview.Context",
    name: "BlockPreview Context",
    js: () => Promise.resolve().then(() => vs)
  }
], ws = _s, gs = [
  {
    type: "localization",
    alias: "BlockPreview.Localization.En",
    name: "BlockPreview English Localization",
    meta: {
      culture: "en"
    },
    js: () => import("./en-BNTuLdKT.js")
  }
], Cs = gs, Ks = async (t, e) => {
  t.consumeContext(Dt, async (i) => {
    if (!i) return;
    const s = i.getOpenApiConfiguration();
    O.setConfig({
      baseUrl: s?.base ?? "",
      auth: s?.token ?? void 0,
      credentials: s?.credentials ?? "same-origin"
    }), O.interceptors.request.use(async (f, b) => {
      const E = await s.token();
      return f.headers.set("Authorization", `Bearer ${E}`), f;
    });
    const l = await new ji(t).getSettings();
    let a = [];
    if (l) {
      if (l.blockGrid.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.GridCustomView",
          name: "BlockPreview Grid Custom View",
          element: ne,
          forBlockEditor: "block-grid"
        };
        l.blockGrid.contentTypes?.length !== 0 && (f.forContentTypeAlias = l.blockGrid.contentTypes), a.push(f);
      }
      if (l.blockList.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.ListCustomView",
          name: "BlockPreview List Custom View",
          element: H,
          forBlockEditor: "block-list"
        };
        l.blockList.contentTypes?.length !== 0 && (f.forContentTypeAlias = l.blockList.contentTypes), a.push(f);
      }
      if (l.singleBlock.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.SingleBlockCustomView",
          name: "BlockPreview Single Block Custom View",
          element: F,
          forBlockEditor: "block-single"
        };
        l.singleBlock.contentTypes?.length !== 0 && (f.forContentTypeAlias = l.singleBlock.contentTypes), a.push(f);
      }
      if (l.richText.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.RichTextCustomView",
          name: "BlockPreview Rich Text Custom View",
          element: re,
          forBlockEditor: "block-rte"
        };
        l.richText.contentTypes?.length !== 0 && (f.forContentTypeAlias = l.richText.contentTypes), a.push(f);
      }
    }
    e.registerMany([
      ...a,
      ...ws,
      ...Cs
    ]), t.provideContext(yt, new qe(t));
  });
};
export {
  Ti as BLOCK_PREVIEW_BEFORE_RENDER_EVENT,
  Ai as BLOCK_PREVIEW_RENDERED_EVENT,
  ne as BlockGridPreviewCustomView,
  H as BlockListPreviewCustomView,
  U as BlockPreviewBaseElement,
  F as BlockSinglePreviewCustomView,
  oe as PreviewDataSource,
  re as RichTextPreviewCustomView,
  Gi as SettingsDataSource,
  ji as SettingsRepository,
  it as isBlockActionNavigation,
  Ks as onInit
};
//# sourceMappingURL=index.js.map
