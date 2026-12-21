import { UMB_AUTH_CONTEXT as bt } from "@umbraco-cms/backoffice/auth";
import { UmbContextToken as ft } from "@umbraco-cms/backoffice/context-api";
import { DOMPurify as kt } from "@umbraco-cms/backoffice/external/dompurify";
import { nothing as yt, html as H, ifDefined as Oe, unsafeHTML as _t, css as ae, property as C, state as L, customElement as le } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_WORKSPACE_CONTEXT as qe } from "@umbraco-cms/backoffice/block";
import { UmbLitElement as wt } from "@umbraco-cms/backoffice/lit-element";
import { UMB_PROPERTY_DATASET_CONTEXT as Ct } from "@umbraco-cms/backoffice/property";
import { UmbApiError as vt, tryExecute as T } from "@umbraco-cms/backoffice/resources";
import { UmbControllerBase as We } from "@umbraco-cms/backoffice/class-api";
import { UMB_BLOCK_GRID_ENTRY_CONTEXT as mt, UMB_BLOCK_GRID_MANAGER_CONTEXT as gt } from "@umbraco-cms/backoffice/block-grid";
import { UMB_CONTENT_WORKSPACE_CONTEXT as q } from "@umbraco-cms/backoffice/content";
import { observeMultiple as _, UmbStringState as De } from "@umbraco-cms/backoffice/observable-api";
import { UMB_BLOCK_LIST_ENTRY_CONTEXT as xt, UMB_BLOCK_LIST_MANAGER_CONTEXT as Et } from "@umbraco-cms/backoffice/block-list";
import { UMB_BLOCK_SINGLE_ENTRY_CONTEXT as Tt, UMB_BLOCK_SINGLE_MANAGER_CONTEXT as St } from "@umbraco-cms/backoffice/block-single";
import { UMB_BLOCK_RTE_ENTRY_CONTEXT as At, UMB_BLOCK_RTE_MANAGER_CONTEXT as Ut } from "@umbraco-cms/backoffice/block-rte";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as Pt } from "@umbraco-cms/backoffice/document";
const Bt = {
  bodySerializer: (t) => JSON.stringify(
    t,
    (e, i) => typeof i == "bigint" ? i.toString() : i
  )
}, Ot = ({
  onRequest: t,
  onSseError: e,
  onSseEvent: i,
  responseTransformer: s,
  responseValidator: r,
  sseDefaultRetryDelay: o,
  sseMaxRetryAttempts: n,
  sseMaxRetryDelay: a,
  sseSleepFn: c,
  url: u,
  ...l
}) => {
  let d;
  const x = c ?? ((h) => new Promise((k) => setTimeout(k, h)));
  return { stream: async function* () {
    let h = o ?? 3e3, k = 0;
    const A = l.signal ?? new AbortController().signal;
    for (; !A.aborted; ) {
      k++;
      const M = l.headers instanceof Headers ? l.headers : new Headers(l.headers);
      d !== void 0 && M.set("Last-Event-ID", d);
      try {
        const U = {
          redirect: "follow",
          ...l,
          body: l.serializedBody,
          headers: M,
          signal: A
        };
        let v = new Request(u, U);
        t && (v = await t(u, U));
        const y = await (l.fetch ?? globalThis.fetch)(v);
        if (!y.ok)
          throw new Error(
            `SSE failed: ${y.status} ${y.statusText}`
          );
        if (!y.body) throw new Error("No body in SSE response");
        const m = y.body.pipeThrough(new TextDecoderStream()).getReader();
        let he = "";
        const Se = () => {
          try {
            m.cancel();
          } catch {
          }
        };
        A.addEventListener("abort", Se);
        try {
          for (; ; ) {
            const { done: ut, value: ht } = await m.read();
            if (ut) break;
            he += ht;
            const Ae = he.split(`

`);
            he = Ae.pop() ?? "";
            for (const dt of Ae) {
              const pt = dt.split(`
`), F = [];
              let Ue;
              for (const w of pt)
                if (w.startsWith("data:"))
                  F.push(w.replace(/^data:\s*/, ""));
                else if (w.startsWith("event:"))
                  Ue = w.replace(/^event:\s*/, "");
                else if (w.startsWith("id:"))
                  d = w.replace(/^id:\s*/, "");
                else if (w.startsWith("retry:")) {
                  const Be = Number.parseInt(
                    w.replace(/^retry:\s*/, ""),
                    10
                  );
                  Number.isNaN(Be) || (h = Be);
                }
              let P, Pe = !1;
              if (F.length) {
                const w = F.join(`
`);
                try {
                  P = JSON.parse(w), Pe = !0;
                } catch {
                  P = w;
                }
              }
              Pe && (r && await r(P), s && (P = await s(P))), i?.({
                data: P,
                event: Ue,
                id: d,
                retry: h
              }), F.length && (yield P);
            }
          }
        } finally {
          A.removeEventListener("abort", Se), m.releaseLock();
        }
        break;
      } catch (U) {
        if (e?.(U), n !== void 0 && k >= n)
          break;
        const v = Math.min(
          h * 2 ** (k - 1),
          a ?? 3e4
        );
        await x(v);
      }
    }
  }() };
}, qt = (t) => {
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
}, Dt = (t) => {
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
}, Vt = (t) => {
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
}, Ge = ({
  allowReserved: t,
  explode: e,
  name: i,
  style: s,
  value: r
}) => {
  if (!e) {
    const a = (t ? r : r.map((c) => encodeURIComponent(c))).join(Dt(s));
    switch (s) {
      case "label":
        return `.${a}`;
      case "matrix":
        return `;${i}=${a}`;
      case "simple":
        return a;
      default:
        return `${i}=${a}`;
    }
  }
  const o = qt(s), n = r.map((a) => s === "label" || s === "simple" ? t ? a : encodeURIComponent(a) : ce({
    allowReserved: t,
    name: i,
    value: a
  })).join(o);
  return s === "label" || s === "matrix" ? o + n : n;
}, ce = ({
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
}, je = ({
  allowReserved: t,
  explode: e,
  name: i,
  style: s,
  value: r,
  valueOnly: o
}) => {
  if (r instanceof Date)
    return o ? r.toISOString() : `${i}=${r.toISOString()}`;
  if (s !== "deepObject" && !e) {
    let c = [];
    Object.entries(r).forEach(([l, d]) => {
      c = [
        ...c,
        l,
        t ? d : encodeURIComponent(d)
      ];
    });
    const u = c.join(",");
    switch (s) {
      case "form":
        return `${i}=${u}`;
      case "label":
        return `.${u}`;
      case "matrix":
        return `;${i}=${u}`;
      default:
        return u;
    }
  }
  const n = Vt(s), a = Object.entries(r).map(
    ([c, u]) => ce({
      allowReserved: t,
      name: s === "deepObject" ? `${i}[${c}]` : c,
      value: u
    })
  ).join(n);
  return s === "label" || s === "matrix" ? n + a : a;
}, Lt = /\{[^{}]+\}/g, Mt = ({ path: t, url: e }) => {
  let i = e;
  const s = e.match(Lt);
  if (s)
    for (const r of s) {
      let o = !1, n = r.substring(1, r.length - 1), a = "simple";
      n.endsWith("*") && (o = !0, n = n.substring(0, n.length - 1)), n.startsWith(".") ? (n = n.substring(1), a = "label") : n.startsWith(";") && (n = n.substring(1), a = "matrix");
      const c = t[n];
      if (c == null)
        continue;
      if (Array.isArray(c)) {
        i = i.replace(
          r,
          Ge({ explode: o, name: n, style: a, value: c })
        );
        continue;
      }
      if (typeof c == "object") {
        i = i.replace(
          r,
          je({
            explode: o,
            name: n,
            style: a,
            value: c,
            valueOnly: !0
          })
        );
        continue;
      }
      if (a === "matrix") {
        i = i.replace(
          r,
          `;${ce({
            name: n,
            value: c
          })}`
        );
        continue;
      }
      const u = encodeURIComponent(
        a === "label" ? `.${c}` : c
      );
      i = i.replace(r, u);
    }
  return i;
}, Nt = ({
  baseUrl: t,
  path: e,
  query: i,
  querySerializer: s,
  url: r
}) => {
  const o = r.startsWith("/") ? r : `/${r}`;
  let n = (t ?? "") + o;
  e && (n = Mt({ path: e, url: n }));
  let a = i ? s(i) : "";
  return a.startsWith("?") && (a = a.substring(1)), a && (n += `?${a}`), n;
};
function $t(t) {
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
}, Fe = ({
  allowReserved: t,
  array: e,
  object: i
} = {}) => (r) => {
  const o = [];
  if (r && typeof r == "object")
    for (const n in r) {
      const a = r[n];
      if (a != null)
        if (Array.isArray(a)) {
          const c = Ge({
            allowReserved: t,
            explode: !0,
            name: n,
            style: "form",
            value: a,
            ...e
          });
          c && o.push(c);
        } else if (typeof a == "object") {
          const c = je({
            allowReserved: t,
            explode: !0,
            name: n,
            style: "deepObject",
            value: a,
            ...i
          });
          c && o.push(c);
        } else {
          const c = ce({
            allowReserved: t,
            name: n,
            value: a
          });
          c && o.push(c);
        }
    }
  return o.join("&");
}, It = (t) => {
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
}, Kt = (t, e) => e ? !!(t.headers.has(e) || t.query?.[e] || t.headers.get("Cookie")?.includes(`${e}=`)) : !1, zt = async ({
  security: t,
  ...e
}) => {
  for (const i of t) {
    if (Kt(e, i.name))
      continue;
    const s = await Rt(i, e.auth);
    if (!s)
      continue;
    const r = i.name ?? "Authorization";
    switch (i.in) {
      case "query":
        e.query || (e.query = {}), e.query[r] = s;
        break;
      case "cookie":
        e.headers.append("Cookie", `${r}=${s}`);
        break;
      case "header":
      default:
        e.headers.set(r, s);
        break;
    }
  }
}, Ve = (t) => Nt({
  baseUrl: t.baseUrl,
  path: t.path,
  query: t.query,
  querySerializer: typeof t.querySerializer == "function" ? t.querySerializer : Fe(t.querySerializer),
  url: t.url
}), Le = (t, e) => {
  const i = { ...t, ...e };
  return i.baseUrl?.endsWith("/") && (i.baseUrl = i.baseUrl.substring(0, i.baseUrl.length - 1)), i.headers = He(t.headers, e.headers), i;
}, Wt = (t) => {
  const e = [];
  return t.forEach((i, s) => {
    e.push([s, i]);
  }), e;
}, He = (...t) => {
  const e = new Headers();
  for (const i of t) {
    if (!i)
      continue;
    const s = i instanceof Headers ? Wt(i) : Object.entries(i);
    for (const [r, o] of s)
      if (o === null)
        e.delete(r);
      else if (Array.isArray(o))
        for (const n of o)
          e.append(r, n);
      else o !== void 0 && e.set(
        r,
        typeof o == "object" ? JSON.stringify(o) : o
      );
  }
  return e;
};
class de {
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
const Gt = () => ({
  error: new de(),
  request: new de(),
  response: new de()
}), jt = Fe({
  allowReserved: !1,
  array: {
    explode: !0,
    style: "form"
  },
  object: {
    explode: !0,
    style: "deepObject"
  }
}), Ft = {
  "Content-Type": "application/json"
}, Xe = (t = {}) => ({
  ...Bt,
  headers: Ft,
  parseAs: "auto",
  querySerializer: jt,
  ...t
}), Ht = (t = {}) => {
  let e = Le(Xe(), t);
  const i = () => ({ ...e }), s = (u) => (e = Le(e, u), i()), r = Gt(), o = async (u) => {
    const l = {
      ...e,
      ...u,
      fetch: u.fetch ?? e.fetch ?? globalThis.fetch,
      headers: He(e.headers, u.headers),
      serializedBody: void 0
    };
    l.security && await zt({
      ...l,
      security: l.security
    }), l.requestValidator && await l.requestValidator(l), l.body !== void 0 && l.bodySerializer && (l.serializedBody = l.bodySerializer(l.body)), (l.body === void 0 || l.serializedBody === "") && l.headers.delete("Content-Type");
    const d = Ve(l);
    return { opts: l, url: d };
  }, n = async (u) => {
    const { opts: l, url: d } = await o(u), x = {
      redirect: "follow",
      ...l,
      body: $t(l)
    };
    let E = new Request(d, x);
    for (const b of r.request.fns)
      b && (E = await b(E, l));
    const j = l.fetch;
    let h = await j(E);
    for (const b of r.response.fns)
      b && (h = await b(h, E, l));
    const k = {
      request: E,
      response: h
    };
    if (h.ok) {
      const b = (l.parseAs === "auto" ? It(h.headers.get("Content-Type")) : l.parseAs) ?? "json";
      if (h.status === 204 || h.headers.get("Content-Length") === "0") {
        let m;
        switch (b) {
          case "arrayBuffer":
          case "blob":
          case "text":
            m = await h[b]();
            break;
          case "formData":
            m = new FormData();
            break;
          case "stream":
            m = h.body;
            break;
          case "json":
          default:
            m = {};
            break;
        }
        return l.responseStyle === "data" ? m : {
          data: m,
          ...k
        };
      }
      let y;
      switch (b) {
        case "arrayBuffer":
        case "blob":
        case "formData":
        case "json":
        case "text":
          y = await h[b]();
          break;
        case "stream":
          return l.responseStyle === "data" ? h.body : {
            data: h.body,
            ...k
          };
      }
      return b === "json" && (l.responseValidator && await l.responseValidator(y), l.responseTransformer && (y = await l.responseTransformer(y))), l.responseStyle === "data" ? y : {
        data: y,
        ...k
      };
    }
    const A = await h.text();
    let M;
    try {
      M = JSON.parse(A);
    } catch {
    }
    const U = M ?? A;
    let v = U;
    for (const b of r.error.fns)
      b && (v = await b(U, h, E, l));
    if (v = v || {}, l.throwOnError)
      throw v;
    return l.responseStyle === "data" ? void 0 : {
      error: v,
      ...k
    };
  }, a = (u) => (l) => n({ ...l, method: u }), c = (u) => async (l) => {
    const { opts: d, url: x } = await o(l);
    return Ot({
      ...d,
      body: d.body,
      headers: d.headers,
      method: u,
      onRequest: async (E, j) => {
        let h = new Request(E, j);
        for (const k of r.request.fns)
          k && (h = await k(h, d));
        return h;
      },
      url: x
    });
  };
  return {
    buildUrl: Ve,
    connect: a("CONNECT"),
    delete: a("DELETE"),
    get: a("GET"),
    getConfig: i,
    head: a("HEAD"),
    interceptors: r,
    options: a("OPTIONS"),
    patch: a("PATCH"),
    post: a("POST"),
    put: a("PUT"),
    request: n,
    setConfig: s,
    sse: {
      connect: c("CONNECT"),
      delete: c("DELETE"),
      get: c("GET"),
      head: c("HEAD"),
      options: c("OPTIONS"),
      patch: c("PATCH"),
      post: c("POST"),
      put: c("PUT"),
      trace: c("TRACE")
    },
    trace: a("TRACE")
  };
}, f = Ht(Xe({
  baseUrl: "http://localhost:26293",
  throwOnError: !0
}));
class S {
  static previewGridBlock(e) {
    return (e?.client ?? f).post({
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
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheet",
      ...e
    });
  }
  static getGridStylesheets(e) {
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheets",
      ...e
    });
  }
  static previewListBlock(e) {
    return (e?.client ?? f).post({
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
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheet",
      ...e
    });
  }
  static getListStylesheets(e) {
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheets",
      ...e
    });
  }
  static previewRichTextMarkup(e) {
    return (e?.client ?? f).post({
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
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheet",
      ...e
    });
  }
  static getRteStylesheets(e) {
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheets",
      ...e
    });
  }
  static previewSingleBlock(e) {
    return (e?.client ?? f).post({
      url: "/umbraco/block-preview/api/v1/preview/single",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  static getSingleBlockStylesheets(e) {
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/preview/single/stylesheets",
      ...e
    });
  }
  static getSettings(e) {
    return (e?.client ?? f).get({
      url: "/umbraco/block-preview/api/v1/settings",
      ...e
    });
  }
}
const Je = new ft("BlockPreviewContext"), Xt = "javascript:;", Jt = "umb-", Yt = ["umb-block-grid-areas-container", "umb-block-grid-entries"], Qt = "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-presentation", we = kt(window);
we.addHook("uponSanitizeAttribute", (t, e) => {
  t.nodeName === "A" && e.attrName === "href" && e.attrValue === Xt && (e.forceKeepAttr = !0);
});
we.addHook("afterSanitizeAttributes", (t) => {
  if (t.nodeName !== "IFRAME") return;
  const e = t;
  let i = Qt;
  Zt(e.getAttribute("src")) && (i += " allow-same-origin"), e.setAttribute("sandbox", i);
});
function Zt(t) {
  if (!t) return !1;
  try {
    return new URL(t, window.location.href).origin !== window.location.origin;
  } catch {
    return !1;
  }
}
function ei(t) {
  return t && we.sanitize(t, {
    // Keep leading <style> elements, which DOMPurify would otherwise drop with the <head>.
    FORCE_BODY: !0,
    ADD_TAGS: ["iframe", "link"],
    ADD_ATTR: ["allow", "allowfullscreen", "area-key", "part", "slot", "frameborder", "loading", "referrerpolicy", "scrolling", "target"],
    // Let web components in block views through, but never the back office's own elements.
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: (e) => {
        const i = e.toLowerCase();
        return !i.startsWith(Jt) || Yt.includes(i);
      },
      attributeNameCheck: (e) => !/^on/i.test(e),
      allowCustomizedBuiltInElements: !1
    }
  });
}
var ti = Object.defineProperty, g = (t, e, i, s) => {
  for (var r = void 0, o = t.length - 1, n; o >= 0; o--)
    (n = t[o]) && (r = n(e, i, r) || r);
  return r && ti(e, i, r), r;
};
const ii = ["UUI-ACTION-BAR", "UMB-BLOCK-ACTION", "UMB-BLOCK-SCALE-HANDLER"];
function Me(t) {
  return t.some((s) => s instanceof Element && ii.includes(s.tagName)) ? !t.some(
    (s) => s instanceof Element && s.tagName === "UUI-BUTTON" && (s.getAttribute("href") ?? "").includes("block/edit")
  ) : !1;
}
class p extends wt {
  constructor() {
    super(), this._workspaceContextResolved = !1, this._htmlMarkup = "", this._isLoading = !1, this._error = null, this._stylesheetsAdopted = !1, this._requestId = 0, this._isConnected = !1, this._pointerStartPos = null, this._handleAnchorNavGuard = (e) => {
      Me(e.composedPath()) && e.preventDefault();
    }, this.consumeContext(Je, async (e) => {
      this._blockPreviewContext = e, this.observeOwnerContentType(), await this.setupContextObservers();
    });
  }
  connectedCallback() {
    super.connectedCallback(), this._isConnected = !0, this.addEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._isConnected = !1, this.removeEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  updated(e) {
    super.updated(e), (e.has("content") || e.has("settings")) && this.renderBlockPreview();
  }
  // region Shared context observers
  observePropertyDataset() {
    this.consumeContext(Ct, (e) => {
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
    this.consumeContext(qe, (e) => {
      e && this.observe(e.content.structure.contentTypeUniques, (i) => {
        const s = i?.[0];
        !s || s === this._ownerContentTypeUnique || (this._ownerContentTypeUnique = s, this._blockContext.documentTypeUnique !== s && (this._blockContext.documentTypeUnique = s, this._blockPreviewContext?.setDocumentTypeUnique(s), this._workspaceContextResolved && this.renderBlockPreview()));
      });
    });
  }
  /**
   * Fallback workspace observation via UMB_BLOCK_WORKSPACE_CONTEXT.
   * Used when the primary workspace context is unavailable (e.g. nested block editing).
   */
  observeBlockWorkspaceFallback() {
    this._workspaceContextResolved || !this._blockPreviewContext || this._blockContext.unique !== "" || this.consumeContext(qe, async (e) => {
      e && this.observe(e.content.structure.contentTypeUniques, async (i) => {
        const s = i[0];
        !this._isConnected || !s || (this._blockContext.unique = this._blockPreviewContext?.getUnique() ?? "", !this._blockContext.unique && this._blockContext.workspaceEditContentPath && (this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath)), this._blockContext.documentTypeUnique = s, this.observeBlockValue(), await this.fetchAndLoadStylesheets());
      });
    });
  }
  async fetchAndLoadStylesheets() {
    if (this._stylesheetsAdopted || !this._blockPreviewContext) return;
    const e = await this.fetchStylesheets();
    if (e && e.length > 0) {
      const i = await Promise.all(
        e.map((r) => this._blockPreviewContext.getOrCreateStylesheet(r))
      ), s = this.renderRoot;
      s.adoptedStyleSheets = [...s.adoptedStyleSheets, ...i], this._stylesheetsAdopted = !0;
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
      const { data: i, error: s } = await this._blockPreviewContext.requestQueue.enqueue(
        () => this.callPreviewApi()
      );
      if (this._requestId !== e) return;
      i != null ? (this._htmlMarkup = ei(i), this._isLoading = !1) : s ? (this._error = vt.isUmbApiError(s) ? s.message : this.localize.term("blockPreview_renderError"), this._isLoading = !1) : this._isLoading = !1;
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
      const o = Math.abs(e.clientX - this._pointerStartPos.x), n = Math.abs(e.clientY - this._pointerStartPos.y);
      if (this._pointerStartPos = null, o > 5 || n > 5) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
    }
    this._pointerStartPos = null;
    const s = e.composedPath();
    if (Me(s)) {
      e.preventDefault(), e.stopPropagation();
      return;
    }
    if (s.filter((o) => o instanceof Element && o.tagName === "A" && o.hasAttribute("data-block-preview-link")).length > 0) {
      e.preventDefault(), e.stopPropagation();
      const o = s.find((n) => n instanceof Element && n.tagName === "A" && n.classList.contains("block-preview-edit"));
      o instanceof Element ? window.history.pushState({}, "", o.getAttribute("href")) : window.history.pushState({}, "", this._blockContext.workspaceEditContentPath);
      return;
    }
  }
  // endregion
  // region Rendering
  render() {
    return H`
            ${this._isLoading ? H`<div class="preview-alert preview-alert-info"><uui-loader></uui-loader> <umb-localize key="blockPreview_loading">Loading preview...</umb-localize></div>` : this._error ? H`<div class="preview-alert preview-alert-error" role="alert">${this._error}</div>` : this._htmlMarkup ? H`<a
                            href=${Oe(this._blockContext.workspaceEditContentPath)}
                            @pointerdown=${this._handlePointerDown}
                            @click=${this._handleClick}
                            aria-label=${this.localize.term("blockPreview_editBlock")}
                            class="block-preview-edit"
							title=${Oe(this._blockContext.contentElementTypeAlias)}
                        >${_t(this._htmlMarkup)}</a>` : yt}
        `;
  }
  static {
    this.styles = [
      ae`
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
g([
  C({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], p.prototype, "content");
g([
  C({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], p.prototype, "settings");
g([
  C({ attribute: !1 })
], p.prototype, "contentKey");
g([
  C({ attribute: !1 })
], p.prototype, "config");
g([
  C({ attribute: !1 })
], p.prototype, "unpublished");
g([
  C({ attribute: !1 })
], p.prototype, "icon");
g([
  C({ attribute: !1 })
], p.prototype, "label");
g([
  L()
], p.prototype, "_htmlMarkup");
g([
  L()
], p.prototype, "_isLoading");
g([
  L()
], p.prototype, "_error");
class ue {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async previewGridBlock(e, i) {
    return await T(this.#e, S.previewGridBlock({ body: e, query: i }));
  }
  async previewListBlock(e, i) {
    return await T(this.#e, S.previewListBlock({ body: e, query: i }));
  }
  async previewSingleBlock(e, i) {
    return await T(this.#e, S.previewSingleBlock({ body: e, query: i }));
  }
  async previewRichTextMarkup(e, i) {
    return await T(this.#e, S.previewRichTextMarkup({ body: e, query: i }));
  }
  async getGridStylesheets(e) {
    return await T(this.#e, S.getGridStylesheets({ query: e }));
  }
  async getListStylesheets(e) {
    return await T(this.#e, S.getListStylesheets({ query: e }));
  }
  async getSingleBlockStylesheets(e) {
    return await T(this.#e, S.getSingleBlockStylesheets({ query: e }));
  }
  async getRteStylesheets(e) {
    return await T(this.#e, S.getRteStylesheets({ query: e }));
  }
}
class si {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async getSettings() {
    return await T(this.#e, S.getSettings());
  }
}
class ri extends We {
  #e;
  constructor(e) {
    super(e), this.#e = new si(e);
  }
  async getSettings() {
    const e = await this.#e.getSettings();
    if (e && e?.data)
      return e.data;
  }
}
const ni = 300;
function oi(t, e, i) {
  const s = (e.areas?.length ?? 0) > 0, r = !t.layoutAreas && !!e.layoutAreas;
  return s && r && i.managerObserved ? { kind: "render", reason: "layout-areas-arrived" } : i.hasMarkup && !!e.layout && (e.layout.columnSpan !== t.layout?.columnSpan || e.layout.rowSpan !== t.layout?.rowSpan) ? { kind: "debounce", reason: "resized", delayMs: ni } : { kind: "none" };
}
class ai {
  #e;
  schedule(e, i) {
    clearTimeout(this.#e), this.#e = setTimeout(i, e);
  }
  cancel() {
    clearTimeout(this.#e);
  }
}
var li = Object.defineProperty, ci = Object.getOwnPropertyDescriptor, Ye = (t) => {
  throw TypeError(t);
}, Qe = (t, e, i, s) => {
  for (var r = s > 1 ? void 0 : s ? ci(e, i) : e, o = t.length - 1, n; o >= 0; o--)
    (n = t[o]) && (r = (s ? n(e, i, r) : n(r)) || r);
  return s && r && li(e, i, r), r;
}, Ce = (t, e, i) => e.has(t) || Ye("Cannot " + i), O = (t, e, i) => (Ce(t, e, "read from private field"), i ? i.call(t) : e.get(t)), X = (t, e, i) => e.has(t) ? Ye("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), Ne = (t, e, i, s) => (Ce(t, e, "write to private field"), e.set(t, i), i), N = (t, e, i) => (Ce(t, e, "access private method"), i), $, B, Ze, R, Q, et, oe;
const ui = "block-grid-preview";
let W = class extends p {
  constructor() {
    super(), X(this, B), X(this, $), this._blockContext = {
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
    }, X(this, R, !1), X(this, Q, new ai()), Ne(this, $, new ue(this));
  }
  set blockGridValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockGridValue = e;
  }
  get blockGridValue() {
    return this._blockGridValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await N(this, B, Ze).call(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), O(this, Q).cancel();
  }
  observeBlockValue() {
    this.consumeContext(mt, async (t) => {
      t && this.observe(
        _([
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
          r,
          o,
          n,
          a,
          c
        ]) => {
          const u = this._blockContext.layout?.columnSpan, l = this._blockContext.layout?.rowSpan, d = this._blockContext.layoutAreas;
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = o ?? "", this._blockContext.areas = n, this._blockContext.layout = a, this._blockContext.layoutAreas = c, !O(this, R) && this._blockContext.contentUdi && (Ne(this, R, !0), await N(this, B, et).call(this));
          const x = oi(
            { layoutAreas: d, layout: { columnSpan: u, rowSpan: l } },
            { areas: n, layoutAreas: c, layout: a },
            { hasMarkup: !!this._htmlMarkup, managerObserved: O(this, R) }
          );
          x.kind === "render" ? (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": N(this, B, oe).call(this) }
          }, this.renderBlockPreview()) : x.kind === "debounce" && (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": N(this, B, oe).call(this) }
          }, O(this, Q).schedule(x.delayMs, () => this.renderBlockPreview()));
        }
      );
    });
  }
  async callPreviewApi() {
    return await O(this, $).previewGridBlock(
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
    const { data: t } = await O(this, $).getGridStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
$ = /* @__PURE__ */ new WeakMap();
B = /* @__PURE__ */ new WeakSet();
Ze = async function() {
  try {
    await this.getContext(q, { passContextAliasMatches: !0 }), this.consumeContext(q, (t) => {
      t && this.observe(
        _([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      );
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
R = /* @__PURE__ */ new WeakMap();
Q = /* @__PURE__ */ new WeakMap();
et = async function() {
  this.consumeContext(gt, (t) => {
    t && this.observe(
      _([
        t.contents,
        t.settings,
        t.exposes,
        t.propertyAlias
      ]),
      async ([e, i, s, r]) => {
        this._blockContext.blockEditorAlias = r ?? "", this.blockGridValue = {
          contentData: e ?? [],
          settingsData: i ?? [],
          expose: s ?? [],
          layout: { "Umbraco.BlockGrid": N(this, B, oe).call(this) }
        }, this._blockContext.blockIndex = (e ?? []).findIndex((o) => o.key === this._blockContext.contentUdi), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
oe = function() {
  return [
    {
      areas: this._blockContext.areas.map((i) => ({
        key: i.key,
        items: this._blockContext.layoutAreas?.find((r) => r.key === i.key)?.items ?? []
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
W.styles = [
  ...p.styles,
  ae`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
Qe([
  C({ attribute: !1 })
], W.prototype, "blockGridValue", 1);
W = Qe([
  le(ui)
], W);
var hi = Object.defineProperty, di = Object.getOwnPropertyDescriptor, tt = (t) => {
  throw TypeError(t);
}, ve = (t, e, i, s) => {
  for (var r = s > 1 ? void 0 : s ? di(e, i) : e, o = t.length - 1, n; o >= 0; o--)
    (n = t[o]) && (r = (s ? n(e, i, r) : n(r)) || r);
  return s && r && hi(e, i, r), r;
}, me = (t, e, i) => e.has(t) || tt("Cannot " + i), pe = (t, e, i) => (me(t, e, "read from private field"), e.get(t)), be = (t, e, i) => e.has(t) ? tt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), $e = (t, e, i, s) => (me(t, e, "write to private field"), e.set(t, i), i), Re = (t, e, i) => (me(t, e, "access private method"), i), I, Z, it, ee, st;
const pi = "block-list-preview";
let D = class extends p {
  constructor() {
    super(), be(this, Z), be(this, I), this._blockContext = {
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
    }, be(this, ee, !1), $e(this, I, new ue(this));
  }
  set blockListValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockListValue = e;
  }
  get blockListValue() {
    return this._blockListValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await Re(this, Z, it).call(this);
  }
  observeBlockValue() {
    this.consumeContext(xt, (t) => {
      t && this.observe(
        _([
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
          r,
          o
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = o ?? "", !pe(this, ee) && this._blockContext.contentUdi && ($e(this, ee, !0), await Re(this, Z, st).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await pe(this, I).previewListBlock(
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
    const { data: t } = await pe(this, I).getListStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
I = /* @__PURE__ */ new WeakMap();
Z = /* @__PURE__ */ new WeakSet();
it = async function() {
  try {
    await this.getContext(q, { passContextAliasMatches: !0 }), this.consumeContext(q, (t) => {
      t && this.observe(
        _([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      );
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
ee = /* @__PURE__ */ new WeakMap();
st = function() {
  this.consumeContext(Et, (t) => {
    t && this.observe(
      _([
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
        r,
        o
      ]) => {
        this._blockContext.blockEditorAlias = o ?? "", this.blockListValue = {
          contentData: e?.filter((n) => n.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((n) => n.key === this._blockContext.settingsUdi) ?? [],
          expose: r?.filter((n) => n.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.BlockList": s?.filter((n) => n.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockListValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
D.styles = [
  ...p.styles,
  ae`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
ve([
  L()
], D.prototype, "_blockListValue", 2);
ve([
  C({ attribute: !1 })
], D.prototype, "blockListValue", 1);
D = ve([
  le(pi)
], D);
var bi = Object.defineProperty, fi = Object.getOwnPropertyDescriptor, rt = (t) => {
  throw TypeError(t);
}, ge = (t, e, i, s) => {
  for (var r = s > 1 ? void 0 : s ? fi(e, i) : e, o = t.length - 1, n; o >= 0; o--)
    (n = t[o]) && (r = (s ? n(e, i, r) : n(r)) || r);
  return s && r && bi(e, i, r), r;
}, xe = (t, e, i) => e.has(t) || rt("Cannot " + i), fe = (t, e, i) => (xe(t, e, "read from private field"), e.get(t)), ke = (t, e, i) => e.has(t) ? rt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), Ie = (t, e, i, s) => (xe(t, e, "write to private field"), e.set(t, i), i), Ke = (t, e, i) => (xe(t, e, "access private method"), i), K, te, nt, ie, ot;
const ki = "block-single-preview";
let V = class extends p {
  constructor() {
    super(), ke(this, te), ke(this, K), this._blockContext = {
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
    }, ke(this, ie, !1), Ie(this, K, new ue(this));
  }
  set blockSingleValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockSingleValue = e;
  }
  get blockSingleValue() {
    return this._blockSingleValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await Ke(this, te, nt).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Tt, (t) => {
      t && this.observe(
        _([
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
          r,
          o
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = o ?? "", fe(this, ie) || (Ie(this, ie, !0), await Ke(this, te, ot).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await fe(this, K).previewSingleBlock(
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
    const { data: t } = await fe(this, K).getSingleBlockStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
K = /* @__PURE__ */ new WeakMap();
te = /* @__PURE__ */ new WeakSet();
nt = async function() {
  try {
    await this.getContext(q, { passContextAliasMatches: !0 }), this.consumeContext(q, (t) => {
      t && this.observe(
        _([t.unique, t.structure.contentTypeUniques]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i?.[0]);
        }
      );
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
ie = /* @__PURE__ */ new WeakMap();
ot = function() {
  this.consumeContext(St, (t) => {
    t && this.observe(
      _([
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
        r,
        o
      ]) => {
        this._blockContext.blockEditorAlias = o ?? "", this.blockSingleValue = {
          contentData: e?.filter((n) => n.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((n) => n.key === this._blockContext.settingsUdi) ?? [],
          expose: r?.filter((n) => n.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.SingleBlock": s?.filter((n) => n.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockSingleValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
V.styles = [
  ...p.styles,
  ae`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
ge([
  L()
], V.prototype, "_blockSingleValue", 2);
ge([
  C({ attribute: !1 })
], V.prototype, "blockSingleValue", 1);
V = ge([
  le(ki)
], V);
var yi = Object.defineProperty, _i = Object.getOwnPropertyDescriptor, at = (t) => {
  throw TypeError(t);
}, Ee = (t, e, i, s) => {
  for (var r = s > 1 ? void 0 : s ? _i(e, i) : e, o = t.length - 1, n; o >= 0; o--)
    (n = t[o]) && (r = (s ? n(e, i, r) : n(r)) || r);
  return s && r && yi(e, i, r), r;
}, Te = (t, e, i) => e.has(t) || at("Cannot " + i), J = (t, e, i) => (Te(t, e, "read from private field"), e.get(t)), Y = (t, e, i) => e.has(t) ? at("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, i), ye = (t, e, i, s) => (Te(t, e, "write to private field"), e.set(t, i), i), ze = (t, e, i) => (Te(t, e, "access private method"), i), z, se, lt, re, ne, ct;
const wi = "rich-text-preview";
let G = class extends p {
  constructor() {
    super(), Y(this, se), Y(this, z), this._blockContext = {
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
    }, Y(this, re, !1), Y(this, ne, !1), ye(this, z, new ue(this));
  }
  set blockRteValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockRteValue = e;
  }
  get blockRteValue() {
    return this._blockRteValue;
  }
  setupContextObservers() {
    this.observePropertyDataset(), this.observeBlockValue(), ze(this, se, lt).call(this);
  }
  observeBlockValue() {
    J(this, re) || (ye(this, re, !0), this.consumeContext(At, (t) => {
      t != null && this.observe(
        _([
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
          r,
          o
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = i ?? "", this._blockContext.workspaceEditContentPath = s ?? "", this._blockContext.contentElementTypeAlias = r ?? "", this._blockContext.contentElementTypeKey = o ?? "", !J(this, ne) && this._blockContext.contentUdi && (ye(this, ne, !0), await ze(this, se, ct).call(this));
        }
      );
    }));
  }
  async callPreviewApi() {
    return await J(this, z).previewRichTextMarkup(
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
    const { data: t } = await J(this, z).getRteStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
};
z = /* @__PURE__ */ new WeakMap();
se = /* @__PURE__ */ new WeakSet();
lt = function() {
  try {
    this.consumeContext(Pt, (t) => {
      t && (this._workspaceContextResolved = !0, this.observe(
        _([t.unique, t.contentTypeUnique]),
        async ([e, i]) => {
          await this.handleWorkspaceData(e?.toString(), i);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
re = /* @__PURE__ */ new WeakMap();
ne = /* @__PURE__ */ new WeakMap();
ct = function() {
  this.consumeContext(Ut, (t) => {
    t != null && this.observe(
      _([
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
        r,
        o
      ]) => {
        this._blockContext.blockEditorAlias = o ?? "", this.blockRteValue = {
          contentData: e?.filter((n) => n.key === this._blockContext.contentUdi) ?? [],
          settingsData: i?.filter((n) => n.key === this._blockContext.settingsUdi) ?? [],
          expose: r?.filter((n) => n.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.RichText": s?.filter((n) => n.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
Ee([
  L()
], G.prototype, "_blockRteValue", 2);
Ee([
  C({ attribute: !1 })
], G.prototype, "blockRteValue", 1);
G = Ee([
  le(wi)
], G);
class Ci {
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
class _e extends We {
  #e = new Ci(3);
  #t = /* @__PURE__ */ new Map();
  /** Shared concurrency-limited queue for preview API requests. */
  get requestQueue() {
    return this.#e;
  }
  // Node key cache used as a fallback when a preview cannot reach its content
  // workspace directly (e.g. when nested inside another block, whose workspace
  // context shadows the document workspace under the shared 'UmbWorkspaceContext'
  // alias).
  #i = new De("");
  #s = new De("");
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
    return this.#s.getValue();
  }
  async setDocumentTypeUnique(e) {
    e !== "" && this.#s.setValue(e);
  }
  getOrCreateStylesheet(e) {
    const i = this.#t.get(e);
    if (i) return i;
    const s = fetch(e).then((r) => r.text()).then((r) => {
      const o = new CSSStyleSheet();
      return o.replaceSync(r), o;
    });
    return this.#t.set(e, s), s;
  }
}
const vi = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BlockPreviewContext: _e,
  default: _e
}, Symbol.toStringTag, { value: "Module" })), mi = [
  {
    type: "globalContext",
    alias: "BlockPreview.Context",
    name: "BlockPreview Context",
    js: () => Promise.resolve().then(() => vi)
  }
], gi = mi, xi = [
  {
    type: "localization",
    alias: "BlockPreview.Localization.En",
    name: "BlockPreview English Localization",
    meta: {
      culture: "en"
    },
    js: () => import("./en-BNTuLdKT.js")
  }
], Ei = xi, Ki = async (t, e) => {
  t.consumeContext(bt, async (i) => {
    if (!i) return;
    const s = i.getOpenApiConfiguration();
    f.setConfig({
      baseUrl: s?.base ?? "",
      auth: s?.token ?? void 0,
      credentials: s?.credentials ?? "same-origin"
    }), f.interceptors.request.use(async (a, c) => {
      const u = await s.token();
      return a.headers.set("Authorization", `Bearer ${u}`), a;
    });
    const o = await new ri(t).getSettings();
    let n = [];
    if (o) {
      if (o.blockGrid.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.GridCustomView",
          name: "BlockPreview Grid Custom View",
          element: W,
          forBlockEditor: "block-grid"
        };
        o.blockGrid.contentTypes?.length !== 0 && (a.forContentTypeAlias = o.blockGrid.contentTypes), n.push(a);
      }
      if (o.blockList.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.ListCustomView",
          name: "BlockPreview List Custom View",
          element: D,
          forBlockEditor: "block-list"
        };
        o.blockList.contentTypes?.length !== 0 && (a.forContentTypeAlias = o.blockList.contentTypes), n.push(a);
      }
      if (o.singleBlock.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.SingleBlockCustomView",
          name: "BlockPreview Single Block Custom View",
          element: V,
          forBlockEditor: "block-single"
        };
        o.singleBlock.contentTypes?.length !== 0 && (a.forContentTypeAlias = o.singleBlock.contentTypes), n.push(a);
      }
      if (o.richText.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.RichTextCustomView",
          name: "BlockPreview Rich Text Custom View",
          element: G,
          forBlockEditor: "block-rte"
        };
        o.richText.contentTypes?.length !== 0 && (a.forContentTypeAlias = o.richText.contentTypes), n.push(a);
      }
    }
    e.registerMany([
      ...n,
      ...gi,
      ...Ei
    ]), t.provideContext(Je, new _e(t));
  });
};
export {
  W as BlockGridPreviewCustomView,
  D as BlockListPreviewCustomView,
  p as BlockPreviewBaseElement,
  V as BlockSinglePreviewCustomView,
  ue as PreviewDataSource,
  G as RichTextPreviewCustomView,
  si as SettingsDataSource,
  ri as SettingsRepository,
  Me as isBlockActionNavigation,
  Ki as onInit
};
//# sourceMappingURL=index.js.map
