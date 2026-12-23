import { UMB_AUTH_CONTEXT as Lt } from "@umbraco-cms/backoffice/auth";
import { UmbContextToken as Kt, UmbContextConsumer as It } from "@umbraco-cms/backoffice/context-api";
import { DOMPurify as $t } from "@umbraco-cms/backoffice/external/dompurify";
import { nothing as Wt, html as ae, ifDefined as Qe, css as we, property as R, state as X, query as zt, customElement as Ce } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_MANAGER_CONTEXT as Gt, UMB_BLOCK_WORKSPACE_CONTEXT as Ze } from "@umbraco-cms/backoffice/block";
import { UMB_PARENT_ENTITY_CONTEXT as jt } from "@umbraco-cms/backoffice/entity";
import { UmbLitElement as Ht } from "@umbraco-cms/backoffice/lit-element";
import { UMB_PROPERTY_DATASET_CONTEXT as Ft } from "@umbraco-cms/backoffice/property";
import { UmbApiError as Xt, tryExecute as $ } from "@umbraco-cms/backoffice/resources";
import { observeMultiple as O, UmbStringState as et } from "@umbraco-cms/backoffice/observable-api";
import { UmbControllerBase as yt } from "@umbraco-cms/backoffice/class-api";
import { UMB_BLOCK_GRID_ENTRY_CONTEXT as Jt, UMB_BLOCK_GRID_MANAGER_CONTEXT as Yt } from "@umbraco-cms/backoffice/block-grid";
import { UMB_CONTENT_WORKSPACE_CONTEXT as j } from "@umbraco-cms/backoffice/content";
import { UMB_BLOCK_LIST_ENTRY_CONTEXT as Qt, UMB_BLOCK_LIST_MANAGER_CONTEXT as Zt } from "@umbraco-cms/backoffice/block-list";
import { UMB_BLOCK_SINGLE_ENTRY_CONTEXT as es, UMB_BLOCK_SINGLE_MANAGER_CONTEXT as ts } from "@umbraco-cms/backoffice/block-single";
import { UMB_BLOCK_RTE_ENTRY_CONTEXT as ss, UMB_BLOCK_RTE_MANAGER_CONTEXT as is } from "@umbraco-cms/backoffice/block-rte";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as ns } from "@umbraco-cms/backoffice/document";
const rs = {
  bodySerializer: (t) => JSON.stringify(t, (e, s) => typeof s == "bigint" ? s.toString() : s)
};
function os({
  onRequest: t,
  onSseError: e,
  onSseEvent: s,
  responseTransformer: i,
  responseValidator: n,
  sseDefaultRetryDelay: a,
  sseMaxRetryAttempts: r,
  sseMaxRetryDelay: b,
  sseSleepFn: f,
  url: x,
  ...S
}) {
  let E;
  const A = f ?? ((h) => new Promise((_) => setTimeout(_, h)));
  return { stream: async function* () {
    let h = a ?? 3e3, _ = 0;
    const C = S.signal ?? new AbortController().signal;
    for (; !C.aborted; ) {
      _++;
      const g = S.headers instanceof Headers ? S.headers : new Headers(S.headers);
      E !== void 0 && g.set("Last-Event-ID", E);
      try {
        const u = {
          redirect: "follow",
          ...S,
          body: S.serializedBody,
          headers: g,
          signal: C
        };
        let p = new Request(x, u);
        t && (p = await t(x, u));
        const o = await (S.fetch ?? globalThis.fetch)(p);
        if (!o.ok) throw new Error(`SSE failed: ${o.status} ${o.statusText}`);
        if (!o.body) throw new Error("No body in SSE response");
        const d = o.body.pipeThrough(new TextDecoderStream()).getReader();
        let c = "";
        const y = () => {
          try {
            d.cancel();
          } catch {
          }
        };
        C.addEventListener("abort", y);
        try {
          for (; ; ) {
            const { done: k, value: w } = await d.read();
            if (k) break;
            c += w, c = c.replace(/\r\n?/g, `
`);
            const T = c.split(`

`);
            c = T.pop() ?? "";
            for (const B of T) {
              const oe = B.split(`
`), P = [];
              let Xe;
              for (const M of oe)
                if (M.startsWith("data:"))
                  P.push(M.replace(/^data:\s*/, ""));
                else if (M.startsWith("event:"))
                  Xe = M.replace(/^event:\s*/, "");
                else if (M.startsWith("id:"))
                  E = M.replace(/^id:\s*/, "");
                else if (M.startsWith("retry:")) {
                  const Ye = Number.parseInt(M.replace(/^retry:\s*/, ""), 10);
                  Number.isNaN(Ye) || (h = Ye);
                }
              let I, Je = !1;
              if (P.length) {
                const M = P.join(`
`);
                try {
                  I = JSON.parse(M), Je = !0;
                } catch {
                  I = M;
                }
              }
              Je && (n && await n(I), i && (I = await i(I))), s?.({
                data: I,
                event: Xe,
                id: E,
                retry: h
              }), P.length && (yield I);
            }
          }
        } finally {
          C.removeEventListener("abort", y), d.releaseLock();
        }
        break;
      } catch (u) {
        if (e?.(u), r !== void 0 && _ >= r)
          break;
        const p = Math.min(h * 2 ** (_ - 1), b ?? 3e4);
        await A(p);
      }
    }
  }() };
}
const as = (t) => {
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
}, ls = (t) => {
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
}, cs = (t) => {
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
}, bt = ({
  allowReserved: t,
  explode: e,
  name: s,
  style: i,
  value: n
}) => {
  if (!e) {
    const b = (t ? n : n.map((f) => encodeURIComponent(f))).join(ls(i));
    switch (i) {
      case "label":
        return `.${b}`;
      case "matrix":
        return `;${s}=${b}`;
      case "simple":
        return b;
      default:
        return `${s}=${b}`;
    }
  }
  const a = as(i), r = n.map((b) => i === "label" || i === "simple" ? t ? b : encodeURIComponent(b) : ge({
    allowReserved: t,
    name: s,
    value: b
  })).join(a);
  return i === "label" || i === "matrix" ? a + r : r;
}, ge = ({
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
}, mt = ({
  allowReserved: t,
  explode: e,
  name: s,
  style: i,
  value: n,
  valueOnly: a
}) => {
  if (n instanceof Date)
    return a ? n.toISOString() : `${s}=${n.toISOString()}`;
  if (i !== "deepObject" && !e) {
    let f = [];
    Object.entries(n).forEach(([S, E]) => {
      f = [...f, S, t ? E : encodeURIComponent(E)];
    });
    const x = f.join(",");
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
  const r = cs(i), b = Object.entries(n).map(
    ([f, x]) => ge({
      allowReserved: t,
      name: i === "deepObject" ? `${s}[${f}]` : f,
      value: x
    })
  ).join(r);
  return i === "label" || i === "matrix" ? r + b : b;
}, us = /\{[^{}]+\}/g, hs = ({ path: t, url: e }) => {
  let s = e;
  const i = e.match(us);
  if (i)
    for (const n of i) {
      let a = !1, r = n.substring(1, n.length - 1), b = "simple";
      r.endsWith("*") && (a = !0, r = r.substring(0, r.length - 1)), r.startsWith(".") ? (r = r.substring(1), b = "label") : r.startsWith(";") && (r = r.substring(1), b = "matrix");
      const f = t[r];
      if (f == null)
        continue;
      if (Array.isArray(f)) {
        s = s.replace(n, bt({ explode: a, name: r, style: b, value: f }));
        continue;
      }
      if (typeof f == "object") {
        s = s.replace(
          n,
          mt({
            explode: a,
            name: r,
            style: b,
            value: f,
            valueOnly: !0
          })
        );
        continue;
      }
      if (b === "matrix") {
        s = s.replace(
          n,
          `;${ge({
            name: r,
            value: f
          })}`
        );
        continue;
      }
      const x = encodeURIComponent(
        b === "label" ? `.${f}` : f
      );
      s = s.replace(n, x);
    }
  return s;
}, ds = ({
  baseUrl: t,
  path: e,
  query: s,
  querySerializer: i,
  url: n
}) => {
  const a = n.startsWith("/") ? n : `/${n}`;
  let r = (t ?? "") + a;
  e && (r = hs({ path: e, url: r }));
  let b = s ? i(s) : "";
  return b.startsWith("?") && (b = b.substring(1)), b && (r += `?${b}`), r;
};
function tt(t) {
  const e = t.body !== void 0;
  if (e && t.bodySerializer)
    return "serializedBody" in t ? t.serializedBody !== void 0 && t.serializedBody !== "" ? t.serializedBody : null : t.body !== "" ? t.body : null;
  if (e)
    return t.body;
}
const ps = async (t, e) => {
  const s = typeof e == "function" ? await e(t) : e;
  if (s)
    return t.scheme === "bearer" ? `Bearer ${s}` : t.scheme === "basic" ? `Basic ${btoa(s)}` : s;
}, kt = ({
  parameters: t = {},
  ...e
} = {}) => (i) => {
  const n = [];
  if (i && typeof i == "object")
    for (const a in i) {
      const r = i[a];
      if (r == null)
        continue;
      const b = t[a] || e;
      if (Array.isArray(r)) {
        const f = bt({
          allowReserved: b.allowReserved,
          explode: !0,
          name: a,
          style: "form",
          value: r,
          ...b.array
        });
        f && n.push(f);
      } else if (typeof r == "object") {
        const f = mt({
          allowReserved: b.allowReserved,
          explode: !0,
          name: a,
          style: "deepObject",
          value: r,
          ...b.object
        });
        f && n.push(f);
      } else {
        const f = ge({
          allowReserved: b.allowReserved,
          name: a,
          value: r
        });
        f && n.push(f);
      }
    }
  return n.join("&");
}, fs = (t) => {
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
}, ys = (t, e) => e ? !!(t.headers.has(e) || t.query?.[e] || t.headers.get("Cookie")?.includes(`${e}=`)) : !1;
async function bs(t) {
  for (const e of t.security ?? []) {
    if (ys(t, e.name))
      continue;
    const s = await ps(e, t.auth);
    if (!s)
      continue;
    const i = e.name ?? "Authorization";
    switch (e.in) {
      case "query":
        t.query || (t.query = {}), t.query[i] = s;
        break;
      case "cookie":
        t.headers.append("Cookie", `${i}=${s}`);
        break;
      case "header":
      default:
        t.headers.set(i, s);
        break;
    }
  }
}
const st = (t) => ds({
  baseUrl: t.baseUrl,
  path: t.path,
  query: t.query,
  querySerializer: typeof t.querySerializer == "function" ? t.querySerializer : kt(t.querySerializer),
  url: t.url
}), it = (t, e) => {
  const s = { ...t, ...e };
  return s.baseUrl?.endsWith("/") && (s.baseUrl = s.baseUrl.substring(0, s.baseUrl.length - 1)), s.headers = vt(t.headers, e.headers), s;
}, ms = (t) => {
  const e = [];
  return t.forEach((s, i) => {
    e.push([i, s]);
  }), e;
}, vt = (...t) => {
  const e = new Headers();
  for (const s of t) {
    if (!s)
      continue;
    const i = s instanceof Headers ? ms(s) : Object.entries(s);
    for (const [n, a] of i)
      if (a === null)
        e.delete(n);
      else if (Array.isArray(a))
        for (const r of a)
          e.append(n, r);
      else a !== void 0 && e.set(
        n,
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
const ks = () => ({
  error: new Ae(),
  request: new Ae(),
  response: new Ae()
}), vs = kt({
  allowReserved: !1,
  array: {
    explode: !0,
    style: "form"
  },
  object: {
    explode: !0,
    style: "deepObject"
  }
}), _s = {
  "Content-Type": "application/json"
}, _t = (t = {}) => ({
  ...rs,
  headers: _s,
  parseAs: "auto",
  querySerializer: vs,
  ...t
}), ws = (t = {}) => {
  let e = it(_t(), t);
  const s = () => ({ ...e }), i = (S) => (e = it(e, S), s()), n = ks(), a = async (S) => {
    const E = {
      ...e,
      ...S,
      fetch: S.fetch ?? e.fetch ?? globalThis.fetch,
      headers: vt(e.headers, S.headers),
      serializedBody: void 0
    };
    E.security && await bs(E), E.requestValidator && await E.requestValidator(E), E.body !== void 0 && E.bodySerializer && (E.serializedBody = E.bodySerializer(E.body)), (E.body === void 0 || E.serializedBody === "") && E.headers.delete("Content-Type");
    const A = E, m = st(A);
    return { opts: A, url: m };
  }, r = async (S) => {
    const E = S.throwOnError ?? e.throwOnError, A = S.responseStyle ?? e.responseStyle;
    let m, v;
    try {
      const { opts: h, url: _ } = await a(S), C = {
        redirect: "follow",
        ...h,
        body: tt(h)
      };
      m = new Request(_, C);
      for (const o of n.request.fns)
        o && (m = await o(m, h));
      const g = h.fetch;
      v = await g(m);
      for (const o of n.response.fns)
        o && (v = await o(v, m, h));
      const u = {
        request: m,
        response: v
      };
      if (v.ok) {
        const o = (h.parseAs === "auto" ? fs(v.headers.get("Content-Type")) : h.parseAs) ?? "json";
        if (v.status === 204 || v.headers.get("Content-Length") === "0") {
          let c;
          switch (o) {
            case "arrayBuffer":
            case "blob":
            case "text":
              c = await v[o]();
              break;
            case "formData":
              c = new FormData();
              break;
            case "stream":
              c = v.body;
              break;
            case "json":
            default:
              c = {};
              break;
          }
          return h.responseStyle === "data" ? c : {
            data: c,
            ...u
          };
        }
        let d;
        switch (o) {
          case "arrayBuffer":
          case "blob":
          case "formData":
          case "text":
            d = await v[o]();
            break;
          case "json": {
            const c = await v.text();
            d = c ? JSON.parse(c) : {};
            break;
          }
          case "stream":
            return h.responseStyle === "data" ? v.body : {
              data: v.body,
              ...u
            };
        }
        return o === "json" && (h.responseValidator && await h.responseValidator(d), h.responseTransformer && (d = await h.responseTransformer(d))), h.responseStyle === "data" ? d : {
          data: d,
          ...u
        };
      }
      const p = await v.text();
      let l;
      try {
        l = JSON.parse(p);
      } catch {
      }
      throw l ?? p;
    } catch (h) {
      let _ = h;
      for (const C of n.error.fns)
        C && (_ = await C(_, v, m, S));
      if (_ = _ || {}, E)
        throw _;
      return A === "data" ? void 0 : {
        error: _,
        request: m,
        response: v
      };
    }
  }, b = (S) => (E) => r({ ...E, method: S }), f = (S) => async (E) => {
    const { opts: A, url: m } = await a(E);
    return os({
      ...A,
      body: A.body,
      method: S,
      onRequest: async (v, h) => {
        let _ = new Request(v, h);
        for (const C of n.request.fns)
          C && (_ = await C(_, A));
        return _;
      },
      serializedBody: tt(A),
      url: m
    });
  };
  return {
    buildUrl: (S) => st({ ...e, ...S }),
    connect: b("CONNECT"),
    delete: b("DELETE"),
    get: b("GET"),
    getConfig: s,
    head: b("HEAD"),
    interceptors: n,
    options: b("OPTIONS"),
    patch: b("PATCH"),
    post: b("POST"),
    put: b("PUT"),
    request: r,
    setConfig: i,
    sse: {
      connect: f("CONNECT"),
      delete: f("DELETE"),
      get: f("GET"),
      head: f("HEAD"),
      options: f("OPTIONS"),
      patch: f("PATCH"),
      post: f("POST"),
      put: f("PUT"),
      trace: f("TRACE")
    },
    trace: b("TRACE")
  };
}, D = ws(_t({ baseUrl: "http://localhost:26294/", throwOnError: !0 }));
class q {
  static storeDocumentValues(e) {
    return (e.client ?? D).post({
      url: "/umbraco/block-preview/api/v1/preview/document-values",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  static previewGridBlock(e) {
    return (e.client ?? D).post({
      url: "/umbraco/block-preview/api/v1/preview/grid",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  static getGridStylesheets(e) {
    return (e?.client ?? D).get({ url: "/umbraco/block-preview/api/v1/preview/grid/stylesheets", ...e });
  }
  static previewListBlock(e) {
    return (e.client ?? D).post({
      url: "/umbraco/block-preview/api/v1/preview/list",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  static getListStylesheets(e) {
    return (e?.client ?? D).get({ url: "/umbraco/block-preview/api/v1/preview/list/stylesheets", ...e });
  }
  static previewRichTextMarkup(e) {
    return (e.client ?? D).post({
      url: "/umbraco/block-preview/api/v1/preview/rte",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  static getRteStylesheets(e) {
    return (e?.client ?? D).get({ url: "/umbraco/block-preview/api/v1/preview/rte/stylesheets", ...e });
  }
  static previewSingleBlock(e) {
    return (e.client ?? D).post({
      url: "/umbraco/block-preview/api/v1/preview/single",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e.headers
      }
    });
  }
  static getSingleBlockStylesheets(e) {
    return (e?.client ?? D).get({ url: "/umbraco/block-preview/api/v1/preview/single/stylesheets", ...e });
  }
  static getSettings(e) {
    return (e?.client ?? D).get({ url: "/umbraco/block-preview/api/v1/settings", ...e });
  }
}
const wt = new Kt("BlockPreviewContext"), Cs = "javascript:;", gs = "umb-", Es = ["umb-block-grid-areas-container", "umb-block-grid-entries"], nt = ["allow-scripts", "allow-popups", "allow-presentation"], Ss = ["allow-same-origin", "allow-popups-to-escape-sandbox"], Ts = [
  "https://www.youtube.com/embed/",
  "https://www.youtube-nocookie.com/embed/",
  "https://player.vimeo.com/video/",
  "https://www.google.com/maps/embed?",
  "https://www.google.com/maps/embed/"
], Ee = $t(window);
Ee.addHook("uponSanitizeAttribute", (t, e) => {
  t.nodeName === "A" && e.attrName === "href" && e.attrValue === Cs && (e.forceKeepAttr = !0);
});
Ee.addHook("beforeSanitizeElements", (t) => {
  if (t instanceof HTMLStyleElement && t.textContent) {
    const e = t.textContent.replace(/<(?=\d)/g, "< ").replace(/<(?=[/\w!])/g, "\\3C ");
    e !== t.textContent && (t.textContent = e);
  }
});
Ee.addHook("afterSanitizeAttributes", (t) => {
  const e = t;
  if (t.nodeName.toLowerCase() === "use") {
    for (const n of ["href", "xlink:href"])
      e.hasAttribute(n) && !As(e.getAttribute(n)) && e.removeAttribute(n);
    return;
  }
  if (t.nodeName !== "IFRAME") return;
  const s = xs(e.getAttribute("src")) ? [...nt, ...Ss] : nt, i = e.getAttribute("sandbox")?.toLowerCase().split(/\s+/);
  e.setAttribute("sandbox", s.filter((n) => !i || i.includes(n)).join(" "));
});
function As(t) {
  try {
    return new URL(t, window.location.href).origin === window.location.origin;
  } catch {
    return !1;
  }
}
function xs(t) {
  if (!t) return !1;
  try {
    const { href: e } = new URL(t, window.location.href);
    return Ts.some((s) => e.startsWith(s));
  } catch {
    return !1;
  }
}
function Us(t) {
  return t && Ee.sanitize(t, {
    // Keep leading <style> elements, which DOMPurify would otherwise drop with the <head>.
    FORCE_BODY: !0,
    ADD_TAGS: ["iframe", "link", "use"],
    ADD_ATTR: ["allow", "allowfullscreen", "area-key", "part", "slot", "frameborder", "loading", "referrerpolicy", "sandbox", "scrolling", "target"],
    // Let web components in block views through, but never the back office's own elements.
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: (e) => {
        const s = e.toLowerCase();
        return !s.startsWith(gs) || Es.includes(s);
      },
      attributeNameCheck: (e) => !/^on/i.test(e),
      allowCustomizedBuiltInElements: !1
    }
  });
}
const Ps = "blockpreview:rendered", Bs = "blockpreview:beforerender";
function Ct(t, e, s) {
  const i = new CustomEvent(t, {
    bubbles: !0,
    composed: !0,
    detail: s
  });
  return e.dispatchEvent(i), i;
}
function xe(t, e) {
  return Ct(Ps, t, e);
}
function le(t, e) {
  return Ct(Bs, t, e);
}
function Os(t, e, s) {
  if (!t) return t;
  const i = s.filter((n) => n.contentKey === e);
  return i.some((n) => !n.culture || n.culture === t) ? t : i.find((n) => n.culture)?.culture ?? t;
}
const Ns = "00000000-0000-0000-0000-000000000000";
function Se(t, e) {
  return t?.key && t.key !== Ns ? t.key : e;
}
function Ke(t, e) {
  return e ? (t ?? []).filter((s) => Se(s, s.contentKey) === e) : [];
}
function Ie(t, e, s) {
  const i = (r) => Se(r, r.contentKey) === s, n = (r) => i(r) || !s && r.contentKey === e, a = (r) => {
    const b = r ?? [], f = b.findIndex(n);
    if (f >= 0) return f;
    for (const x of b)
      for (const S of x.areas ?? []) {
        const E = a(S.items);
        if (E >= 0) return E;
      }
    return -1;
  };
  return Math.max(a(t), 0);
}
const Ms = [
  "Umbraco.BlockGrid",
  "Umbraco.BlockList",
  "Umbraco.SingleBlock",
  "Umbraco.RichText"
];
function rt(t, e) {
  if (!t.documentTypeKey || !t.values)
    return;
  const s = (i) => !i || !!e && i.toLowerCase() === e.toLowerCase();
  return {
    documentTypeKey: t.documentTypeKey,
    names: (t.variants ?? []).filter((i) => !i.segment && s(i.culture)).map((i) => ({ culture: i.culture ?? null, name: i.name })),
    values: t.values.filter((i) => !i.segment && s(i.culture)).filter((i) => !Ms.includes(i.editorAlias ?? "")).map((i) => ({
      alias: i.alias,
      culture: i.culture ?? null,
      segment: i.segment ?? null,
      value: i.value
    }))
  };
}
const Ds = 2 * 1024 * 1024, Rs = 4;
class Vs {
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
    if (new Blob([JSON.stringify(s)]).size > Ds)
      return Promise.resolve(void 0);
    const n = {
      promise: this.store(s).catch(() => {
      }).then((a) => (n.key = a || void 0, !n.key && this.#e.get(s) === n && this.#e.delete(s), n.key))
    };
    return this.#e.set(s, n), this.#e.size > Rs && this.#e.delete(this.#e.keys().next().value), n.promise;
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
var qs = (function() {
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
      shouldPreserve: (m) => m.getAttribute("im-preserve") === "true",
      shouldReAppend: (m) => m.getAttribute("im-re-append") === "true",
      shouldRemove: t,
      afterHeadMorphed: t
    },
    restoreFocus: !0
  };
  function s(m, v, h = {}) {
    const _ = S(m), C = E(v), g = x(_, C, h);
    return b(
      g,
      _,
      C,
      /** @param {MorphContext} ctx */
      (u) => {
        const p = n(u, () => u.morphStyle === "innerHTML" ? (a(u, _, C), Array.from(_.childNodes)) : i(u, _, C));
        return u.pantry.remove(), p;
      }
    );
  }
  function i(m, v, h) {
    const _ = E(v);
    return a(
      m,
      _,
      h,
      // these two optional params are the secret sauce
      v,
      // start point for iteration
      v.nextSibling
      // end point for iteration
    ), Array.from(_.childNodes);
  }
  function n(m, v) {
    if (!m.config.restoreFocus) return v();
    let h = (
      /** @type {HTMLInputElement|HTMLTextAreaElement|null} */
      m.doc.activeElement
    );
    if (!(A.inputElement(h) || A.textAreaElement(h)))
      return v();
    const { id: _, selectionStart: C, selectionEnd: g } = h, u = v();
    if (_ && _ !== m.doc.activeElement?.getAttribute("id") && (h = m.target.querySelector(
      `[id="${CSS.escape(_)}"]`
    ), h?.focus()), h && !h.selectionEnd && g)
      try {
        h.setSelectionRange(C, g);
      } catch {
      }
    return u;
  }
  const a = /* @__PURE__ */ (function() {
    function m(l, o, d, c = null, y = null) {
      A.templateElement(o) && A.templateElement(d) && (o = o.content, d = d.content), c ||= o.firstChild;
      for (const k of d.childNodes) {
        if (c && c != y) {
          const T = h(
            l,
            k,
            c,
            y
          );
          if (T) {
            T !== c && C(l, c, T), r(T, k, l), c = T.nextSibling;
            continue;
          }
        }
        if (A.element(k)) {
          const T = (
            /** @type {String} */
            k.getAttribute("id")
          );
          if (l.persistentIds.has(T)) {
            const B = g(
              o,
              T,
              c,
              l
            );
            r(B, k, l), c = B.nextSibling;
            continue;
          }
        }
        const w = v(
          o,
          k,
          c,
          l
        );
        w && (c = w.nextSibling);
      }
      for (; c && c != y; ) {
        const k = c;
        c = c.nextSibling, _(l, k);
      }
    }
    function v(l, o, d, c) {
      if (c.callbacks.beforeNodeAdded(o) === !1) return null;
      if (c.idMap.has(o)) {
        const y = c.doc.createElementNS(
          /** @type {Element} */
          o.namespaceURI,
          /** @type {Element} */
          o.localName
        );
        return l.insertBefore(y, d), r(y, o, c), c.callbacks.afterNodeAdded(y), y;
      } else {
        const y = c.doc.importNode(o, !0);
        return l.insertBefore(y, d), c.callbacks.afterNodeAdded(y), y;
      }
    }
    const h = /* @__PURE__ */ (function() {
      function l(c, y, k, w) {
        let T = null, B = y.nextSibling, oe = 0, P = k;
        for (; P && P != w; ) {
          if (d(P, y)) {
            if (o(c, P, y))
              return P;
            T === null && (c.idMap.has(P) || (T = P));
          }
          if (T === null && B && d(P, B) && (oe++, B = B.nextSibling, oe >= 2 && (T = void 0)), c.activeElementAndParents.includes(P)) break;
          P = P.nextSibling;
        }
        return T || null;
      }
      function o(c, y, k) {
        let w = c.idMap.get(y), T = c.idMap.get(k);
        if (!T || !w) return !1;
        for (const B of w)
          if (T.has(B))
            return !0;
        return !1;
      }
      function d(c, y) {
        const k = (
          /** @type {Element} */
          c
        ), w = (
          /** @type {Element} */
          y
        );
        return k.nodeType === w.nodeType && k.tagName === w.tagName && // If oldElt has an `id` with possible state and it doesn't match newElt.id then avoid morphing.
        // We'll still match an anonymous node with an IDed newElt, though, because if it got this far,
        // its not persistent, and new nodes can't have any hidden state.
        // We can't use .id because of form input shadowing, and we can't count on .getAttribute's presence because it could be a document-fragment
        (!k.getAttribute?.("id") || k.getAttribute?.("id") === w.getAttribute?.("id"));
      }
      return l;
    })();
    function _(l, o) {
      if (o !== l.pantry)
        if (l.idMap.has(o))
          p(l.pantry, o, null);
        else {
          if (l.callbacks.beforeNodeRemoved(o) === !1) return;
          o.parentNode?.removeChild(o), l.callbacks.afterNodeRemoved(o);
        }
    }
    function C(l, o, d) {
      let c = o;
      for (; c && c !== d; ) {
        let y = (
          /** @type {Node} */
          c
        );
        c = c.nextSibling, _(l, y);
      }
      return c;
    }
    function g(l, o, d, c) {
      const y = `[id="${CSS.escape(o)}"]`, k = (
        /** @type {Element} - will always be found */
        // ctx.target.id unsafe because of form input shadowing
        // ctx.target could be a document fragment which doesn't have `getAttribute`
        c.target.getAttribute?.("id") === o && c.target || c.target.querySelector(y) || c.pantry.querySelector(y)
      );
      return u(k, c), p(l, k, d), k;
    }
    function u(l, o) {
      const d = (
        /** @type {String} */
        l.getAttribute("id")
      );
      for (; l = l.parentNode; ) {
        let c = o.idMap.get(l);
        c && (c.delete(d), c.size || o.idMap.delete(l));
      }
    }
    function p(l, o, d) {
      if (l.moveBefore)
        try {
          l.moveBefore(o, d);
        } catch {
          l.insertBefore(o, d);
        }
      else
        l.insertBefore(o, d);
    }
    return m;
  })(), r = /* @__PURE__ */ (function() {
    function m(u, p, l) {
      return l.ignoreActive && u === l.doc.activeElement ? null : (l.callbacks.beforeNodeMorphed(u, p) === !1 || (A.headElement(u) && l.head.style === "none" || (A.headElement(u) && l.head.style !== "morph" ? f(
        u,
        /** @type {HTMLHeadElement} */
        p,
        l
      ) : (v(u, p, l), g(u, l) || a(l, u, p))), l.callbacks.afterNodeMorphed(u, p)), u);
    }
    function v(u, p, l) {
      let o = p.nodeType;
      if (o === 1) {
        const d = (
          /** @type {Element} */
          u
        ), c = (
          /** @type {Element} */
          p
        ), y = d.attributes, k = c.attributes;
        for (const w of k)
          d.getAttribute(w.name) !== w.value && (C(w.name, d, "update", l) || d.setAttributeNode(
            /** @type {Attr} */
            w.cloneNode()
          ));
        for (let w = y.length - 1; 0 <= w; w--) {
          const T = y[w];
          if (T && !c.hasAttribute(T.name)) {
            if (C(T.name, d, "remove", l))
              continue;
            d.removeAttribute(T.name);
          }
        }
        g(d, l) || h(d, c, l);
      }
      (o === 8 || o === 3) && u.nodeValue !== p.nodeValue && (u.nodeValue = p.nodeValue);
    }
    function h(u, p, l) {
      if (A.inputElement(u) && A.inputElement(p) && p.type !== "file") {
        let o = p.value, d = u.value;
        _(u, p, "checked", l), _(u, p, "disabled", l), p.hasAttribute("value") ? d !== o && (C("value", u, "update", l) || (u.setAttribute("value", o), u.value = o)) : C("value", u, "remove", l) || (u.value = "", u.removeAttribute("value"));
      } else if (A.optionElement(u) && A.optionElement(p))
        _(u, p, "selected", l);
      else if (A.textAreaElement(u) && A.textAreaElement(p)) {
        let o = p.value, d = u.value;
        if (C("value", u, "update", l))
          return;
        o !== d && (u.value = o), u.firstChild && u.firstChild.nodeValue !== o && (u.firstChild.nodeValue = o);
      }
    }
    function _(u, p, l, o) {
      const d = p[l], c = u[l];
      if (d !== c) {
        const y = C(
          l,
          u,
          "update",
          o
        );
        y || (u[l] = p[l]), d ? y || u.setAttribute(l, "") : C(l, u, "remove", o) || u.removeAttribute(l);
      }
    }
    function C(u, p, l, o) {
      return u === "value" && o.ignoreActiveValue && p === o.doc.activeElement ? !0 : o.callbacks.beforeAttributeUpdated(u, p, l) === !1;
    }
    function g(u, p) {
      return !!p.ignoreActiveValue && u === p.doc.activeElement && u !== p.doc.body;
    }
    return m;
  })();
  function b(m, v, h, _) {
    if (m.head.block && m.head.style !== "none") {
      const C = v.querySelector("head"), g = h.querySelector("head");
      if (C && g) {
        const u = f(C, g, m);
        return Promise.all(u).then(() => {
          const p = Object.assign(m, {
            head: {
              block: !1,
              style: "none"
            }
          });
          return _(p);
        });
      }
    }
    return _(m);
  }
  function f(m, v, h) {
    let _ = [], C = [], g = [], u = [], p = /* @__PURE__ */ new Map();
    for (const o of v.children)
      p.set(o.outerHTML, o);
    for (const o of m.children) {
      let d = p.has(o.outerHTML), c = h.head.shouldReAppend(o), y = h.head.shouldPreserve(o);
      d || y ? c ? C.push(o) : (p.delete(o.outerHTML), g.push(o)) : h.head.style === "append" ? c && (C.push(o), u.push(o)) : h.head.shouldRemove(o) !== !1 && C.push(o);
    }
    u.push(...p.values());
    let l = [];
    for (const o of u) {
      let d = (
        /** @type {ChildNode} */
        h.doc.createRange().createContextualFragment(o.outerHTML).firstChild
      );
      if (h.callbacks.beforeNodeAdded(d) !== !1) {
        if ("href" in d && d.href || "src" in d && d.src) {
          let c, y = new Promise(function(k) {
            c = k;
          });
          d.addEventListener("load", function() {
            c();
          }), l.push(y);
        }
        m.appendChild(d), h.callbacks.afterNodeAdded(d), _.push(d);
      }
    }
    for (const o of C)
      h.callbacks.beforeNodeRemoved(o) !== !1 && (m.removeChild(o), h.callbacks.afterNodeRemoved(o));
    return h.head.afterHeadMorphed(m, {
      added: _,
      kept: g,
      removed: C
    }), l;
  }
  const x = /* @__PURE__ */ (function() {
    function m(l, o, d) {
      const { persistentIds: c, idMap: y } = u(l, o), k = v(d), w = k.morphStyle || "outerHTML";
      if (!["innerHTML", "outerHTML"].includes(w))
        throw `Do not understand how to morph style ${w}`;
      if (w === "innerHTML" && !l.append)
        throw `Cannot morph the innerHTML of a ${l.nodeName} node, as it cannot have children`;
      const T = k.head.style || "merge";
      if (!["merge", "append", "morph", "none"].includes(T))
        throw `Do not understand how to morph head style ${T}`;
      const B = l.ownerDocument;
      return {
        target: l,
        newContent: o,
        doc: B,
        config: k,
        morphStyle: w,
        ignoreActive: k.ignoreActive,
        ignoreActiveValue: k.ignoreActiveValue,
        restoreFocus: k.restoreFocus,
        idMap: y,
        persistentIds: c,
        pantry: h(B),
        activeElementAndParents: _(l, B),
        callbacks: k.callbacks,
        head: k.head
      };
    }
    function v(l) {
      let o = Object.assign({}, e);
      return Object.assign(o, l), o.callbacks = Object.assign(
        {},
        e.callbacks,
        l.callbacks
      ), o.head = Object.assign({}, e.head, l.head), o;
    }
    function h(l) {
      const o = l.createElement("div");
      return o.hidden = !0, l.documentElement.append(o), o;
    }
    function _(l, o) {
      let d = [], c = o.activeElement;
      if (c?.tagName !== "BODY" && l.contains(c))
        for (; c && (d.push(c), c !== l); )
          c = c.parentElement;
      return d;
    }
    function C(l) {
      let o = [];
      const d = (
        /** @type {Partial<Element>} */
        l
      );
      for (const y of d.querySelectorAll?.("[id]") ?? []) {
        const k = y.getAttribute("id");
        k && o.push({ elt: y, id: k });
      }
      const c = d.getAttribute?.("id");
      return c && o.push({ elt: (
        /** @type {Element} */
        l
      ), id: c }), o;
    }
    function g(l, o, d, c) {
      for (const { elt: y, id: k } of c)
        if (o.has(k)) {
          let w = y;
          for (; w; ) {
            let T = l.get(w);
            if (T == null && (T = /* @__PURE__ */ new Set(), l.set(w, T)), T.add(k), w === d) break;
            w = w.parentElement;
          }
        }
    }
    function u(l, o) {
      const d = C(l), c = C(o), y = p(d, c);
      let k = /* @__PURE__ */ new Map();
      g(k, y, l, d);
      const w = o.__idiomorphRoot || o;
      return g(k, y, w, c), { persistentIds: y, idMap: k };
    }
    function p(l, o) {
      let d = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Map();
      for (const { elt: k, id: w } of l)
        c.has(w) ? d.add(w) : c.set(w, k.tagName);
      let y = /* @__PURE__ */ new Set();
      for (const { elt: k, id: w } of o)
        y.has(w) ? d.add(w) : c.get(w) === k.tagName && y.add(w);
      for (const k of d)
        y.delete(k);
      return d.size && console.warn(
        "[Warning] duplicate ids found during morph, state loss within these elements is possible:",
        Array.from(d)
      ), y;
    }
    return m;
  })(), { normalizeElement: S, normalizeParent: E } = /* @__PURE__ */ (function() {
    const m = /* @__PURE__ */ new WeakSet();
    function v(g) {
      return A.document(g) ? g.documentElement : (
        /** @type {Element} */
        g
      );
    }
    function h(g) {
      if (g == null)
        return document.createElement("div");
      if (typeof g == "string")
        return h(C(g));
      if (m.has(
        /** @type {Element} */
        g
      ))
        return (
          /** @type {Element} */
          g
        );
      if (A.node(g)) {
        if (g.parentNode)
          return (
            /** @type {any} */
            new _(g)
          );
        {
          const u = document.createElement("div");
          return u.append(g), u;
        }
      } else {
        const u = document.createElement("div");
        for (const p of [...g])
          u.append(p);
        return u;
      }
    }
    class _ {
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
            if (A.element(l)) {
              l.matches(u) && p.push(l);
              const o = l.querySelectorAll(u);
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
    function C(g) {
      let u = new DOMParser(), p = g.replace(
        /<svg(\s[^>]*>|>)([\s\S]*?)<\/svg>/gim,
        ""
      );
      if (p.match(/<\/html>/) || p.match(/<\/head>/) || p.match(/<\/body>/)) {
        let l = u.parseFromString(g, "text/html");
        if (l.doctype?.remove(), p.match(/<\/html>/))
          return m.add(l), l;
        {
          let o = l.firstChild;
          return o && m.add(o), o;
        }
      } else {
        let o = (
          /** @type {HTMLTemplateElement} */
          u.parseFromString(
            "<body><template>" + g + "</template></body>",
            "text/html"
          ).body.querySelector("template").content
        );
        return m.add(o), o;
      }
    }
    return { normalizeElement: v, normalizeParent: h };
  })(), A = /* @__PURE__ */ (function() {
    const m = (h) => h instanceof Element || h?.nodeType === Node.ELEMENT_NODE, v = (h, _) => m(h) && h.localName === _ && h.namespaceURI === "http://www.w3.org/1999/xhtml";
    return {
      element: m,
      /** @param {unknown} value @returns {value is Node} */
      node: (h) => h instanceof Node || typeof /** @type {any} */
      h?.nodeType == "number",
      /** @param {Node | null | undefined} value @returns {value is Document} */
      document: (h) => h instanceof Document || h?.nodeType === Node.DOCUMENT_NODE,
      /** @param {Node | null | undefined} value @returns {value is HTMLTemplateElement} */
      templateElement: (h) => v(h, "template"),
      /** @param {Node | null | undefined} value @returns {value is HTMLHeadElement} */
      headElement: (h) => v(h, "head"),
      /** @param {Node | null | undefined} value @returns {value is HTMLInputElement} */
      inputElement: (h) => v(h, "input"),
      /** @param {Node | null | undefined} value @returns {value is HTMLOptionElement} */
      optionElement: (h) => v(h, "option"),
      /** @param {Node | null | undefined} value @returns {value is HTMLTextAreaElement} */
      textAreaElement: (h) => v(h, "textarea")
    };
  })();
  return {
    morph: s,
    defaults: e
  };
})();
function Ls(t, e) {
  const s = document.createElement("template");
  s.innerHTML = e;
  const i = s.content;
  if (ot(t) !== ot(i)) {
    t.replaceChildren(i);
    return;
  }
  qs.morph(t, i, {
    morphStyle: "innerHTML",
    // ignoreActiveValue/restoreFocus are left off: Idiomorph checks
    // document.activeElement, which is never inside this shadow root, so they'd do
    // nothing here. Focus still survives because focused nodes are kept, not rebuilt.
    // Previews have no head of their own to merge.
    head: { style: "none" },
    callbacks: {
      beforeNodeMorphed: (n, a) => (n instanceof HTMLIFrameElement && a instanceof Element && Is(n, a), !0),
      beforeAttributeUpdated: (n, a, r) => !Ks(n, a, r)
    }
  });
}
function Ks(t, e, s) {
  return e.localName === "umb-block-grid-entries" && (s === "remove" || t === "style");
}
function Is(t, e) {
  if (["src", "sandbox"].every((n) => t.getAttribute(n) === e.getAttribute(n))) return;
  const { parentNode: s, nextSibling: i } = t;
  t.remove();
  for (const n of t.getAttributeNames()) t.removeAttribute(n);
  for (const n of e.attributes) t.setAttributeNode(n.cloneNode());
  s?.insertBefore(t, i);
}
function ot(t) {
  return Array.from(t.querySelectorAll("[id]"), (e) => {
    const s = [];
    for (let i = e.parentElement; i && i !== t; i = i.parentElement)
      s.push(i.tagName);
    return `${s.reverse().join(">")}#${e.id}`;
  }).join(`
`);
}
const $s = 300;
function Ws(t, e, s) {
  const i = (e.areas?.length ?? 0) > 0, n = t.areas === void 0 && e.areas !== void 0, a = !t.layoutAreas && !!e.layoutAreas;
  return n && s.managerObserved && !s.hasMarkup && !s.isLoading ? { kind: "render", reason: "areas-resolved" } : i && a && s.managerObserved ? { kind: "render", reason: "layout-areas-arrived" } : s.hasMarkup && !!e.layout && (e.layout.columnSpan !== t.layout?.columnSpan || e.layout.rowSpan !== t.layout?.rowSpan) ? { kind: "debounce", reason: "resized", delayMs: $s } : { kind: "none" };
}
const zs = 300;
class gt {
  #e;
  schedule(e, s) {
    clearTimeout(this.#e), this.#e = setTimeout(s, e);
  }
  cancel() {
    clearTimeout(this.#e);
  }
}
class Gs extends gt {
}
var js = Object.defineProperty, V = (t, e, s, i) => {
  for (var n = void 0, a = t.length - 1, r; a >= 0; a--)
    (r = t[a]) && (n = r(e, s, n) || n);
  return n && js(e, s, n), n;
};
const Hs = ["UUI-ACTION-BAR", "UMB-BLOCK-ACTION", "UMB-BLOCK-SCALE-HANDLER"], Fs = 'summary, label, input[type="checkbox"], input[type="radio"]';
function Xs(t) {
  const e = t.find((s) => s.matches("a, button, input, select, textarea, summary, label"));
  return e?.matches(Fs) ? !(e instanceof HTMLLabelElement) || !!e.control : !1;
}
function at(t) {
  return t.some((i) => i instanceof Element && Hs.includes(i.tagName)) ? !t.some(
    (i) => i instanceof Element && i.tagName === "UUI-BUTTON" && (i.getAttribute("href") ?? "").includes("block/edit")
  ) : !1;
}
class U extends Ht {
  constructor() {
    super(), this._workspaceContextResolved = !1, this._isNewDocument = !1, this._htmlMarkup = "", this._isLoading = !1, this._error = null, this._stylesheetsAdopted = !1, this._requestId = 0, this._isConnected = !1, this._exposes = [], this._pointerStartPos = null, this.#t = new gt(), this.#i = !1, this.#a = !1, this._handleAnchorNavGuard = (e) => {
      at(e.composedPath()) && e.preventDefault();
    }, this.consumeContext(wt, async (e) => {
      this._blockPreviewContext = e, this.observeOwnerContentType(), this.observeParentEntity(), await this.setupContextObservers();
    });
  }
  #e;
  #t;
  #i;
  /** Finds the block workspace the block editor sits in, starting from the editor's own element. */
  #n;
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
    super.willUpdate(e), (this._error || !this._htmlMarkup) && this.#s?.isConnected && (le(this, this.#r(this.#s)), this.#s = void 0, this.#o = void 0);
  }
  updated(e) {
    super.updated(e), this.#c(), (e.has("content") || e.has("settings")) && (this._htmlMarkup ? this.scheduleRefresh() : this.renderBlockPreview());
  }
  /** Renders again once the editor pauses, whether the block or the document around it changed. */
  scheduleRefresh() {
    this.#i = !0, this.#t.schedule(zs, () => {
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
    e === this.#s && this._htmlMarkup === this.#o || (e === this.#s && le(this, this.#r(e)), Ls(e, this._htmlMarkup), this.#s = e, this.#o = this._htmlMarkup, xe(this, this.#r(e)));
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
      e?.isConnected && (le(this, this.#r(e)), xe(this, this.#r(e)));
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
    this.consumeContext(Ft, (e) => {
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
    this.consumeContext(Gt, (e) => {
      this.#n?.destroy(), this.#n = void 0, e && (this.#n = new It(
        e.getHostElement(),
        Ze,
        (s) => this.#h(s)
      ), this.#n.hostConnected());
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
    this.consumeContext(jt, (e) => {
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
      O([e.values, e.variants, e.structure.contentTypeUniques]),
      ([s, i, n]) => {
        this._documentValues = {
          documentTypeKey: n?.[0],
          values: s,
          variants: i
        };
        const a = JSON.stringify(rt(this._documentValues, this.previewCulture)), r = this.#e;
        this.#e = a, !(r === void 0 || r === a || !this._workspaceContextResolved) && this.scheduleRefresh();
      },
      "_observeDocumentValues"
    );
  }
  /**
   * Fallback workspace observation via UMB_BLOCK_WORKSPACE_CONTEXT.
   * Used when the primary workspace context is unavailable (e.g. nested block editing).
   */
  observeBlockWorkspaceFallback() {
    this._workspaceContextResolved || !this._blockPreviewContext || this._blockContext.unique !== "" || this.consumeContext(Ze, async (e) => {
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
        e.map((r) => this._blockPreviewContext.getOrCreateStylesheet(r))
      );
      if (this._stylesheetsAdopted) return;
      const i = this.renderRoot, n = this.#s, a = !!n?.isConnected;
      a && le(this, this.#r(n)), i.adoptedStyleSheets = [...i.adoptedStyleSheets, ...s], this._stylesheetsAdopted = !0, a && xe(this, this.#r(n));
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
    return Os(this._blockContext.culture, this._blockContext.contentUdi, this._exposes);
  }
  /**
   * Stores the block value's exposes and re-renders an existing preview when they change
   * the preview culture, e.g. once the block is created in the culture being edited.
   */
  setExposes(e) {
    const s = this.previewCulture;
    this._exposes = e ?? [], this._htmlMarkup && this.previewCulture !== s && this.renderBlockPreview();
  }
  /** Records the block's layout identity once its entry context has provided the layout item. */
  applyLayoutIdentity(e) {
    this._blockContext.layoutKey = Se(e, this._blockContext.contentUdi), this._blockContext.isExternalContent = !!e?.isExternalContent;
  }
  /** The layout key for the preview request, omitted while the block has none yet. */
  get layoutKeyQuery() {
    return this._blockContext.layoutKey || void 0;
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
      const n = i.documentValuesMissing ? this._blockContext.documentValuesKey : void 0;
      if (n && (s.forgetDocumentValuesKey(n), !await this.#l(e, s) || this._blockContext.documentValuesKey && (i = await s.requestQueue.enqueue(
        () => this.callPreviewApi()
      ), this._requestId !== e)))
        return;
      const { data: a, error: r } = i;
      a != null ? (this._htmlMarkup = Us(a), this._isLoading = !1) : r ? (this._error = Xt.isUmbApiError(r) ? r.message : this.localize.term("blockPreview_renderError"), this._isLoading = !1) : this._isLoading = !1;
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
      rt(this._documentValues, this.previewCulture)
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
    const s = e.composedPath(), i = e.currentTarget ? s.indexOf(e.currentTarget) : -1, n = (i >= 0 ? s.slice(0, i) : s).filter((f) => f instanceof Element), a = n.some((f) => f.hasAttribute("data-block-preview-interactive"));
    if (("pointerType" in e ? e.pointerType : "") !== "") {
      if (!this._pointerStartPos && !a) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
      const f = Math.abs(e.clientX - (this._pointerStartPos?.x ?? e.clientX)), x = Math.abs(e.clientY - (this._pointerStartPos?.y ?? e.clientY));
      if (this._pointerStartPos = null, f > 5 || x > 5) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
    }
    if (this._pointerStartPos = null, at(s)) {
      e.preventDefault(), e.stopPropagation();
      return;
    }
    if (s.filter((f) => f instanceof Element && f.tagName === "A" && f.hasAttribute("data-block-preview-link")).length > 0) {
      e.preventDefault(), e.stopPropagation();
      const f = s.find((x) => x instanceof Element && x.tagName === "A" && x.classList.contains("block-preview-edit"));
      f instanceof Element ? window.history.pushState({}, "", f.getAttribute("href")) : window.history.pushState({}, "", this._blockContext.workspaceEditContentPath);
      return;
    }
    if (!n.some((f) => f.matches("a.block-preview-edit, umb-block-grid-entries")) && a) {
      e.stopPropagation(), Xs(n) || e.preventDefault();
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
    return ae`
            ${this._isLoading && !this._htmlMarkup ? ae`<div class="preview-alert preview-alert-info"><uui-loader></uui-loader> <umb-localize key="blockPreview_loading">Loading preview...</umb-localize></div>` : this._error ? ae`<div class="preview-alert preview-alert-error" role="alert">${this._error}</div>` : this._htmlMarkup ? ae`<a
                            href=${Qe(this._blockContext.workspaceEditContentPath)}
                            @pointerdown=${this._handlePointerDown}
                            @click=${this._handleClick}
                            @submit=${this._handleSubmit}
                            aria-label=${this.localize.term("blockPreview_editBlock")}
                            class="block-preview-edit"
							title=${Qe(this._blockContext.contentElementTypeAlias)}
                            aria-busy=${this._isLoading ? "true" : "false"}
                        ></a>` : Wt}
        `;
  }
  static {
    this.styles = [
      we`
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
V([
  R({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "content");
V([
  R({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "settings");
V([
  R({ attribute: !1 })
], U.prototype, "contentKey");
V([
  R({ attribute: !1 })
], U.prototype, "config");
V([
  R({ attribute: !1 })
], U.prototype, "unpublished");
V([
  R({ attribute: !1 })
], U.prototype, "icon");
V([
  R({ attribute: !1 })
], U.prototype, "label");
V([
  X()
], U.prototype, "_htmlMarkup");
V([
  X()
], U.prototype, "_isLoading");
V([
  X()
], U.prototype, "_error");
V([
  zt("a.block-preview-edit")
], U.prototype, "_previewAnchor");
const Js = "Block-Preview-Document-Values-Missing";
class re {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async #t(e) {
    const s = await $(this.#e, e), i = s.response;
    return { ...s, documentValuesMissing: i?.headers.get(Js) === "true" };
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
class Ys {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async getSettings() {
    return await $(this.#e, q.getSettings());
  }
}
class Qs extends yt {
  #e;
  constructor(e) {
    super(e), this.#e = new Ys(e);
  }
  async getSettings() {
    const e = await this.#e.getSettings();
    if (e && e?.data)
      return e.data;
  }
}
function Et(t, e) {
  return (De(t, (i) => Se(i, i.contentKey) === e) ?? De(t, (i) => i.contentKey === e))?.position;
}
function De(t, e, s) {
  if (t?.some(e)) return { position: s };
  for (const i of t ?? [])
    for (const n of i.areas ?? []) {
      const a = De(n.items, e, { parent: i, areaKey: n.key });
      if (a) return a;
    }
}
function Zs(t, e) {
  return e ? { ...e.parent, areas: [{ key: e.areaKey, items: [t] }] } : t;
}
function ei(t, e, s) {
  if (!t) return "";
  const { contentKey: i, settingsKey: n } = t.parent;
  return JSON.stringify([
    t.areaKey,
    i,
    e?.find(({ key: a }) => a === i),
    s?.find(({ key: a }) => a === n)
  ]);
}
const St = "UMB-BLOCK-GRID-ENTRY", Re = "#actions, uui-action-bar", ke = "--block-preview-parent-actions-offset", ti = 8;
let Ue;
const lt = /* @__PURE__ */ new WeakSet();
function si(t, e, s, i = ti) {
  const n = t.left + s, a = t.right + s;
  return n < e.right && a > e.left && t.top < e.bottom && t.bottom > e.top ? Math.ceil(a - e.left + i) : 0;
}
function ii(t, e, s, i) {
  return s >= t.left && s <= t.right + e && i >= t.top && i <= t.bottom;
}
function ni(t, e) {
  const s = t.indexOf(e);
  for (let i = s - 1; i >= 0; i--) {
    const n = t[i];
    if (n instanceof Element && n.tagName === St)
      return n;
  }
}
function ri(t) {
  let e = t.getRootNode();
  for (; e instanceof ShadowRoot; ) {
    if (e.host.tagName === St)
      return e.host;
    e = e.host.getRootNode();
  }
}
function oi(t) {
  lt.has(t) || (Ue ??= new CSSStyleSheet(), Ue.replaceSync(`
        :host { ${ke}: 0px; }
        ${Re} { translate: calc(-1 * var(${ke})) 0; }
    `), t.adoptedStyleSheets = [...t.adoptedStyleSheets, Ue], lt.add(t));
}
class ai {
  #e;
  #t = 0;
  /** Starts watching the block grid entry that renders `host`. */
  attach(e) {
    this.detach();
    const s = ri(e);
    s?.shadowRoot && (oi(s.shadowRoot), s.addEventListener("pointermove", this.#i), s.addEventListener("pointerleave", this.#n), this.#e = s);
  }
  detach() {
    this.#e && (this.#e.removeEventListener("pointermove", this.#i), this.#e.removeEventListener("pointerleave", this.#n), this.#s(0), this.#e = void 0);
  }
  #i = (e) => {
    const s = this.#e, i = s?.shadowRoot?.querySelector(Re)?.getBoundingClientRect();
    if (!s || !i || this.#t && ii(i, this.#t, e.clientX, e.clientY)) return;
    const n = ni(e.composedPath(), s)?.shadowRoot?.querySelector(Re);
    this.#s(n ? si(i, n.getBoundingClientRect(), this.#t) : 0);
  };
  #n = () => this.#s(0);
  #s(e) {
    !this.#e || e === this.#t || (this.#t = e, e ? this.#e.style.setProperty(ke, `${e}px`) : this.#e.style.removeProperty(ke));
  }
}
var li = Object.defineProperty, ci = Object.getOwnPropertyDescriptor, Tt = (t) => {
  throw TypeError(t);
}, At = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? ci(e, s) : e, a = t.length - 1, r; a >= 0; a--)
    (r = t[a]) && (n = (i ? r(e, s, n) : r(n)) || n);
  return i && n && li(e, s, n), n;
}, $e = (t, e, s) => e.has(t) || Tt("Cannot " + s), N = (t, e, s) => ($e(t, e, "read from private field"), s ? s.call(t) : e.get(t)), K = (t, e, s) => e.has(t) ? Tt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), z = (t, e, s, i) => ($e(t, e, "write to private field"), e.set(t, s), s), W = (t, e, s) => ($e(t, e, "access private method"), s), Q, ce, L, Ve, xt, Z, ue, Te, ve, G, Ut, _e;
const ui = "block-grid-preview";
let ie = class extends U {
  constructor() {
    super(), K(this, L), K(this, Q), K(this, ce, new ai()), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      layoutKey: "",
      isExternalContent: !1,
      settingsUdi: "",
      blockEditorAlias: "",
      culture: "",
      workspaceEditContentPath: "",
      contentElementTypeAlias: "",
      contentElementTypeKey: "",
      areas: void 0,
      layout: void 0,
      layoutAreas: void 0,
      blockIndex: 0
    }, this._blockGridValue = {
      layout: {},
      expose: [],
      contentData: [],
      settingsData: []
    }, K(this, Z, !1), K(this, ue, new Gs()), K(this, Te), K(this, ve, ""), K(this, G), z(this, Q, new re(this));
  }
  set blockGridValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockGridValue = e;
  }
  get blockGridValue() {
    return this._blockGridValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await W(this, L, xt).call(this);
  }
  connectedCallback() {
    super.connectedCallback(), N(this, ce).attach(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), N(this, ue).cancel(), z(this, G, void 0), N(this, ce).detach();
  }
  updated(t) {
    super.updated(t), W(this, L, Ve).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Jt, async (t) => {
      t && this.observe(
        O([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey,
          t.areas,
          t.unsupported,
          t.layout,
          t.layoutAreas
        ]),
        async ([
          e,
          s,
          i,
          n,
          a,
          r,
          b,
          f,
          x
        ]) => {
          const S = r ?? (b ? [] : void 0), E = this._blockContext.layout?.columnSpan, A = this._blockContext.layout?.rowSpan, m = this._blockContext.layoutAreas, v = this._blockContext.areas;
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = a ?? "", this._blockContext.areas = S, this._blockContext.layout = f, this._blockContext.layoutAreas = x, this.applyLayoutIdentity(f), W(this, L, Ve).call(this), !N(this, Z) && this._blockContext.contentUdi && (z(this, Z, !0), await W(this, L, Ut).call(this));
          const h = Ws(
            { areas: v, layoutAreas: m, layout: { columnSpan: E, rowSpan: A } },
            { areas: S, layoutAreas: x, layout: f },
            { hasMarkup: !!this._htmlMarkup, isLoading: this._isLoading, managerObserved: N(this, Z) }
          );
          h.kind === "render" ? (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": W(this, L, _e).call(this) }
          }, this.renderBlockPreview()) : h.kind === "debounce" && (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": W(this, L, _e).call(this) }
          }, N(this, ue).schedule(h.delayMs, () => this.renderBlockPreview()));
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
        blockIndex: this._blockContext.blockIndex,
        layoutKey: this.layoutKeyQuery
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
    return super.validatePreviewData() && this._blockContext.contentUdi !== "" && this._blockContext.areas !== void 0;
  }
};
Q = /* @__PURE__ */ new WeakMap();
ce = /* @__PURE__ */ new WeakMap();
L = /* @__PURE__ */ new WeakSet();
Ve = function() {
  const t = this.renderRoot.querySelectorAll("umb-block-grid-entries[area-key]");
  for (const e of t) {
    const s = this._blockContext.areas?.find(({ key: i }) => i === e.getAttribute("area-key"));
    s && (e.layoutColumns = s.columnSpan);
  }
};
xt = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        O([t.unique, t.structure.contentTypeUniques]),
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
ue = /* @__PURE__ */ new WeakMap();
Te = /* @__PURE__ */ new WeakMap();
ve = /* @__PURE__ */ new WeakMap();
G = /* @__PURE__ */ new WeakMap();
Ut = async function() {
  this.consumeContext(Yt, (t) => {
    t && this.observe(
      O([
        t.contents,
        t.allContents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([e, s, i, n, a, r]) => {
        this._blockContext.blockEditorAlias = r ?? "", z(this, Te, n);
        const b = ei(
          Et(n, this._blockContext.layoutKey),
          [...e ?? [], ...s ?? []],
          i
        ), f = b !== N(this, ve);
        z(this, ve, b);
        const x = [e, i, a, r], S = !N(this, G) || x.some((E, A) => E !== N(this, G)[A]);
        z(this, G, x), this.blockGridValue = {
          contentData: e ?? [],
          settingsData: i ?? [],
          expose: a ?? [],
          layout: { "Umbraco.BlockGrid": W(this, L, _e).call(this) }
        }, this.setExposes(a), this._blockContext.blockIndex = Ie(n, this._blockContext.contentUdi, this._blockContext.layoutKey), !(!S && !f) && (!this._htmlMarkup && !this._isLoading && this._isConnected ? this.renderBlockPreview() : f && this.scheduleRefresh());
      }
    );
  });
};
_e = function() {
  const t = (this._blockContext.areas ?? []).map((s) => ({
    key: s.key,
    items: this._blockContext.layoutAreas?.find((n) => n.key === s.key)?.items ?? []
  })), e = {
    // The layout item's own key; the same Library element can appear more than once.
    key: this._blockContext.layoutKey,
    areas: t,
    columnSpan: this._blockContext.layout?.columnSpan ?? 0,
    rowSpan: this._blockContext.layout?.rowSpan ?? 0,
    // A new block renders before its layout entry arrives (#322), so fall back to the
    // entry's own keys: an empty contentKey can't be read as a Guid on the server.
    contentKey: this._blockContext.layout?.contentKey || this._blockContext.contentUdi,
    settingsKey: this._blockContext.layout?.settingsKey || this._blockContext.settingsUdi || void 0,
    isExternalContent: this._blockContext.isExternalContent || void 0
  };
  return [Zs(e, Et(N(this, Te), this._blockContext.layoutKey))];
};
ie.styles = [
  ...U.styles,
  we`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
At([
  R({ attribute: !1 })
], ie.prototype, "blockGridValue", 1);
ie = At([
  Ce(ui)
], ie);
var hi = Object.defineProperty, di = Object.getOwnPropertyDescriptor, Pt = (t) => {
  throw TypeError(t);
}, We = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? di(e, s) : e, a = t.length - 1, r; a >= 0; a--)
    (r = t[a]) && (n = (i ? r(e, s, n) : r(n)) || n);
  return i && n && hi(e, s, n), n;
}, ze = (t, e, s) => e.has(t) || Pt("Cannot " + s), Pe = (t, e, s) => (ze(t, e, "read from private field"), e.get(t)), Be = (t, e, s) => e.has(t) ? Pt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), ct = (t, e, s, i) => (ze(t, e, "write to private field"), e.set(t, s), s), ut = (t, e, s) => (ze(t, e, "access private method"), s), ee, he, Bt, de, Ot;
const pi = "block-list-preview";
let H = class extends U {
  constructor() {
    super(), Be(this, he), Be(this, ee), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      layoutKey: "",
      isExternalContent: !1,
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
    }, Be(this, de, !1), ct(this, ee, new re(this));
  }
  set blockListValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockListValue = e;
  }
  get blockListValue() {
    return this._blockListValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await ut(this, he, Bt).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Qt, (t) => {
      t && this.observe(
        O([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey,
          t.layout
        ]),
        async ([
          e,
          s,
          i,
          n,
          a,
          r
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = a ?? "", this.applyLayoutIdentity(r), !Pe(this, de) && this._blockContext.contentUdi && (ct(this, de, !0), await ut(this, he, Ot).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await Pe(this, ee).previewListBlock(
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
        blockIndex: this._blockContext.blockIndex,
        layoutKey: this.layoutKeyQuery
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await Pe(this, ee).getListStylesheets({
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
he = /* @__PURE__ */ new WeakSet();
Bt = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        O([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
de = /* @__PURE__ */ new WeakMap();
Ot = function() {
  this.consumeContext(Zt, (t) => {
    t && this.observe(
      O([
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
        n,
        a
      ]) => {
        this._blockContext.blockEditorAlias = a ?? "", this.blockListValue = {
          contentData: e?.filter((r) => r.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((r) => r.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((r) => r.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.BlockList": Ke(i, this._blockContext.layoutKey)
          }
        }, this.setExposes(n), this._blockContext.blockIndex = Ie(i, this._blockContext.contentUdi, this._blockContext.layoutKey), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
H.styles = [
  ...U.styles,
  we`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
We([
  X()
], H.prototype, "_blockListValue", 2);
We([
  R({ attribute: !1 })
], H.prototype, "blockListValue", 1);
H = We([
  Ce(pi)
], H);
var fi = Object.defineProperty, yi = Object.getOwnPropertyDescriptor, Nt = (t) => {
  throw TypeError(t);
}, Ge = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? yi(e, s) : e, a = t.length - 1, r; a >= 0; a--)
    (r = t[a]) && (n = (i ? r(e, s, n) : r(n)) || n);
  return i && n && fi(e, s, n), n;
}, je = (t, e, s) => e.has(t) || Nt("Cannot " + s), Oe = (t, e, s) => (je(t, e, "read from private field"), e.get(t)), Ne = (t, e, s) => e.has(t) ? Nt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), ht = (t, e, s, i) => (je(t, e, "write to private field"), e.set(t, s), s), dt = (t, e, s) => (je(t, e, "access private method"), s), te, pe, Mt, fe, Dt;
const bi = "block-single-preview";
let F = class extends U {
  constructor() {
    super(), Ne(this, pe), Ne(this, te), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      layoutKey: "",
      isExternalContent: !1,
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
    }, Ne(this, fe, !1), ht(this, te, new re(this));
  }
  set blockSingleValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockSingleValue = e;
  }
  get blockSingleValue() {
    return this._blockSingleValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await dt(this, pe, Mt).call(this);
  }
  observeBlockValue() {
    this.consumeContext(es, (t) => {
      t && this.observe(
        O([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey,
          t.layout
        ]),
        async ([
          e,
          s,
          i,
          n,
          a,
          r
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = a ?? "", this.applyLayoutIdentity(r), Oe(this, fe) || (ht(this, fe, !0), await dt(this, pe, Dt).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await Oe(this, te).previewSingleBlock(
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
        blockIndex: this._blockContext.blockIndex,
        layoutKey: this.layoutKeyQuery
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await Oe(this, te).getSingleBlockStylesheets({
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
pe = /* @__PURE__ */ new WeakSet();
Mt = async function() {
  try {
    await this.getContext(j, { passContextAliasMatches: !0 }), this.consumeContext(j, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        O([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
fe = /* @__PURE__ */ new WeakMap();
Dt = function() {
  this.consumeContext(ts, (t) => {
    t && this.observe(
      O([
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
        n,
        a
      ]) => {
        this._blockContext.blockEditorAlias = a ?? "", this.blockSingleValue = {
          contentData: e?.filter((r) => r.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((r) => r.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((r) => r.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.SingleBlock": Ke(i, this._blockContext.layoutKey)
          }
        }, this.setExposes(n), this._blockContext.blockIndex = Ie(i, this._blockContext.contentUdi, this._blockContext.layoutKey), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
F.styles = [
  ...U.styles,
  we`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
Ge([
  X()
], F.prototype, "_blockSingleValue", 2);
Ge([
  R({ attribute: !1 })
], F.prototype, "blockSingleValue", 1);
F = Ge([
  Ce(bi)
], F);
const mi = [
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
], pt = ["dragstart", "dragenter", "dragover", "drop"];
var ki = Object.defineProperty, vi = Object.getOwnPropertyDescriptor, Rt = (t) => {
  throw TypeError(t);
}, He = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? vi(e, s) : e, a = t.length - 1, r; a >= 0; a--)
    (r = t[a]) && (n = (i ? r(e, s, n) : r(n)) || n);
  return i && n && ki(e, s, n), n;
}, Fe = (t, e, s) => e.has(t) || Rt("Cannot " + s), J = (t, e, s) => (Fe(t, e, "read from private field"), s ? s.call(t) : e.get(t)), Y = (t, e, s) => e.has(t) ? Rt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), Me = (t, e, s, i) => (Fe(t, e, "write to private field"), e.set(t, s), s), ft = (t, e, s) => (Fe(t, e, "access private method"), s), se, qe, ye, Vt, be, me, qt;
const _i = "rich-text-preview";
let ne = class extends U {
  constructor() {
    super(), Y(this, ye), Y(this, se), Y(this, qe, (t) => {
      const e = t.composedPath(), s = e.slice(0, e.indexOf(this)).filter((i) => i instanceof Element);
      s.some((i) => i.hasAttribute("data-block-preview-interactive")) && (pt.includes(t.type) && !s[0].matches("input, textarea") || t instanceof DragEvent && t.dataTransfer?.types.includes("Files") || (t.stopPropagation(), t instanceof KeyboardEvent && t.type === "keydown" && (t.ctrlKey || t.metaKey || t.altKey) && (window.dispatchEvent(new KeyboardEvent("keydown", t)) || t.preventDefault())));
    }), this._blockContext = {
      unique: "",
      parentUnique: "",
      documentTypeUnique: "",
      contentUdi: "",
      layoutKey: "",
      isExternalContent: !1,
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
    }, Y(this, be, !1), Y(this, me, !1), Me(this, se, new re(this)), [...mi, ...pt].forEach((t) => this.addEventListener(t, J(this, qe)));
  }
  set blockRteValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockRteValue = e;
  }
  get blockRteValue() {
    return this._blockRteValue;
  }
  setupContextObservers() {
    this.observePropertyDataset(), this.observeBlockValue(), ft(this, ye, Vt).call(this);
  }
  observeBlockValue() {
    J(this, be) || (Me(this, be, !0), this.consumeContext(ss, (t) => {
      t != null && this.observe(
        O([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey,
          t.layout
        ]),
        async ([
          e,
          s,
          i,
          n,
          a,
          r
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = a ?? "", this.applyLayoutIdentity(r), !J(this, me) && this._blockContext.contentUdi && (Me(this, me, !0), await ft(this, ye, qt).call(this));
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
        culture: this.previewCulture,
        layoutKey: this.layoutKeyQuery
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
qe = /* @__PURE__ */ new WeakMap();
ye = /* @__PURE__ */ new WeakSet();
Vt = function() {
  try {
    this.consumeContext(ns, (t) => {
      t && (this._workspaceContextResolved = !0, this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        O([t.unique, t.contentTypeUnique]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
be = /* @__PURE__ */ new WeakMap();
me = /* @__PURE__ */ new WeakMap();
qt = function() {
  this.consumeContext(is, (t) => {
    t != null && this.observe(
      O([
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
        n,
        a
      ]) => {
        this._blockContext.blockEditorAlias = a ?? "", this.blockRteValue = {
          contentData: e?.filter((r) => r.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((r) => r.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((r) => r.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.RichText": Ke(i, this._blockContext.layoutKey)
          }
        }, this.setExposes(n), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
He([
  X()
], ne.prototype, "_blockRteValue", 2);
He([
  R({ attribute: !1 })
], ne.prototype, "blockRteValue", 1);
ne = He([
  Ce(_i)
], ne);
class wi {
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
const Ci = /\\[\s\S]|"[^"\\]*(?:\\[\s\S][^"\\]*)*"|'[^'\\]*(?:\\[\s\S][^'\\]*)*'|\/\*[\s\S]*?\*\/|url\(\s*(?:"([^"\\]*(?:\\[\s\S][^"\\]*)*)"|'([^'\\]*(?:\\[\s\S][^'\\]*)*)'|([^'"()\s\\]+))\s*\)/gi, gi = /^(?:#|[a-z][a-z\d+.-]*:)/i;
function Ei(t, e) {
  return t.replace(Ci, (s, i, n, a) => {
    const r = i ?? n ?? a;
    if (!r || r.includes("\\") || gi.test(r))
      return s;
    try {
      return `url("${new URL(r, e).href}")`;
    } catch {
      return s;
    }
  });
}
class Le extends yt {
  #e = new wi(3);
  #t = /* @__PURE__ */ new Map();
  /** Shared concurrency-limited queue for preview API requests. */
  get requestQueue() {
    return this.#e;
  }
  // Node key cache used as a fallback when a preview cannot reach its content
  // workspace directly (e.g. when nested inside another block, whose workspace
  // context shadows the document workspace under the shared 'UmbWorkspaceContext'
  // alias).
  #i = new et("");
  #n = new et("");
  #s;
  constructor(e) {
    super(e);
    const s = new re(this);
    this.#s = new Vs(async (i) => (await s.storeDocumentValues(i)).data ?? void 0);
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
    return this.#n.getValue();
  }
  async setDocumentTypeUnique(e) {
    e !== "" && this.#n.setValue(e);
  }
  getOrCreateStylesheet(e) {
    const s = this.#t.get(e);
    if (s) return s;
    const i = fetch(e).then(async (n) => {
      const a = await n.text(), r = new CSSStyleSheet();
      return r.replaceSync(Ei(a, n.url || new URL(e, document.baseURI).href)), r;
    });
    return this.#t.set(e, i), i;
  }
}
const Si = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BlockPreviewContext: Le,
  default: Le
}, Symbol.toStringTag, { value: "Module" })), Ti = [
  {
    type: "globalContext",
    alias: "BlockPreview.Context",
    name: "BlockPreview Context",
    js: () => Promise.resolve().then(() => Si)
  }
], Ai = Ti, xi = [
  {
    type: "localization",
    alias: "BlockPreview.Localization.En",
    name: "BlockPreview English Localization",
    meta: {
      culture: "en"
    },
    js: () => import("./en-BNTuLdKT.js")
  }
], Ui = xi, Hi = async (t, e) => {
  t.consumeContext(Lt, async (s) => {
    if (!s) return;
    s.configureClient(D);
    const n = await new Qs(t).getSettings();
    let a = [];
    if (n) {
      if (n.blockGrid.enabled) {
        let r = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.GridCustomView",
          name: "BlockPreview Grid Custom View",
          element: ie,
          forBlockEditor: "block-grid"
        };
        n.blockGrid.contentTypes?.length !== 0 && (r.forContentTypeAlias = n.blockGrid.contentTypes), a.push(r);
      }
      if (n.blockList.enabled) {
        let r = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.ListCustomView",
          name: "BlockPreview List Custom View",
          element: H,
          forBlockEditor: "block-list"
        };
        n.blockList.contentTypes?.length !== 0 && (r.forContentTypeAlias = n.blockList.contentTypes), a.push(r);
      }
      if (n.singleBlock.enabled) {
        let r = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.SingleBlockCustomView",
          name: "BlockPreview Single Block Custom View",
          element: F,
          forBlockEditor: "block-single"
        };
        n.singleBlock.contentTypes?.length !== 0 && (r.forContentTypeAlias = n.singleBlock.contentTypes), a.push(r);
      }
      if (n.richText.enabled) {
        let r = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.RichTextCustomView",
          name: "BlockPreview Rich Text Custom View",
          element: ne,
          forBlockEditor: "block-rte"
        };
        n.richText.contentTypes?.length !== 0 && (r.forContentTypeAlias = n.richText.contentTypes), a.push(r);
      }
    }
    e.registerMany([
      ...a,
      ...Ai,
      ...Ui
    ]), t.provideContext(wt, new Le(t));
  });
};
export {
  Bs as BLOCK_PREVIEW_BEFORE_RENDER_EVENT,
  Ps as BLOCK_PREVIEW_RENDERED_EVENT,
  ie as BlockGridPreviewCustomView,
  H as BlockListPreviewCustomView,
  U as BlockPreviewBaseElement,
  F as BlockSinglePreviewCustomView,
  re as PreviewDataSource,
  ne as RichTextPreviewCustomView,
  Ys as SettingsDataSource,
  Qs as SettingsRepository,
  at as isBlockActionNavigation,
  Hi as onInit
};
//# sourceMappingURL=index.js.map
