import { UMB_AUTH_CONTEXT as ft } from "@umbraco-cms/backoffice/auth";
import { UmbContextToken as bt } from "@umbraco-cms/backoffice/context-api";
import { nothing as yt, html as te, ifDefined as De, css as fe, property as D, state as G, query as kt, customElement as be } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_WORKSPACE_CONTEXT as Ve } from "@umbraco-cms/backoffice/block";
import { UmbLitElement as mt } from "@umbraco-cms/backoffice/lit-element";
import { UMB_PROPERTY_DATASET_CONTEXT as vt } from "@umbraco-cms/backoffice/property";
import { UmbApiError as _t, tryExecute as N } from "@umbraco-cms/backoffice/resources";
import { UmbControllerBase as He } from "@umbraco-cms/backoffice/class-api";
import { UMB_BLOCK_GRID_ENTRY_CONTEXT as gt, UMB_BLOCK_GRID_MANAGER_CONTEXT as wt } from "@umbraco-cms/backoffice/block-grid";
import { UMB_CONTENT_WORKSPACE_CONTEXT as W } from "@umbraco-cms/backoffice/content";
import { observeMultiple as q, UmbStringState as Ne } from "@umbraco-cms/backoffice/observable-api";
import { UMB_BLOCK_LIST_ENTRY_CONTEXT as Ct, UMB_BLOCK_LIST_MANAGER_CONTEXT as St } from "@umbraco-cms/backoffice/block-list";
import { UMB_BLOCK_SINGLE_ENTRY_CONTEXT as Et, UMB_BLOCK_SINGLE_MANAGER_CONTEXT as Tt } from "@umbraco-cms/backoffice/block-single";
import { UMB_BLOCK_RTE_ENTRY_CONTEXT as At, UMB_BLOCK_RTE_MANAGER_CONTEXT as xt } from "@umbraco-cms/backoffice/block-rte";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as Ut } from "@umbraco-cms/backoffice/document";
const Bt = {
  bodySerializer: (t) => JSON.stringify(
    t,
    (e, i) => typeof i == "bigint" ? i.toString() : i
  )
}, Pt = ({
  onRequest: t,
  onSseError: e,
  onSseEvent: i,
  responseTransformer: n,
  responseValidator: o,
  sseDefaultRetryDelay: c,
  sseMaxRetryAttempts: a,
  sseMaxRetryDelay: f,
  sseSleepFn: v,
  url: T,
  ...y
}) => {
  let x;
  const A = v ?? ((h) => new Promise((_) => setTimeout(_, h)));
  return { stream: async function* () {
    let h = c ?? 3e3, _ = 0;
    const C = y.signal ?? new AbortController().signal;
    for (; !C.aborted; ) {
      _++;
      const w = y.headers instanceof Headers ? y.headers : new Headers(y.headers);
      x !== void 0 && w.set("Last-Event-ID", x);
      try {
        const l = {
          redirect: "follow",
          ...y,
          body: y.serializedBody,
          headers: w,
          signal: C
        };
        let p = new Request(T, l);
        t && (p = await t(T, l));
        const s = await (y.fetch ?? globalThis.fetch)(p);
        if (!s.ok)
          throw new Error(
            `SSE failed: ${s.status} ${s.statusText}`
          );
        if (!s.body) throw new Error("No body in SSE response");
        const d = s.body.pipeThrough(new TextDecoderStream()).getReader();
        let u = "";
        const b = () => {
          try {
            d.cancel();
          } catch {
          }
        };
        C.addEventListener("abort", b);
        try {
          for (; ; ) {
            const { done: k, value: g } = await d.read();
            if (k) break;
            u += g;
            const S = u.split(`

`);
            u = S.pop() ?? "";
            for (const P of S) {
              const ee = P.split(`
`), B = [];
              let Me;
              for (const O of ee)
                if (O.startsWith("data:"))
                  B.push(O.replace(/^data:\s*/, ""));
                else if (O.startsWith("event:"))
                  Me = O.replace(/^event:\s*/, "");
                else if (O.startsWith("id:"))
                  x = O.replace(/^id:\s*/, "");
                else if (O.startsWith("retry:")) {
                  const Oe = Number.parseInt(
                    O.replace(/^retry:\s*/, ""),
                    10
                  );
                  Number.isNaN(Oe) || (h = Oe);
                }
              let R, qe = !1;
              if (B.length) {
                const O = B.join(`
`);
                try {
                  R = JSON.parse(O), qe = !0;
                } catch {
                  R = O;
                }
              }
              qe && (o && await o(R), n && (R = await n(R))), i?.({
                data: R,
                event: Me,
                id: x,
                retry: h
              }), B.length && (yield R);
            }
          }
        } finally {
          C.removeEventListener("abort", b), d.releaseLock();
        }
        break;
      } catch (l) {
        if (e?.(l), a !== void 0 && _ >= a)
          break;
        const p = Math.min(
          h * 2 ** (_ - 1),
          f ?? 3e4
        );
        await A(p);
      }
    }
  }() };
}, Mt = (t) => {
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
}, qt = (t) => {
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
}, Ot = (t) => {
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
}, Fe = ({
  allowReserved: t,
  explode: e,
  name: i,
  style: n,
  value: o
}) => {
  if (!e) {
    const f = (t ? o : o.map((v) => encodeURIComponent(v))).join(qt(n));
    switch (n) {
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
  const c = Mt(n), a = o.map((f) => n === "label" || n === "simple" ? t ? f : encodeURIComponent(f) : ye({
    allowReserved: t,
    name: i,
    value: f
  })).join(c);
  return n === "label" || n === "matrix" ? c + a : a;
}, ye = ({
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
}, Xe = ({
  allowReserved: t,
  explode: e,
  name: i,
  style: n,
  value: o,
  valueOnly: c
}) => {
  if (o instanceof Date)
    return c ? o.toISOString() : `${i}=${o.toISOString()}`;
  if (n !== "deepObject" && !e) {
    let v = [];
    Object.entries(o).forEach(([y, x]) => {
      v = [
        ...v,
        y,
        t ? x : encodeURIComponent(x)
      ];
    });
    const T = v.join(",");
    switch (n) {
      case "form":
        return `${i}=${T}`;
      case "label":
        return `.${T}`;
      case "matrix":
        return `;${i}=${T}`;
      default:
        return T;
    }
  }
  const a = Ot(n), f = Object.entries(o).map(
    ([v, T]) => ye({
      allowReserved: t,
      name: n === "deepObject" ? `${i}[${v}]` : v,
      value: T
    })
  ).join(a);
  return n === "label" || n === "matrix" ? a + f : f;
}, Dt = /\{[^{}]+\}/g, Vt = ({ path: t, url: e }) => {
  let i = e;
  const n = e.match(Dt);
  if (n)
    for (const o of n) {
      let c = !1, a = o.substring(1, o.length - 1), f = "simple";
      a.endsWith("*") && (c = !0, a = a.substring(0, a.length - 1)), a.startsWith(".") ? (a = a.substring(1), f = "label") : a.startsWith(";") && (a = a.substring(1), f = "matrix");
      const v = t[a];
      if (v == null)
        continue;
      if (Array.isArray(v)) {
        i = i.replace(
          o,
          Fe({ explode: c, name: a, style: f, value: v })
        );
        continue;
      }
      if (typeof v == "object") {
        i = i.replace(
          o,
          Xe({
            explode: c,
            name: a,
            style: f,
            value: v,
            valueOnly: !0
          })
        );
        continue;
      }
      if (f === "matrix") {
        i = i.replace(
          o,
          `;${ye({
            name: a,
            value: v
          })}`
        );
        continue;
      }
      const T = encodeURIComponent(
        f === "label" ? `.${v}` : v
      );
      i = i.replace(o, T);
    }
  return i;
}, Nt = ({
  baseUrl: t,
  path: e,
  query: i,
  querySerializer: n,
  url: o
}) => {
  const c = o.startsWith("/") ? o : `/${o}`;
  let a = (t ?? "") + c;
  e && (a = Vt({ path: e, url: a }));
  let f = i ? n(i) : "";
  return f.startsWith("?") && (f = f.substring(1)), f && (a += `?${f}`), a;
};
function Lt(t) {
  const e = t.body !== void 0;
  if (e && t.bodySerializer)
    return "serializedBody" in t ? t.serializedBody !== void 0 && t.serializedBody !== "" ? t.serializedBody : null : t.body !== "" ? t.body : null;
  if (e)
    return t.body;
}
const Rt = async (t, e) => {
  const i = typeof e == "function" ? await e(t) : e;
  if (i)
    return t.scheme === "bearer" ? `Bearer ${i}` : t.scheme === "basic" ? `Basic ${btoa(i)}` : i;
}, Je = ({
  allowReserved: t,
  array: e,
  object: i
} = {}) => (o) => {
  const c = [];
  if (o && typeof o == "object")
    for (const a in o) {
      const f = o[a];
      if (f != null)
        if (Array.isArray(f)) {
          const v = Fe({
            allowReserved: t,
            explode: !0,
            name: a,
            style: "form",
            value: f,
            ...e
          });
          v && c.push(v);
        } else if (typeof f == "object") {
          const v = Xe({
            allowReserved: t,
            explode: !0,
            name: a,
            style: "deepObject",
            value: f,
            ...i
          });
          v && c.push(v);
        } else {
          const v = ye({
            allowReserved: t,
            name: a,
            value: f
          });
          v && c.push(v);
        }
    }
  return c.join("&");
}, $t = (t) => {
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
}, It = (t, e) => e ? !!(t.headers.has(e) || t.query?.[e] || t.headers.get("Cookie")?.includes(`${e}=`)) : !1, Wt = async ({
  security: t,
  ...e
}) => {
  for (const i of t) {
    if (It(e, i.name))
      continue;
    const n = await Rt(i, e.auth);
    if (!n)
      continue;
    const o = i.name ?? "Authorization";
    switch (i.in) {
      case "query":
        e.query || (e.query = {}), e.query[o] = n;
        break;
      case "cookie":
        e.headers.append("Cookie", `${o}=${n}`);
        break;
      case "header":
      default:
        e.headers.set(o, n);
        break;
    }
  }
}, Le = (t) => Nt({
  baseUrl: t.baseUrl,
  path: t.path,
  query: t.query,
  querySerializer: typeof t.querySerializer == "function" ? t.querySerializer : Je(t.querySerializer),
  url: t.url
}), Re = (t, e) => {
  const i = { ...t, ...e };
  return i.baseUrl?.endsWith("/") && (i.baseUrl = i.baseUrl.substring(0, i.baseUrl.length - 1)), i.headers = Ye(t.headers, e.headers), i;
}, zt = (t) => {
  const e = [];
  return t.forEach((i, n) => {
    e.push([n, i]);
  }), e;
}, Ye = (...t) => {
  const e = new Headers();
  for (const i of t) {
    if (!i)
      continue;
    const n = i instanceof Headers ? zt(i) : Object.entries(i);
    for (const [o, c] of n)
      if (c === null)
        e.delete(o);
      else if (Array.isArray(c))
        for (const a of c)
          e.append(o, a);
      else c !== void 0 && e.set(
        o,
        typeof c == "object" ? JSON.stringify(c) : c
      );
  }
  return e;
};
class me {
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
    const n = this.getInterceptorIndex(e);
    return this.fns[n] ? (this.fns[n] = i, e) : !1;
  }
  use(e) {
    return this.fns.push(e), this.fns.length - 1;
  }
}
const Kt = () => ({
  error: new me(),
  request: new me(),
  response: new me()
}), Gt = Je({
  allowReserved: !1,
  array: {
    explode: !0,
    style: "form"
  },
  object: {
    explode: !0,
    style: "deepObject"
  }
}), jt = {
  "Content-Type": "application/json"
}, Qe = (t = {}) => ({
  ...Bt,
  headers: jt,
  parseAs: "auto",
  querySerializer: Gt,
  ...t
}), Ht = (t = {}) => {
  let e = Re(Qe(), t);
  const i = () => ({ ...e }), n = (T) => (e = Re(e, T), i()), o = Kt(), c = async (T) => {
    const y = {
      ...e,
      ...T,
      fetch: T.fetch ?? e.fetch ?? globalThis.fetch,
      headers: Ye(e.headers, T.headers),
      serializedBody: void 0
    };
    y.security && await Wt({
      ...y,
      security: y.security
    }), y.requestValidator && await y.requestValidator(y), y.body !== void 0 && y.bodySerializer && (y.serializedBody = y.bodySerializer(y.body)), (y.body === void 0 || y.serializedBody === "") && y.headers.delete("Content-Type");
    const x = Le(y);
    return { opts: y, url: x };
  }, a = async (T) => {
    const { opts: y, url: x } = await c(T), A = {
      redirect: "follow",
      ...y,
      body: Lt(y)
    };
    let m = new Request(x, A);
    for (const r of o.request.fns)
      r && (m = await r(m, y));
    const E = y.fetch;
    let h = await E(m);
    for (const r of o.response.fns)
      r && (h = await r(h, m, y));
    const _ = {
      request: m,
      response: h
    };
    if (h.ok) {
      const r = (y.parseAs === "auto" ? $t(h.headers.get("Content-Type")) : y.parseAs) ?? "json";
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
      let s;
      switch (r) {
        case "arrayBuffer":
        case "blob":
        case "formData":
        case "json":
        case "text":
          s = await h[r]();
          break;
        case "stream":
          return y.responseStyle === "data" ? h.body : {
            data: h.body,
            ..._
          };
      }
      return r === "json" && (y.responseValidator && await y.responseValidator(s), y.responseTransformer && (s = await y.responseTransformer(s))), y.responseStyle === "data" ? s : {
        data: s,
        ..._
      };
    }
    const C = await h.text();
    let w;
    try {
      w = JSON.parse(C);
    } catch {
    }
    const l = w ?? C;
    let p = l;
    for (const r of o.error.fns)
      r && (p = await r(l, h, m, y));
    if (p = p || {}, y.throwOnError)
      throw p;
    return y.responseStyle === "data" ? void 0 : {
      error: p,
      ..._
    };
  }, f = (T) => (y) => a({ ...y, method: T }), v = (T) => async (y) => {
    const { opts: x, url: A } = await c(y);
    return Pt({
      ...x,
      body: x.body,
      headers: x.headers,
      method: T,
      onRequest: async (m, E) => {
        let h = new Request(m, E);
        for (const _ of o.request.fns)
          _ && (h = await _(h, x));
        return h;
      },
      url: A
    });
  };
  return {
    buildUrl: Le,
    connect: f("CONNECT"),
    delete: f("DELETE"),
    get: f("GET"),
    getConfig: i,
    head: f("HEAD"),
    interceptors: o,
    options: f("OPTIONS"),
    patch: f("PATCH"),
    post: f("POST"),
    put: f("PUT"),
    request: a,
    setConfig: n,
    sse: {
      connect: v("CONNECT"),
      delete: v("DELETE"),
      get: v("GET"),
      head: v("HEAD"),
      options: v("OPTIONS"),
      patch: v("PATCH"),
      post: v("POST"),
      put: v("PUT"),
      trace: v("TRACE")
    },
    trace: f("TRACE")
  };
}, M = Ht(Qe({
  baseUrl: "http://localhost:26293",
  throwOnError: !0
}));
class L {
  static previewGridBlock(e) {
    return (e?.client ?? M).post({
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
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheet",
      ...e
    });
  }
  static getGridStylesheets(e) {
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheets",
      ...e
    });
  }
  static previewListBlock(e) {
    return (e?.client ?? M).post({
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
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheet",
      ...e
    });
  }
  static getListStylesheets(e) {
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheets",
      ...e
    });
  }
  static previewRichTextMarkup(e) {
    return (e?.client ?? M).post({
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
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheet",
      ...e
    });
  }
  static getRteStylesheets(e) {
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheets",
      ...e
    });
  }
  static previewSingleBlock(e) {
    return (e?.client ?? M).post({
      url: "/umbraco/block-preview/api/v1/preview/single",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  static getSingleBlockStylesheets(e) {
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/preview/single/stylesheets",
      ...e
    });
  }
  static getSettings(e) {
    return (e?.client ?? M).get({
      url: "/umbraco/block-preview/api/v1/settings",
      ...e
    });
  }
}
const Ze = new bt("BlockPreviewContext");
var Ft = (function() {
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
  function i(m, E, h = {}) {
    const _ = y(m), C = x(E), w = T(_, C, h);
    return f(
      w,
      _,
      C,
      /** @param {MorphContext} ctx */
      (l) => {
        const p = o(l, () => l.morphStyle === "innerHTML" ? (c(l, _, C), Array.from(_.childNodes)) : n(l, _, C));
        return l.pantry.remove(), p;
      }
    );
  }
  function n(m, E, h) {
    const _ = x(E);
    return c(
      m,
      _,
      h,
      // these two optional params are the secret sauce
      E,
      // start point for iteration
      E.nextSibling
      // end point for iteration
    ), Array.from(_.childNodes);
  }
  function o(m, E) {
    if (!m.config.restoreFocus) return E();
    let h = (
      /** @type {HTMLInputElement|HTMLTextAreaElement|null} */
      m.doc.activeElement
    );
    if (!(A.inputElement(h) || A.textAreaElement(h)))
      return E();
    const { id: _, selectionStart: C, selectionEnd: w } = h, l = E();
    if (_ && _ !== m.doc.activeElement?.getAttribute("id") && (h = m.target.querySelector(
      `[id="${CSS.escape(_)}"]`
    ), h?.focus()), h && !h.selectionEnd && w)
      try {
        h.setSelectionRange(C, w);
      } catch {
      }
    return l;
  }
  const c = /* @__PURE__ */ (function() {
    function m(r, s, d, u = null, b = null) {
      A.templateElement(s) && A.templateElement(d) && (s = s.content, d = d.content), u ||= s.firstChild;
      for (const k of d.childNodes) {
        if (u && u != b) {
          const S = h(
            r,
            k,
            u,
            b
          );
          if (S) {
            S !== u && C(r, u, S), a(S, k, r), u = S.nextSibling;
            continue;
          }
        }
        if (A.element(k)) {
          const S = (
            /** @type {String} */
            k.getAttribute("id")
          );
          if (r.persistentIds.has(S)) {
            const P = w(
              s,
              S,
              u,
              r
            );
            a(P, k, r), u = P.nextSibling;
            continue;
          }
        }
        const g = E(
          s,
          k,
          u,
          r
        );
        g && (u = g.nextSibling);
      }
      for (; u && u != b; ) {
        const k = u;
        u = u.nextSibling, _(r, k);
      }
    }
    function E(r, s, d, u) {
      if (u.callbacks.beforeNodeAdded(s) === !1) return null;
      if (u.idMap.has(s)) {
        const b = u.doc.createElementNS(
          /** @type {Element} */
          s.namespaceURI,
          /** @type {Element} */
          s.localName
        );
        return r.insertBefore(b, d), a(b, s, u), u.callbacks.afterNodeAdded(b), b;
      } else {
        const b = u.doc.importNode(s, !0);
        return r.insertBefore(b, d), u.callbacks.afterNodeAdded(b), b;
      }
    }
    const h = /* @__PURE__ */ (function() {
      function r(u, b, k, g) {
        let S = null, P = b.nextSibling, ee = 0, B = k;
        for (; B && B != g; ) {
          if (d(B, b)) {
            if (s(u, B, b))
              return B;
            S === null && (u.idMap.has(B) || (S = B));
          }
          if (S === null && P && d(B, P) && (ee++, P = P.nextSibling, ee >= 2 && (S = void 0)), u.activeElementAndParents.includes(B)) break;
          B = B.nextSibling;
        }
        return S || null;
      }
      function s(u, b, k) {
        let g = u.idMap.get(b), S = u.idMap.get(k);
        if (!S || !g) return !1;
        for (const P of g)
          if (S.has(P))
            return !0;
        return !1;
      }
      function d(u, b) {
        const k = (
          /** @type {Element} */
          u
        ), g = (
          /** @type {Element} */
          b
        );
        return k.nodeType === g.nodeType && k.tagName === g.tagName && // If oldElt has an `id` with possible state and it doesn't match newElt.id then avoid morphing.
        // We'll still match an anonymous node with an IDed newElt, though, because if it got this far,
        // its not persistent, and new nodes can't have any hidden state.
        // We can't use .id because of form input shadowing, and we can't count on .getAttribute's presence because it could be a document-fragment
        (!k.getAttribute?.("id") || k.getAttribute?.("id") === g.getAttribute?.("id"));
      }
      return r;
    })();
    function _(r, s) {
      if (s !== r.pantry)
        if (r.idMap.has(s))
          p(r.pantry, s, null);
        else {
          if (r.callbacks.beforeNodeRemoved(s) === !1) return;
          s.parentNode?.removeChild(s), r.callbacks.afterNodeRemoved(s);
        }
    }
    function C(r, s, d) {
      let u = s;
      for (; u && u !== d; ) {
        let b = (
          /** @type {Node} */
          u
        );
        u = u.nextSibling, _(r, b);
      }
      return u;
    }
    function w(r, s, d, u) {
      const b = `[id="${CSS.escape(s)}"]`, k = (
        /** @type {Element} - will always be found */
        // ctx.target.id unsafe because of form input shadowing
        // ctx.target could be a document fragment which doesn't have `getAttribute`
        u.target.getAttribute?.("id") === s && u.target || u.target.querySelector(b) || u.pantry.querySelector(b)
      );
      return l(k, u), p(r, k, d), k;
    }
    function l(r, s) {
      const d = (
        /** @type {String} */
        r.getAttribute("id")
      );
      for (; r = r.parentNode; ) {
        let u = s.idMap.get(r);
        u && (u.delete(d), u.size || s.idMap.delete(r));
      }
    }
    function p(r, s, d) {
      if (r.moveBefore)
        try {
          r.moveBefore(s, d);
        } catch {
          r.insertBefore(s, d);
        }
      else
        r.insertBefore(s, d);
    }
    return m;
  })(), a = /* @__PURE__ */ (function() {
    function m(l, p, r) {
      return r.ignoreActive && l === r.doc.activeElement ? null : (r.callbacks.beforeNodeMorphed(l, p) === !1 || (A.headElement(l) && r.head.style === "none" || (A.headElement(l) && r.head.style !== "morph" ? v(
        l,
        /** @type {HTMLHeadElement} */
        p,
        r
      ) : (E(l, p, r), w(l, r) || c(r, l, p))), r.callbacks.afterNodeMorphed(l, p)), l);
    }
    function E(l, p, r) {
      let s = p.nodeType;
      if (s === 1) {
        const d = (
          /** @type {Element} */
          l
        ), u = (
          /** @type {Element} */
          p
        ), b = d.attributes, k = u.attributes;
        for (const g of k)
          d.getAttribute(g.name) !== g.value && (C(g.name, d, "update", r) || d.setAttributeNode(
            /** @type {Attr} */
            g.cloneNode()
          ));
        for (let g = b.length - 1; 0 <= g; g--) {
          const S = b[g];
          if (S && !u.hasAttribute(S.name)) {
            if (C(S.name, d, "remove", r))
              continue;
            d.removeAttribute(S.name);
          }
        }
        w(d, r) || h(d, u, r);
      }
      (s === 8 || s === 3) && l.nodeValue !== p.nodeValue && (l.nodeValue = p.nodeValue);
    }
    function h(l, p, r) {
      if (A.inputElement(l) && A.inputElement(p) && p.type !== "file") {
        let s = p.value, d = l.value;
        _(l, p, "checked", r), _(l, p, "disabled", r), p.hasAttribute("value") ? d !== s && (C("value", l, "update", r) || (l.setAttribute("value", s), l.value = s)) : C("value", l, "remove", r) || (l.value = "", l.removeAttribute("value"));
      } else if (A.optionElement(l) && A.optionElement(p))
        _(l, p, "selected", r);
      else if (A.textAreaElement(l) && A.textAreaElement(p)) {
        let s = p.value, d = l.value;
        if (C("value", l, "update", r))
          return;
        s !== d && (l.value = s), l.firstChild && l.firstChild.nodeValue !== s && (l.firstChild.nodeValue = s);
      }
    }
    function _(l, p, r, s) {
      const d = p[r], u = l[r];
      if (d !== u) {
        const b = C(
          r,
          l,
          "update",
          s
        );
        b || (l[r] = p[r]), d ? b || l.setAttribute(r, "") : C(r, l, "remove", s) || l.removeAttribute(r);
      }
    }
    function C(l, p, r, s) {
      return l === "value" && s.ignoreActiveValue && p === s.doc.activeElement ? !0 : s.callbacks.beforeAttributeUpdated(l, p, r) === !1;
    }
    function w(l, p) {
      return !!p.ignoreActiveValue && l === p.doc.activeElement && l !== p.doc.body;
    }
    return m;
  })();
  function f(m, E, h, _) {
    if (m.head.block && m.head.style !== "none") {
      const C = E.querySelector("head"), w = h.querySelector("head");
      if (C && w) {
        const l = v(C, w, m);
        return Promise.all(l).then(() => {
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
  function v(m, E, h) {
    let _ = [], C = [], w = [], l = [], p = /* @__PURE__ */ new Map();
    for (const s of E.children)
      p.set(s.outerHTML, s);
    for (const s of m.children) {
      let d = p.has(s.outerHTML), u = h.head.shouldReAppend(s), b = h.head.shouldPreserve(s);
      d || b ? u ? C.push(s) : (p.delete(s.outerHTML), w.push(s)) : h.head.style === "append" ? u && (C.push(s), l.push(s)) : h.head.shouldRemove(s) !== !1 && C.push(s);
    }
    l.push(...p.values());
    let r = [];
    for (const s of l) {
      let d = (
        /** @type {ChildNode} */
        h.doc.createRange().createContextualFragment(s.outerHTML).firstChild
      );
      if (h.callbacks.beforeNodeAdded(d) !== !1) {
        if ("href" in d && d.href || "src" in d && d.src) {
          let u, b = new Promise(function(k) {
            u = k;
          });
          d.addEventListener("load", function() {
            u();
          }), r.push(b);
        }
        m.appendChild(d), h.callbacks.afterNodeAdded(d), _.push(d);
      }
    }
    for (const s of C)
      h.callbacks.beforeNodeRemoved(s) !== !1 && (m.removeChild(s), h.callbacks.afterNodeRemoved(s));
    return h.head.afterHeadMorphed(m, {
      added: _,
      kept: w,
      removed: C
    }), r;
  }
  const T = /* @__PURE__ */ (function() {
    function m(r, s, d) {
      const { persistentIds: u, idMap: b } = l(r, s), k = E(d), g = k.morphStyle || "outerHTML";
      if (!["innerHTML", "outerHTML"].includes(g))
        throw `Do not understand how to morph style ${g}`;
      if (g === "innerHTML" && !r.append)
        throw `Cannot morph the innerHTML of a ${r.nodeName} node, as it cannot have children`;
      const S = k.head.style || "merge";
      if (!["merge", "append", "morph", "none"].includes(S))
        throw `Do not understand how to morph head style ${S}`;
      const P = r.ownerDocument;
      return {
        target: r,
        newContent: s,
        doc: P,
        config: k,
        morphStyle: g,
        ignoreActive: k.ignoreActive,
        ignoreActiveValue: k.ignoreActiveValue,
        restoreFocus: k.restoreFocus,
        idMap: b,
        persistentIds: u,
        pantry: h(P),
        activeElementAndParents: _(r, P),
        callbacks: k.callbacks,
        head: k.head
      };
    }
    function E(r) {
      let s = Object.assign({}, e);
      return Object.assign(s, r), s.callbacks = Object.assign(
        {},
        e.callbacks,
        r.callbacks
      ), s.head = Object.assign({}, e.head, r.head), s;
    }
    function h(r) {
      const s = r.createElement("div");
      return s.hidden = !0, r.documentElement.append(s), s;
    }
    function _(r, s) {
      let d = [], u = s.activeElement;
      if (u?.tagName !== "BODY" && r.contains(u))
        for (; u && (d.push(u), u !== r); )
          u = u.parentElement;
      return d;
    }
    function C(r) {
      let s = [];
      const d = (
        /** @type {Partial<Element>} */
        r
      );
      for (const b of d.querySelectorAll?.("[id]") ?? []) {
        const k = b.getAttribute("id");
        k && s.push({ elt: b, id: k });
      }
      const u = d.getAttribute?.("id");
      return u && s.push({ elt: (
        /** @type {Element} */
        r
      ), id: u }), s;
    }
    function w(r, s, d, u) {
      for (const { elt: b, id: k } of u)
        if (s.has(k)) {
          let g = b;
          for (; g; ) {
            let S = r.get(g);
            if (S == null && (S = /* @__PURE__ */ new Set(), r.set(g, S)), S.add(k), g === d) break;
            g = g.parentElement;
          }
        }
    }
    function l(r, s) {
      const d = C(r), u = C(s), b = p(d, u);
      let k = /* @__PURE__ */ new Map();
      w(k, b, r, d);
      const g = s.__idiomorphRoot || s;
      return w(k, b, g, u), { persistentIds: b, idMap: k };
    }
    function p(r, s) {
      let d = /* @__PURE__ */ new Set(), u = /* @__PURE__ */ new Map();
      for (const { elt: k, id: g } of r)
        u.has(g) ? d.add(g) : u.set(g, k.tagName);
      let b = /* @__PURE__ */ new Set();
      for (const { elt: k, id: g } of s)
        b.has(g) ? d.add(g) : u.get(g) === k.tagName && b.add(g);
      for (const k of d)
        b.delete(k);
      return d.size && console.warn(
        "[Warning] duplicate ids found during morph, state loss within these elements is possible:",
        Array.from(d)
      ), b;
    }
    return m;
  })(), { normalizeElement: y, normalizeParent: x } = /* @__PURE__ */ (function() {
    const m = /* @__PURE__ */ new WeakSet();
    function E(w) {
      return A.document(w) ? w.documentElement : (
        /** @type {Element} */
        w
      );
    }
    function h(w) {
      if (w == null)
        return document.createElement("div");
      if (typeof w == "string")
        return h(C(w));
      if (m.has(
        /** @type {Element} */
        w
      ))
        return (
          /** @type {Element} */
          w
        );
      if (A.node(w)) {
        if (w.parentNode)
          return (
            /** @type {any} */
            new _(w)
          );
        {
          const l = document.createElement("div");
          return l.append(w), l;
        }
      } else {
        const l = document.createElement("div");
        for (const p of [...w])
          l.append(p);
        return l;
      }
    }
    class _ {
      /** @param {Node} node */
      constructor(l) {
        this.originalNode = l, this.realParentNode = /** @type {Element} */
        l.parentNode, this.previousSibling = l.previousSibling, this.nextSibling = l.nextSibling;
      }
      /** @returns {Node[]} */
      get childNodes() {
        const l = [];
        let p = this.previousSibling ? this.previousSibling.nextSibling : this.realParentNode.firstChild;
        for (; p && p != this.nextSibling; )
          l.push(p), p = p.nextSibling;
        return l;
      }
      /**
       * @param {string} selector
       * @returns {Element[]}
       */
      querySelectorAll(l) {
        return this.childNodes.reduce(
          (p, r) => {
            if (A.element(r)) {
              r.matches(l) && p.push(r);
              const s = r.querySelectorAll(l);
              for (let d = 0; d < s.length; d++)
                p.push(s[d]);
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
      insertBefore(l, p) {
        return this.realParentNode.insertBefore(l, p);
      }
      /**
       * @param {Node} node
       * @param {Node} referenceNode
       * @returns {Node}
       */
      moveBefore(l, p) {
        return this.realParentNode.moveBefore(l, p);
      }
      /**
       * for later use with populateIdMapWithTree to halt upwards iteration
       * @returns {Node}
       */
      get __idiomorphRoot() {
        return this.originalNode;
      }
    }
    function C(w) {
      let l = new DOMParser(), p = w.replace(
        /<svg(\s[^>]*>|>)([\s\S]*?)<\/svg>/gim,
        ""
      );
      if (p.match(/<\/html>/) || p.match(/<\/head>/) || p.match(/<\/body>/)) {
        let r = l.parseFromString(w, "text/html");
        if (r.doctype?.remove(), p.match(/<\/html>/))
          return m.add(r), r;
        {
          let s = r.firstChild;
          return s && m.add(s), s;
        }
      } else {
        let s = (
          /** @type {HTMLTemplateElement} */
          l.parseFromString(
            "<body><template>" + w + "</template></body>",
            "text/html"
          ).body.querySelector("template").content
        );
        return m.add(s), s;
      }
    }
    return { normalizeElement: E, normalizeParent: h };
  })(), A = /* @__PURE__ */ (function() {
    const m = (h) => h instanceof Element || h?.nodeType === Node.ELEMENT_NODE, E = (h, _) => m(h) && h.localName === _ && h.namespaceURI === "http://www.w3.org/1999/xhtml";
    return {
      element: m,
      /** @param {unknown} value @returns {value is Node} */
      node: (h) => h instanceof Node || typeof /** @type {any} */
      h?.nodeType == "number",
      /** @param {Node | null | undefined} value @returns {value is Document} */
      document: (h) => h instanceof Document || h?.nodeType === Node.DOCUMENT_NODE,
      /** @param {Node | null | undefined} value @returns {value is HTMLTemplateElement} */
      templateElement: (h) => E(h, "template"),
      /** @param {Node | null | undefined} value @returns {value is HTMLHeadElement} */
      headElement: (h) => E(h, "head"),
      /** @param {Node | null | undefined} value @returns {value is HTMLInputElement} */
      inputElement: (h) => E(h, "input"),
      /** @param {Node | null | undefined} value @returns {value is HTMLOptionElement} */
      optionElement: (h) => E(h, "option"),
      /** @param {Node | null | undefined} value @returns {value is HTMLTextAreaElement} */
      textAreaElement: (h) => E(h, "textarea")
    };
  })();
  return {
    morph: i,
    defaults: e
  };
})();
function Xt(t, e) {
  Ft.morph(t, e, {
    morphStyle: "innerHTML",
    // Don't overwrite the value of a field the editor is typing into.
    ignoreActiveValue: !0,
    restoreFocus: !0
  });
}
const Jt = 300;
function Yt(t, e, i) {
  const n = (e.areas?.length ?? 0) > 0, o = !t.layoutAreas && !!e.layoutAreas;
  return n && o && i.managerObserved ? { kind: "render", reason: "layout-areas-arrived" } : i.hasMarkup && !!e.layout && (e.layout.columnSpan !== t.layout?.columnSpan || e.layout.rowSpan !== t.layout?.rowSpan) ? { kind: "debounce", reason: "resized", delayMs: Jt } : { kind: "none" };
}
const Qt = 300;
class et {
  #e;
  schedule(e, i) {
    clearTimeout(this.#e), this.#e = setTimeout(i, e);
  }
  cancel() {
    clearTimeout(this.#e);
  }
}
class Zt extends et {
}
var ei = Object.defineProperty, V = (t, e, i, n) => {
  for (var o = void 0, c = t.length - 1, a; c >= 0; c--)
    (a = t[c]) && (o = a(e, i, o) || o);
  return o && ei(e, i, o), o;
};
const ti = ["UUI-ACTION-BAR", "UMB-BLOCK-ACTION", "UMB-BLOCK-SCALE-HANDLER"];
function $e(t) {
  return t.some((n) => n instanceof Element && ti.includes(n.tagName)) ? !t.some(
    (n) => n instanceof Element && n.tagName === "UUI-BUTTON" && (n.getAttribute("href") ?? "").includes("block/edit")
  ) : !1;
}
class U extends mt {
  constructor() {
    super(), this._workspaceContextResolved = !1, this._htmlMarkup = "", this._isLoading = !1, this._error = null, this._stylesheetsAdopted = !1, this._requestId = 0, this._isConnected = !1, this._pointerStartPos = null, this.#e = new et(), this._handleAnchorNavGuard = (e) => {
      $e(e.composedPath()) && e.preventDefault();
    }, this.consumeContext(Ze, async (e) => {
      this._blockPreviewContext = e, this.observeOwnerContentType(), await this.setupContextObservers();
    });
  }
  #e;
  /** The anchor and markup last morphed, so a new anchor (or new markup) is patched once. */
  #t;
  #i;
  connectedCallback() {
    super.connectedCallback(), this._isConnected = !0, this.addEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._isConnected = !1, this.#e.cancel(), this.removeEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  updated(e) {
    super.updated(e), this.#r(), (e.has("content") || e.has("settings")) && (this._htmlMarkup ? this.#e.schedule(Qt, () => this.renderBlockPreview()) : this.renderBlockPreview());
  }
  /**
   * Patches `_htmlMarkup` into the preview anchor instead of replacing it, so scroll,
   * focus, script state and nested area previews survive a refresh. Runs after each
   * Lit update; does nothing unless the anchor or the markup has changed.
   */
  #r() {
    const e = this._previewAnchor;
    if (!e) {
      this.#t = void 0, this.#i = void 0;
      return;
    }
    e === this.#t && this._htmlMarkup === this.#i || (Xt(e, this._htmlMarkup), this.#t = e, this.#i = this._htmlMarkup);
  }
  // region Shared context observers
  observePropertyDataset() {
    this.consumeContext(vt, (e) => {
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
   * Observe the nearest block workspace to resolve the content type that owns the
   * block-editor property. The document/node key still comes from the content
   * workspace (see #297); only the owning content type differs when nested.
   */
  observeOwnerContentType() {
    this.consumeContext(Ve, (e) => {
      e && this.observe(e.content.structure.contentTypeUniques, (i) => {
        const n = i?.[0];
        !n || n === this._ownerContentTypeUnique || (this._ownerContentTypeUnique = n, this._blockContext.documentTypeUnique !== n && (this._blockContext.documentTypeUnique = n, this._blockPreviewContext?.setDocumentTypeUnique(n), this._workspaceContextResolved && this.renderBlockPreview()));
      });
    });
  }
  /**
   * Fallback workspace observation via UMB_BLOCK_WORKSPACE_CONTEXT.
   * Used when the primary workspace context is unavailable (e.g. nested block editing).
   */
  observeBlockWorkspaceFallback() {
    this._workspaceContextResolved || !this._blockPreviewContext || this._blockContext.unique !== "" || this.consumeContext(Ve, async (e) => {
      e && this.observe(e.content.structure.contentTypeUniques, async (i) => {
        const n = i[0];
        !this._isConnected || !n || (this._blockContext.unique = this._blockPreviewContext?.getUnique() ?? "", !this._blockContext.unique && this._blockContext.workspaceEditContentPath && (this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath)), this._blockContext.documentTypeUnique = n, this.observeBlockValue(), await this.fetchAndLoadStylesheets());
      });
    });
  }
  async fetchAndLoadStylesheets() {
    if (this._stylesheetsAdopted || !this._blockPreviewContext) return;
    const e = await this.fetchStylesheets();
    if (e && e.length > 0) {
      const i = await Promise.all(
        e.map((o) => this._blockPreviewContext.getOrCreateStylesheet(o))
      ), n = this.renderRoot;
      n.adoptedStyleSheets = [...n.adoptedStyleSheets, ...i], this._stylesheetsAdopted = !0;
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
    const e = ++this._requestId;
    try {
      const { data: i, error: n } = await this._blockPreviewContext.requestQueue.enqueue(
        () => this.callPreviewApi()
      );
      if (this._requestId !== e) return;
      i != null ? (this._htmlMarkup = i, this._isLoading = !1) : n ? (this._error = _t.isUmbApiError(n) ? n.message : this.localize.term("blockPreview_renderError"), this._isLoading = !1) : this._isLoading = !1;
    } catch (i) {
      if (this._requestId !== e) return;
      this._error = this.localize.term("blockPreview_renderFailed"), this._isLoading = !1, console.error("Block preview error:", i);
    }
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
    if (("pointerType" in e ? e.pointerType : "") !== "") {
      if (!this._pointerStartPos) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
      const c = Math.abs(e.clientX - this._pointerStartPos.x), a = Math.abs(e.clientY - this._pointerStartPos.y);
      if (this._pointerStartPos = null, c > 5 || a > 5) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
    }
    this._pointerStartPos = null;
    const n = e.composedPath();
    if ($e(n)) {
      e.preventDefault(), e.stopPropagation();
      return;
    }
    if (n.filter((c) => c instanceof Element && c.tagName === "A" && c.hasAttribute("data-block-preview-link")).length > 0) {
      e.preventDefault(), e.stopPropagation();
      const c = n.find((a) => a instanceof Element && a.tagName === "A" && a.classList.contains("block-preview-edit"));
      c instanceof Element ? window.history.pushState({}, "", c.getAttribute("href")) : window.history.pushState({}, "", this._blockContext.workspaceEditContentPath);
      return;
    }
  }
  // endregion
  // region Rendering
  render() {
    return te`
            ${this._isLoading && !this._htmlMarkup ? te`<div class="preview-alert preview-alert-info"><uui-loader></uui-loader> <umb-localize key="blockPreview_loading">Loading preview...</umb-localize></div>` : this._error ? te`<div class="preview-alert preview-alert-error" role="alert">${this._error}</div>` : this._htmlMarkup ? te`<a
                            href=${De(this._blockContext.workspaceEditContentPath)}
                            @pointerdown=${this._handlePointerDown}
                            @click=${this._handleClick}
                            aria-label=${this.localize.term("blockPreview_editBlock")}
                            class="block-preview-edit"
							title=${De(this._blockContext.contentElementTypeAlias)}
                            aria-busy=${this._isLoading ? "true" : "false"}
                        ></a>` : yt}
        `;
  }
  static {
    this.styles = [
      fe`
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
V([
  D({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "content");
V([
  D({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], U.prototype, "settings");
V([
  D({ attribute: !1 })
], U.prototype, "contentKey");
V([
  D({ attribute: !1 })
], U.prototype, "config");
V([
  D({ attribute: !1 })
], U.prototype, "unpublished");
V([
  D({ attribute: !1 })
], U.prototype, "icon");
V([
  D({ attribute: !1 })
], U.prototype, "label");
V([
  G()
], U.prototype, "_htmlMarkup");
V([
  G()
], U.prototype, "_isLoading");
V([
  G()
], U.prototype, "_error");
V([
  kt("a.block-preview-edit")
], U.prototype, "_previewAnchor");
class ke {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async previewGridBlock(e, i) {
    return await N(this.#e, L.previewGridBlock({ body: e, query: i }));
  }
  async previewListBlock(e, i) {
    return await N(this.#e, L.previewListBlock({ body: e, query: i }));
  }
  async previewSingleBlock(e, i) {
    return await N(this.#e, L.previewSingleBlock({ body: e, query: i }));
  }
  async previewRichTextMarkup(e, i) {
    return await N(this.#e, L.previewRichTextMarkup({ body: e, query: i }));
  }
  async getGridStylesheets(e) {
    return await N(this.#e, L.getGridStylesheets({ query: e }));
  }
  async getListStylesheets(e) {
    return await N(this.#e, L.getListStylesheets({ query: e }));
  }
  async getSingleBlockStylesheets(e) {
    return await N(this.#e, L.getSingleBlockStylesheets({ query: e }));
  }
  async getRteStylesheets(e) {
    return await N(this.#e, L.getRteStylesheets({ query: e }));
  }
}
class ii {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async getSettings() {
    return await N(this.#e, L.getSettings());
  }
}
class ri extends He {
  #e;
  constructor(e) {
    super(e), this.#e = new ii(e);
  }
  async getSettings() {
    const e = await this.#e.getSettings();
    if (e && e?.data)
      return e.data;
  }
}
var si = Object.defineProperty, ni = Object.getOwnPropertyDescriptor, tt = (t) => {
  throw TypeError(t);
}, it = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? ni(e, i) : e, c = t.length - 1, a; c >= 0; c--)
    (a = t[c]) && (o = (n ? a(e, i, o) : a(o)) || o);
  return n && o && si(e, i, o), o;
}, Ee = (t, e, i) => e.has(t) || tt("Cannot " + i), I = (t, e, i) => (Ee(t, e, "read from private field"), i ? i.call(t) : e.get(t)), ie = (t, e, i) => e.has(t) ? tt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), Ie = (t, e, i, n) => (Ee(t, e, "write to private field"), e.set(t, i), i), j = (t, e, i) => (Ee(t, e, "access private method"), i), H, $, rt, F, ne, st, pe;
const oi = "block-grid-preview";
let Q = class extends U {
  constructor() {
    super(), ie(this, $), ie(this, H), this._blockContext = {
      unique: "",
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
    }, ie(this, F, !1), ie(this, ne, new Zt()), Ie(this, H, new ke(this));
  }
  set blockGridValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockGridValue = e;
  }
  get blockGridValue() {
    return this._blockGridValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await j(this, $, rt).call(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), I(this, ne).cancel();
  }
  observeBlockValue() {
    this.consumeContext(gt, async (t) => {
      t && this.observe(
        q([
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
          n,
          o,
          c,
          a,
          f,
          v
        ]) => {
          const T = this._blockContext.layout?.columnSpan, y = this._blockContext.layout?.rowSpan, x = this._blockContext.layoutAreas;
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = n ?? "", this._blockContext.contentElementTypeAlias = o ?? "", this._blockContext.contentElementTypeKey = c ?? "", this._blockContext.areas = a, this._blockContext.layout = f, this._blockContext.layoutAreas = v, !I(this, F) && this._blockContext.contentUdi && (Ie(this, F, !0), await j(this, $, st).call(this));
          const A = Yt(
            { layoutAreas: x, layout: { columnSpan: T, rowSpan: y } },
            { areas: a, layoutAreas: v, layout: f },
            { hasMarkup: !!this._htmlMarkup, managerObserved: I(this, F) }
          );
          A.kind === "render" ? (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": j(this, $, pe).call(this) }
          }, this.renderBlockPreview()) : A.kind === "debounce" && (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": j(this, $, pe).call(this) }
          }, I(this, ne).schedule(A.delayMs, () => this.renderBlockPreview()));
        }
      );
    });
  }
  async callPreviewApi() {
    return await I(this, H).previewGridBlock(
      JSON.stringify(this.blockGridValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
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
    const { data: t } = await I(this, H).getGridStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
H = /* @__PURE__ */ new WeakMap();
$ = /* @__PURE__ */ new WeakSet();
rt = async function() {
  try {
    await this.getContext(W, { passContextAliasMatches: !0 }), this.consumeContext(W, (t) => {
      t && this.observe(
        q([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      );
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
F = /* @__PURE__ */ new WeakMap();
ne = /* @__PURE__ */ new WeakMap();
st = async function() {
  this.consumeContext(wt, (t) => {
    t && this.observe(
      q([
        t.contents,
        t.settings,
        t.exposes,
        t.propertyAlias
      ]),
      async ([e, i, n, o]) => {
        this._blockContext.blockEditorAlias = o ?? "", this.blockGridValue = {
          contentData: e ?? [],
          settingsData: i ?? [],
          expose: n ?? [],
          layout: { "Umbraco.BlockGrid": j(this, $, pe).call(this) }
        }, this._blockContext.blockIndex = (e ?? []).findIndex((c) => c.key === this._blockContext.contentUdi), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
pe = function() {
  return [
    {
      areas: this._blockContext.areas.map((i) => ({
        key: i.key,
        items: this._blockContext.layoutAreas?.find((o) => o.key === i.key)?.items ?? []
      })),
      columnSpan: this._blockContext.layout?.columnSpan ?? 0,
      rowSpan: this._blockContext.layout?.rowSpan ?? 0,
      // A new block renders before its layout entry arrives (#322), so fall back to the
      // entry's own keys: an empty contentKey can't be read as a Guid on the server.
      contentKey: this._blockContext.layout?.contentKey || this._blockContext.contentUdi,
      settingsKey: this._blockContext.layout?.settingsKey || this._blockContext.settingsUdi || void 0
    }
  ];
};
Q.styles = [
  ...U.styles,
  fe`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
it([
  D({ attribute: !1 })
], Q.prototype, "blockGridValue", 1);
Q = it([
  be(oi)
], Q);
var ai = Object.defineProperty, li = Object.getOwnPropertyDescriptor, nt = (t) => {
  throw TypeError(t);
}, Te = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? li(e, i) : e, c = t.length - 1, a; c >= 0; c--)
    (a = t[c]) && (o = (n ? a(e, i, o) : a(o)) || o);
  return n && o && ai(e, i, o), o;
}, Ae = (t, e, i) => e.has(t) || nt("Cannot " + i), ve = (t, e, i) => (Ae(t, e, "read from private field"), e.get(t)), _e = (t, e, i) => e.has(t) ? nt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), We = (t, e, i, n) => (Ae(t, e, "write to private field"), e.set(t, i), i), ze = (t, e, i) => (Ae(t, e, "access private method"), i), X, oe, ot, ae, at;
const ci = "block-list-preview";
let z = class extends U {
  constructor() {
    super(), _e(this, oe), _e(this, X), this._blockContext = {
      unique: "",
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
    }, _e(this, ae, !1), We(this, X, new ke(this));
  }
  set blockListValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockListValue = e;
  }
  get blockListValue() {
    return this._blockListValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await ze(this, oe, ot).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Ct, (t) => {
      t && this.observe(
        q([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey
        ]),
        async ([
          e,
          i,
          n,
          o,
          c
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = n ?? "", this._blockContext.contentElementTypeAlias = o ?? "", this._blockContext.contentElementTypeKey = c ?? "", !ve(this, ae) && this._blockContext.contentUdi && (We(this, ae, !0), await ze(this, oe, at).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await ve(this, X).previewListBlock(
      JSON.stringify(this.blockListValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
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
    const { data: t } = await ve(this, X).getListStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
X = /* @__PURE__ */ new WeakMap();
oe = /* @__PURE__ */ new WeakSet();
ot = async function() {
  try {
    await this.getContext(W, { passContextAliasMatches: !0 }), this.consumeContext(W, (t) => {
      t && this.observe(
        q([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      );
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
ae = /* @__PURE__ */ new WeakMap();
at = function() {
  this.consumeContext(St, (t) => {
    t && this.observe(
      q([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([
        e,
        i,
        n,
        o,
        c
      ]) => {
        this._blockContext.blockEditorAlias = c ?? "", this.blockListValue = {
          contentData: e?.filter((a) => a.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((a) => a.key === this._blockContext.settingsUdi) ?? [],
          expose: o?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.BlockList": n?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockListValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
z.styles = [
  ...U.styles,
  fe`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
Te([
  G()
], z.prototype, "_blockListValue", 2);
Te([
  D({ attribute: !1 })
], z.prototype, "blockListValue", 1);
z = Te([
  be(ci)
], z);
var ui = Object.defineProperty, hi = Object.getOwnPropertyDescriptor, lt = (t) => {
  throw TypeError(t);
}, xe = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? hi(e, i) : e, c = t.length - 1, a; c >= 0; c--)
    (a = t[c]) && (o = (n ? a(e, i, o) : a(o)) || o);
  return n && o && ui(e, i, o), o;
}, Ue = (t, e, i) => e.has(t) || lt("Cannot " + i), ge = (t, e, i) => (Ue(t, e, "read from private field"), e.get(t)), we = (t, e, i) => e.has(t) ? lt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), Ke = (t, e, i, n) => (Ue(t, e, "write to private field"), e.set(t, i), i), Ge = (t, e, i) => (Ue(t, e, "access private method"), i), J, le, ct, ce, ut;
const di = "block-single-preview";
let K = class extends U {
  constructor() {
    super(), we(this, le), we(this, J), this._blockContext = {
      unique: "",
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
    }, we(this, ce, !1), Ke(this, J, new ke(this));
  }
  set blockSingleValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockSingleValue = e;
  }
  get blockSingleValue() {
    return this._blockSingleValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await Ge(this, le, ct).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Et, (t) => {
      t && this.observe(
        q([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey
        ]),
        async ([
          e,
          i,
          n,
          o,
          c
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = n ?? "", this._blockContext.contentElementTypeAlias = o ?? "", this._blockContext.contentElementTypeKey = c ?? "", ge(this, ce) || (Ke(this, ce, !0), await Ge(this, le, ut).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await ge(this, J).previewSingleBlock(
      JSON.stringify(this.blockSingleValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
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
    const { data: t } = await ge(this, J).getSingleBlockStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
J = /* @__PURE__ */ new WeakMap();
le = /* @__PURE__ */ new WeakSet();
ct = async function() {
  try {
    await this.getContext(W, { passContextAliasMatches: !0 }), this.consumeContext(W, (t) => {
      t && this.observe(
        q([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      );
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
ce = /* @__PURE__ */ new WeakMap();
ut = function() {
  this.consumeContext(Tt, (t) => {
    t && this.observe(
      q([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([
        e,
        i,
        n,
        o,
        c
      ]) => {
        this._blockContext.blockEditorAlias = c ?? "", this.blockSingleValue = {
          contentData: e?.filter((a) => a.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((a) => a.key === this._blockContext.settingsUdi) ?? [],
          expose: o?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.SingleBlock": n?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockSingleValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
K.styles = [
  ...U.styles,
  fe`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
xe([
  G()
], K.prototype, "_blockSingleValue", 2);
xe([
  D({ attribute: !1 })
], K.prototype, "blockSingleValue", 1);
K = xe([
  be(di)
], K);
var pi = Object.defineProperty, fi = Object.getOwnPropertyDescriptor, ht = (t) => {
  throw TypeError(t);
}, Be = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? fi(e, i) : e, c = t.length - 1, a; c >= 0; c--)
    (a = t[c]) && (o = (n ? a(e, i, o) : a(o)) || o);
  return n && o && pi(e, i, o), o;
}, Pe = (t, e, i) => e.has(t) || ht("Cannot " + i), re = (t, e, i) => (Pe(t, e, "read from private field"), e.get(t)), se = (t, e, i) => e.has(t) ? ht("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), Ce = (t, e, i, n) => (Pe(t, e, "write to private field"), e.set(t, i), i), je = (t, e, i) => (Pe(t, e, "access private method"), i), Y, ue, dt, he, de, pt;
const bi = "rich-text-preview";
let Z = class extends U {
  constructor() {
    super(), se(this, ue), se(this, Y), this._blockContext = {
      unique: "",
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
    }, se(this, he, !1), se(this, de, !1), Ce(this, Y, new ke(this));
  }
  set blockRteValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockRteValue = e;
  }
  get blockRteValue() {
    return this._blockRteValue;
  }
  setupContextObservers() {
    this.observePropertyDataset(), this.observeBlockValue(), je(this, ue, dt).call(this);
  }
  observeBlockValue() {
    re(this, he) || (Ce(this, he, !0), this.consumeContext(At, (t) => {
      t != null && this.observe(
        q([
          t.contentKey,
          t.settingsKey,
          t.workspaceEditContentPath,
          t.contentElementTypeAlias,
          t.contentElementTypeKey
        ]),
        async ([
          e,
          i,
          n,
          o,
          c
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = n ?? "", this._blockContext.contentElementTypeAlias = o ?? "", this._blockContext.contentElementTypeKey = c ?? "", !re(this, de) && this._blockContext.contentUdi && (Ce(this, de, !0), await je(this, ue, pt).call(this));
        }
      );
    }));
  }
  async callPreviewApi() {
    return await re(this, Y).previewRichTextMarkup(
      JSON.stringify(this.blockRteValue),
      {
        blockEditorAlias: this._blockContext.blockEditorAlias,
        nodeKey: this._blockContext.unique,
        contentElementAlias: this._blockContext.contentElementTypeAlias,
        documentTypeUnique: this._blockContext.documentTypeUnique,
        culture: this._blockContext.culture
      }
    );
  }
  async fetchStylesheets() {
    const { data: t } = await re(this, Y).getRteStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
};
Y = /* @__PURE__ */ new WeakMap();
ue = /* @__PURE__ */ new WeakSet();
dt = function() {
  try {
    this.consumeContext(Ut, (t) => {
      t && (this._workspaceContextResolved = !0, this.observe(
        q([t.unique, t.contentTypeUnique]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
he = /* @__PURE__ */ new WeakMap();
de = /* @__PURE__ */ new WeakMap();
pt = function() {
  this.consumeContext(xt, (t) => {
    t != null && this.observe(
      q([
        t.contents,
        t.settings,
        t.layouts,
        t.exposes,
        t.propertyAlias
      ]),
      async ([
        e,
        i,
        n,
        o,
        c
      ]) => {
        this._blockContext.blockEditorAlias = c ?? "", this.blockRteValue = {
          contentData: e?.filter((a) => a.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((a) => a.key === this._blockContext.settingsUdi) ?? [],
          expose: o?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.RichText": n?.filter((a) => a.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
Be([
  G()
], Z.prototype, "_blockRteValue", 2);
Be([
  D({ attribute: !1 })
], Z.prototype, "blockRteValue", 1);
Z = Be([
  be(bi)
], Z);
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
    this.#t >= this.#e && await new Promise((i) => {
      this.#i.push(i);
    }), this.#t++;
    try {
      return await e();
    } finally {
      this.#t--, this.#i.length > 0 && this.#i.shift()();
    }
  }
}
class Se extends He {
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
  #i = new Ne("");
  #r = new Ne("");
  constructor(e) {
    super(e);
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
    const i = this.#t.get(e);
    if (i) return i;
    const n = fetch(e).then((o) => o.text()).then((o) => {
      const c = new CSSStyleSheet();
      return c.replaceSync(o), c;
    });
    return this.#t.set(e, n), n;
  }
}
const ki = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BlockPreviewContext: Se,
  default: Se
}, Symbol.toStringTag, { value: "Module" })), mi = [
  {
    type: "globalContext",
    alias: "BlockPreview.Context",
    name: "BlockPreview Context",
    js: () => Promise.resolve().then(() => ki)
  }
], vi = mi, _i = [
  {
    type: "localization",
    alias: "BlockPreview.Localization.En",
    name: "BlockPreview English Localization",
    meta: {
      culture: "en"
    },
    js: () => import("./en-BNTuLdKT.js")
  }
], gi = _i, Ni = async (t, e) => {
  t.consumeContext(ft, async (i) => {
    if (!i) return;
    const n = i.getOpenApiConfiguration();
    M.setConfig({
      baseUrl: n?.base ?? "",
      auth: n?.token ?? void 0,
      credentials: n?.credentials ?? "same-origin"
    }), M.interceptors.request.use(async (f, v) => {
      const T = await n.token();
      return f.headers.set("Authorization", `Bearer ${T}`), f;
    });
    const c = await new ri(t).getSettings();
    let a = [];
    if (c) {
      if (c.blockGrid.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.GridCustomView",
          name: "BlockPreview Grid Custom View",
          element: Q,
          forBlockEditor: "block-grid"
        };
        c.blockGrid.contentTypes?.length !== 0 && (f.forContentTypeAlias = c.blockGrid.contentTypes), a.push(f);
      }
      if (c.blockList.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.ListCustomView",
          name: "BlockPreview List Custom View",
          element: z,
          forBlockEditor: "block-list"
        };
        c.blockList.contentTypes?.length !== 0 && (f.forContentTypeAlias = c.blockList.contentTypes), a.push(f);
      }
      if (c.singleBlock.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.SingleBlockCustomView",
          name: "BlockPreview Single Block Custom View",
          element: K,
          forBlockEditor: "block-single"
        };
        c.singleBlock.contentTypes?.length !== 0 && (f.forContentTypeAlias = c.singleBlock.contentTypes), a.push(f);
      }
      if (c.richText.enabled) {
        let f = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.RichTextCustomView",
          name: "BlockPreview Rich Text Custom View",
          element: Z,
          forBlockEditor: "block-rte"
        };
        c.richText.contentTypes?.length !== 0 && (f.forContentTypeAlias = c.richText.contentTypes), a.push(f);
      }
    }
    e.registerMany([
      ...a,
      ...vi,
      ...gi
    ]), t.provideContext(Ze, new Se(t));
  });
};
export {
  Q as BlockGridPreviewCustomView,
  z as BlockListPreviewCustomView,
  U as BlockPreviewBaseElement,
  K as BlockSinglePreviewCustomView,
  ke as PreviewDataSource,
  Z as RichTextPreviewCustomView,
  ii as SettingsDataSource,
  ri as SettingsRepository,
  $e as isBlockActionNavigation,
  Ni as onInit
};
//# sourceMappingURL=index.js.map
