import { UMB_AUTH_CONTEXT as bt } from "@umbraco-cms/backoffice/auth";
import { UmbContextToken as yt } from "@umbraco-cms/backoffice/context-api";
import { nothing as kt, html as J, ifDefined as Be, unsafeHTML as ft, css as ce, property as m, state as L, customElement as le } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_WORKSPACE_CONTEXT as qe } from "@umbraco-cms/backoffice/block";
import { UMB_PARENT_ENTITY_CONTEXT as _t } from "@umbraco-cms/backoffice/entity";
import { UmbLitElement as vt } from "@umbraco-cms/backoffice/lit-element";
import { UMB_PROPERTY_DATASET_CONTEXT as mt } from "@umbraco-cms/backoffice/property";
import { UmbApiError as Ct, tryExecute as g } from "@umbraco-cms/backoffice/resources";
import { observeMultiple as f, UmbStringState as De } from "@umbraco-cms/backoffice/observable-api";
import { UmbControllerBase as Ge } from "@umbraco-cms/backoffice/class-api";
import { UMB_BLOCK_GRID_ENTRY_CONTEXT as wt, UMB_BLOCK_GRID_MANAGER_CONTEXT as gt } from "@umbraco-cms/backoffice/block-grid";
import { UMB_CONTENT_WORKSPACE_CONTEXT as D } from "@umbraco-cms/backoffice/content";
import { UMB_BLOCK_LIST_ENTRY_CONTEXT as xt, UMB_BLOCK_LIST_MANAGER_CONTEXT as Tt } from "@umbraco-cms/backoffice/block-list";
import { UMB_BLOCK_SINGLE_ENTRY_CONTEXT as Et, UMB_BLOCK_SINGLE_MANAGER_CONTEXT as St } from "@umbraco-cms/backoffice/block-single";
import { UMB_BLOCK_RTE_ENTRY_CONTEXT as Ut, UMB_BLOCK_RTE_MANAGER_CONTEXT as Pt } from "@umbraco-cms/backoffice/block-rte";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT as At } from "@umbraco-cms/backoffice/document";
const Bt = {
  bodySerializer: (t) => JSON.stringify(
    t,
    (e, s) => typeof s == "bigint" ? s.toString() : s
  )
}, qt = ({
  onRequest: t,
  onSseError: e,
  onSseEvent: s,
  responseTransformer: i,
  responseValidator: n,
  sseDefaultRetryDelay: r,
  sseMaxRetryAttempts: o,
  sseMaxRetryDelay: a,
  sseSleepFn: l,
  url: u,
  ...c
}) => {
  let d;
  const E = l ?? ((h) => new Promise((k) => setTimeout(k, h)));
  return { stream: async function* () {
    let h = r ?? 3e3, k = 0;
    const U = c.signal ?? new AbortController().signal;
    for (; !U.aborted; ) {
      k++;
      const N = c.headers instanceof Headers ? c.headers : new Headers(c.headers);
      d !== void 0 && N.set("Last-Event-ID", d);
      try {
        const P = {
          redirect: "follow",
          ...c,
          body: c.serializedBody,
          headers: N,
          signal: U
        };
        let C = new Request(u, P);
        t && (C = await t(u, P));
        const _ = await (c.fetch ?? globalThis.fetch)(C);
        if (!_.ok)
          throw new Error(
            `SSE failed: ${_.status} ${_.statusText}`
          );
        if (!_.body) throw new Error("No body in SSE response");
        const w = _.body.pipeThrough(new TextDecoderStream()).getReader();
        let he = "";
        const Ee = () => {
          try {
            w.cancel();
          } catch {
          }
        };
        U.addEventListener("abort", Ee);
        try {
          for (; ; ) {
            const { done: ut, value: ht } = await w.read();
            if (ut) break;
            he += ht;
            const Se = he.split(`

`);
            he = Se.pop() ?? "";
            for (const dt of Se) {
              const pt = dt.split(`
`), H = [];
              let Ue;
              for (const v of pt)
                if (v.startsWith("data:"))
                  H.push(v.replace(/^data:\s*/, ""));
                else if (v.startsWith("event:"))
                  Ue = v.replace(/^event:\s*/, "");
                else if (v.startsWith("id:"))
                  d = v.replace(/^id:\s*/, "");
                else if (v.startsWith("retry:")) {
                  const Ae = Number.parseInt(
                    v.replace(/^retry:\s*/, ""),
                    10
                  );
                  Number.isNaN(Ae) || (h = Ae);
                }
              let A, Pe = !1;
              if (H.length) {
                const v = H.join(`
`);
                try {
                  A = JSON.parse(v), Pe = !0;
                } catch {
                  A = v;
                }
              }
              Pe && (n && await n(A), i && (A = await i(A))), s?.({
                data: A,
                event: Ue,
                id: d,
                retry: h
              }), H.length && (yield A);
            }
          }
        } finally {
          U.removeEventListener("abort", Ee), w.releaseLock();
        }
        break;
      } catch (P) {
        if (e?.(P), o !== void 0 && k >= o)
          break;
        const C = Math.min(
          h * 2 ** (k - 1),
          a ?? 3e4
        );
        await E(C);
      }
    }
  }() };
}, Dt = (t) => {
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
}, Vt = (t) => {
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
}, ze = ({
  allowReserved: t,
  explode: e,
  name: s,
  style: i,
  value: n
}) => {
  if (!e) {
    const a = (t ? n : n.map((l) => encodeURIComponent(l))).join(Vt(i));
    switch (i) {
      case "label":
        return `.${a}`;
      case "matrix":
        return `;${s}=${a}`;
      case "simple":
        return a;
      default:
        return `${s}=${a}`;
    }
  }
  const r = Dt(i), o = n.map((a) => i === "label" || i === "simple" ? t ? a : encodeURIComponent(a) : ue({
    allowReserved: t,
    name: s,
    value: a
  })).join(r);
  return i === "label" || i === "matrix" ? r + o : o;
}, ue = ({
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
}, je = ({
  allowReserved: t,
  explode: e,
  name: s,
  style: i,
  value: n,
  valueOnly: r
}) => {
  if (n instanceof Date)
    return r ? n.toISOString() : `${s}=${n.toISOString()}`;
  if (i !== "deepObject" && !e) {
    let l = [];
    Object.entries(n).forEach(([c, d]) => {
      l = [
        ...l,
        c,
        t ? d : encodeURIComponent(d)
      ];
    });
    const u = l.join(",");
    switch (i) {
      case "form":
        return `${s}=${u}`;
      case "label":
        return `.${u}`;
      case "matrix":
        return `;${s}=${u}`;
      default:
        return u;
    }
  }
  const o = Ot(i), a = Object.entries(n).map(
    ([l, u]) => ue({
      allowReserved: t,
      name: i === "deepObject" ? `${s}[${l}]` : l,
      value: u
    })
  ).join(o);
  return i === "label" || i === "matrix" ? o + a : a;
}, Lt = /\{[^{}]+\}/g, Nt = ({ path: t, url: e }) => {
  let s = e;
  const i = e.match(Lt);
  if (i)
    for (const n of i) {
      let r = !1, o = n.substring(1, n.length - 1), a = "simple";
      o.endsWith("*") && (r = !0, o = o.substring(0, o.length - 1)), o.startsWith(".") ? (o = o.substring(1), a = "label") : o.startsWith(";") && (o = o.substring(1), a = "matrix");
      const l = t[o];
      if (l == null)
        continue;
      if (Array.isArray(l)) {
        s = s.replace(
          n,
          ze({ explode: r, name: o, style: a, value: l })
        );
        continue;
      }
      if (typeof l == "object") {
        s = s.replace(
          n,
          je({
            explode: r,
            name: o,
            style: a,
            value: l,
            valueOnly: !0
          })
        );
        continue;
      }
      if (a === "matrix") {
        s = s.replace(
          n,
          `;${ue({
            name: o,
            value: l
          })}`
        );
        continue;
      }
      const u = encodeURIComponent(
        a === "label" ? `.${l}` : l
      );
      s = s.replace(n, u);
    }
  return s;
}, $t = ({
  baseUrl: t,
  path: e,
  query: s,
  querySerializer: i,
  url: n
}) => {
  const r = n.startsWith("/") ? n : `/${n}`;
  let o = (t ?? "") + r;
  e && (o = Nt({ path: e, url: o }));
  let a = s ? i(s) : "";
  return a.startsWith("?") && (a = a.substring(1)), a && (o += `?${a}`), o;
};
function Mt(t) {
  const e = t.body !== void 0;
  if (e && t.bodySerializer)
    return "serializedBody" in t ? t.serializedBody !== void 0 && t.serializedBody !== "" ? t.serializedBody : null : t.body !== "" ? t.body : null;
  if (e)
    return t.body;
}
const Kt = async (t, e) => {
  const s = typeof e == "function" ? await e(t) : e;
  if (s)
    return t.scheme === "bearer" ? `Bearer ${s}` : t.scheme === "basic" ? `Basic ${btoa(s)}` : s;
}, Xe = ({
  allowReserved: t,
  array: e,
  object: s
} = {}) => (n) => {
  const r = [];
  if (n && typeof n == "object")
    for (const o in n) {
      const a = n[o];
      if (a != null)
        if (Array.isArray(a)) {
          const l = ze({
            allowReserved: t,
            explode: !0,
            name: o,
            style: "form",
            value: a,
            ...e
          });
          l && r.push(l);
        } else if (typeof a == "object") {
          const l = je({
            allowReserved: t,
            explode: !0,
            name: o,
            style: "deepObject",
            value: a,
            ...s
          });
          l && r.push(l);
        } else {
          const l = ue({
            allowReserved: t,
            name: o,
            value: a
          });
          l && r.push(l);
        }
    }
  return r.join("&");
}, Rt = (t) => {
  if (!t)
    return "stream";
  const e = t.split(";")[0]?.trim();
  if (e) {
    if (e.startsWith("application/json") || e.endsWith("+json"))
      return "json";
    if (e === "multipart/form-data")
      return "formData";
    if (["application/", "audio/", "image/", "video/"].some(
      (s) => e.startsWith(s)
    ))
      return "blob";
    if (e.startsWith("text/"))
      return "text";
  }
}, It = (t, e) => e ? !!(t.headers.has(e) || t.query?.[e] || t.headers.get("Cookie")?.includes(`${e}=`)) : !1, Wt = async ({
  security: t,
  ...e
}) => {
  for (const s of t) {
    if (It(e, s.name))
      continue;
    const i = await Kt(s, e.auth);
    if (!i)
      continue;
    const n = s.name ?? "Authorization";
    switch (s.in) {
      case "query":
        e.query || (e.query = {}), e.query[n] = i;
        break;
      case "cookie":
        e.headers.append("Cookie", `${n}=${i}`);
        break;
      case "header":
      default:
        e.headers.set(n, i);
        break;
    }
  }
}, Ve = (t) => $t({
  baseUrl: t.baseUrl,
  path: t.path,
  query: t.query,
  querySerializer: typeof t.querySerializer == "function" ? t.querySerializer : Xe(t.querySerializer),
  url: t.url
}), Oe = (t, e) => {
  const s = { ...t, ...e };
  return s.baseUrl?.endsWith("/") && (s.baseUrl = s.baseUrl.substring(0, s.baseUrl.length - 1)), s.headers = He(t.headers, e.headers), s;
}, Gt = (t) => {
  const e = [];
  return t.forEach((s, i) => {
    e.push([i, s]);
  }), e;
}, He = (...t) => {
  const e = new Headers();
  for (const s of t) {
    if (!s)
      continue;
    const i = s instanceof Headers ? Gt(s) : Object.entries(s);
    for (const [n, r] of i)
      if (r === null)
        e.delete(n);
      else if (Array.isArray(r))
        for (const o of r)
          e.append(n, o);
      else r !== void 0 && e.set(
        n,
        typeof r == "object" ? JSON.stringify(r) : r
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
const zt = () => ({
  error: new de(),
  request: new de(),
  response: new de()
}), jt = Xe({
  allowReserved: !1,
  array: {
    explode: !0,
    style: "form"
  },
  object: {
    explode: !0,
    style: "deepObject"
  }
}), Xt = {
  "Content-Type": "application/json"
}, Je = (t = {}) => ({
  ...Bt,
  headers: Xt,
  parseAs: "auto",
  querySerializer: jt,
  ...t
}), Ht = (t = {}) => {
  let e = Oe(Je(), t);
  const s = () => ({ ...e }), i = (u) => (e = Oe(e, u), s()), n = zt(), r = async (u) => {
    const c = {
      ...e,
      ...u,
      fetch: u.fetch ?? e.fetch ?? globalThis.fetch,
      headers: He(e.headers, u.headers),
      serializedBody: void 0
    };
    c.security && await Wt({
      ...c,
      security: c.security
    }), c.requestValidator && await c.requestValidator(c), c.body !== void 0 && c.bodySerializer && (c.serializedBody = c.bodySerializer(c.body)), (c.body === void 0 || c.serializedBody === "") && c.headers.delete("Content-Type");
    const d = Ve(c);
    return { opts: c, url: d };
  }, o = async (u) => {
    const { opts: c, url: d } = await r(u), E = {
      redirect: "follow",
      ...c,
      body: Mt(c)
    };
    let S = new Request(d, E);
    for (const b of n.request.fns)
      b && (S = await b(S, c));
    const X = c.fetch;
    let h = await X(S);
    for (const b of n.response.fns)
      b && (h = await b(h, S, c));
    const k = {
      request: S,
      response: h
    };
    if (h.ok) {
      const b = (c.parseAs === "auto" ? Rt(h.headers.get("Content-Type")) : c.parseAs) ?? "json";
      if (h.status === 204 || h.headers.get("Content-Length") === "0") {
        let w;
        switch (b) {
          case "arrayBuffer":
          case "blob":
          case "text":
            w = await h[b]();
            break;
          case "formData":
            w = new FormData();
            break;
          case "stream":
            w = h.body;
            break;
          case "json":
          default:
            w = {};
            break;
        }
        return c.responseStyle === "data" ? w : {
          data: w,
          ...k
        };
      }
      let _;
      switch (b) {
        case "arrayBuffer":
        case "blob":
        case "formData":
        case "json":
        case "text":
          _ = await h[b]();
          break;
        case "stream":
          return c.responseStyle === "data" ? h.body : {
            data: h.body,
            ...k
          };
      }
      return b === "json" && (c.responseValidator && await c.responseValidator(_), c.responseTransformer && (_ = await c.responseTransformer(_))), c.responseStyle === "data" ? _ : {
        data: _,
        ...k
      };
    }
    const U = await h.text();
    let N;
    try {
      N = JSON.parse(U);
    } catch {
    }
    const P = N ?? U;
    let C = P;
    for (const b of n.error.fns)
      b && (C = await b(P, h, S, c));
    if (C = C || {}, c.throwOnError)
      throw C;
    return c.responseStyle === "data" ? void 0 : {
      error: C,
      ...k
    };
  }, a = (u) => (c) => o({ ...c, method: u }), l = (u) => async (c) => {
    const { opts: d, url: E } = await r(c);
    return qt({
      ...d,
      body: d.body,
      headers: d.headers,
      method: u,
      onRequest: async (S, X) => {
        let h = new Request(S, X);
        for (const k of n.request.fns)
          k && (h = await k(h, d));
        return h;
      },
      url: E
    });
  };
  return {
    buildUrl: Ve,
    connect: a("CONNECT"),
    delete: a("DELETE"),
    get: a("GET"),
    getConfig: s,
    head: a("HEAD"),
    interceptors: n,
    options: a("OPTIONS"),
    patch: a("PATCH"),
    post: a("POST"),
    put: a("PUT"),
    request: o,
    setConfig: i,
    sse: {
      connect: l("CONNECT"),
      delete: l("DELETE"),
      get: l("GET"),
      head: l("HEAD"),
      options: l("OPTIONS"),
      patch: l("PATCH"),
      post: l("POST"),
      put: l("PUT"),
      trace: l("TRACE")
    },
    trace: a("TRACE")
  };
}, y = Ht(Je({
  baseUrl: "http://localhost:26293",
  throwOnError: !0
}));
class x {
  static previewGridBlock(e) {
    return (e?.client ?? y).post({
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
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheet",
      ...e
    });
  }
  static getGridStylesheets(e) {
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/preview/grid/stylesheets",
      ...e
    });
  }
  static previewListBlock(e) {
    return (e?.client ?? y).post({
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
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheet",
      ...e
    });
  }
  static getListStylesheets(e) {
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/preview/list/stylesheets",
      ...e
    });
  }
  static previewRichTextMarkup(e) {
    return (e?.client ?? y).post({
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
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheet",
      ...e
    });
  }
  static getRteStylesheets(e) {
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/preview/rte/stylesheets",
      ...e
    });
  }
  static previewSingleBlock(e) {
    return (e?.client ?? y).post({
      url: "/umbraco/block-preview/api/v1/preview/single",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  static storeDocumentValues(e) {
    return (e?.client ?? y).post({
      url: "/umbraco/block-preview/api/v1/preview/document-values",
      ...e,
      headers: {
        "Content-Type": "application/json",
        ...e?.headers
      }
    });
  }
  static getSingleBlockStylesheets(e) {
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/preview/single/stylesheets",
      ...e
    });
  }
  static getSettings(e) {
    return (e?.client ?? y).get({
      url: "/umbraco/block-preview/api/v1/settings",
      ...e
    });
  }
}
const Fe = new yt("BlockPreviewContext"), Jt = [
  "Umbraco.BlockGrid",
  "Umbraco.BlockList",
  "Umbraco.SingleBlock",
  "Umbraco.RichText"
];
function Le(t, e) {
  if (!t.documentTypeKey || !t.values)
    return;
  const s = (i) => !i || !!e && i.toLowerCase() === e.toLowerCase();
  return {
    documentTypeKey: t.documentTypeKey,
    names: (t.variants ?? []).filter((i) => !i.segment && s(i.culture)).map((i) => ({ culture: i.culture ?? null, name: i.name })),
    values: t.values.filter((i) => !i.segment && s(i.culture)).filter((i) => !Jt.includes(i.editorAlias ?? "")).map((i) => ({
      alias: i.alias,
      culture: i.culture ?? null,
      segment: i.segment ?? null,
      value: i.value
    }))
  };
}
class Ft {
  constructor(e) {
    this.store = e;
  }
  #e;
  #t;
  getKey(e) {
    if (!e)
      return Promise.resolve(void 0);
    const s = JSON.stringify(e);
    return s === this.#e && this.#t ? this.#t : (this.#e = s, this.#t = this.store(s).then((i) => i || void 0).catch(() => {
    }), this.#t.then((i) => {
      !i && this.#e === s && (this.#e = void 0, this.#t = void 0);
    }), this.#t);
  }
}
var Yt = Object.defineProperty, T = (t, e, s, i) => {
  for (var n = void 0, r = t.length - 1, o; r >= 0; r--)
    (o = t[r]) && (n = o(e, s, n) || n);
  return n && Yt(e, s, n), n;
};
const Qt = 300, Zt = ["UUI-ACTION-BAR", "UMB-BLOCK-ACTION", "UMB-BLOCK-SCALE-HANDLER"];
function Ne(t) {
  return t.some((i) => i instanceof Element && Zt.includes(i.tagName)) ? !t.some(
    (i) => i instanceof Element && i.tagName === "UUI-BUTTON" && (i.getAttribute("href") ?? "").includes("block/edit")
  ) : !1;
}
class p extends vt {
  constructor() {
    super(), this._workspaceContextResolved = !1, this._isNewDocument = !1, this._htmlMarkup = "", this._isLoading = !1, this._error = null, this._stylesheetsAdopted = !1, this._requestId = 0, this._isConnected = !1, this._pointerStartPos = null, this._handleAnchorNavGuard = (e) => {
      Ne(e.composedPath()) && e.preventDefault();
    }, this.consumeContext(Fe, async (e) => {
      this._blockPreviewContext = e, this.observeOwnerContentType(), this.observeParentEntity(), await this.setupContextObservers();
    });
  }
  #e;
  #t;
  connectedCallback() {
    super.connectedCallback(), this._isConnected = !0, this.addEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._isConnected = !1, clearTimeout(this.#t), this.removeEventListener("click", this._handleAnchorNavGuard, { capture: !0 });
  }
  updated(e) {
    super.updated(e), (e.has("content") || e.has("settings")) && this.renderBlockPreview();
  }
  // region Shared context observers
  observePropertyDataset() {
    this.consumeContext(mt, (e) => {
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
   * Observe the nearest block workspace to resolve the content type that owns the
   * block-editor property. The document/node key still comes from the content
   * workspace (see #297); only the owning content type differs when nested.
   */
  observeOwnerContentType() {
    this.consumeContext(qe, (e) => {
      e && this.observe(e.content.structure.contentTypeUniques, (s) => {
        const i = s?.[0];
        !i || i === this._ownerContentTypeUnique || (this._ownerContentTypeUnique = i, this._blockContext.documentTypeUnique !== i && (this._blockContext.documentTypeUnique = i, this._blockPreviewContext?.setDocumentTypeUnique(i), this._workspaceContextResolved && this.renderBlockPreview()));
      });
    });
  }
  /**
   * Observe the parent of the document. A document that has not been saved yet cannot be
   * found on the server, which then renders the preview against this parent instead.
   */
  observeParentEntity() {
    this.consumeContext(_t, (e) => {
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
      f([e.values, e.variants, e.structure.contentTypeUniques]),
      ([s, i, n]) => {
        this._documentValues = {
          documentTypeKey: n?.[0],
          values: s,
          variants: i
        };
        const r = JSON.stringify(Le(this._documentValues, this._blockContext.culture)), o = this.#e;
        this.#e = r, !(o === void 0 || o === r || !this._workspaceContextResolved) && (clearTimeout(this.#t), this.#t = setTimeout(() => this.renderBlockPreview(), Qt));
      },
      "_observeDocumentValues"
    );
  }
  /**
   * Fallback workspace observation via UMB_BLOCK_WORKSPACE_CONTEXT.
   * Used when the primary workspace context is unavailable (e.g. nested block editing).
   */
  observeBlockWorkspaceFallback() {
    this._workspaceContextResolved || !this._blockPreviewContext || this._blockContext.unique !== "" || this.consumeContext(qe, async (e) => {
      e && this.observe(e.content.structure.contentTypeUniques, async (s) => {
        const i = s[0];
        !this._isConnected || !i || (this._blockContext.unique = this._blockPreviewContext?.getUnique() ?? "", !this._blockContext.unique && this._blockContext.workspaceEditContentPath && (this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath)), this._blockContext.documentTypeUnique = i, this.observeBlockValue(), await this.fetchAndLoadStylesheets());
      });
    });
  }
  async fetchAndLoadStylesheets() {
    if (this._stylesheetsAdopted || !this._blockPreviewContext) return;
    const e = await this.fetchStylesheets();
    if (e && e.length > 0) {
      const s = await Promise.all(
        e.map((n) => this._blockPreviewContext.getOrCreateStylesheet(n))
      ), i = this.renderRoot;
      i.adoptedStyleSheets = [...i.adoptedStyleSheets, ...s], this._stylesheetsAdopted = !0;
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
      if (this._blockContext.documentValuesKey = this._documentValues ? await this._blockPreviewContext.getDocumentValuesKey(
        Le(this._documentValues, this._blockContext.culture)
      ) : void 0, this._requestId !== e) return;
      const { data: s, error: i } = await this._blockPreviewContext.requestQueue.enqueue(
        () => this.callPreviewApi()
      );
      if (this._requestId !== e) return;
      s != null ? (this._htmlMarkup = s, this._isLoading = !1) : i ? (this._error = Ct.isUmbApiError(i) ? i.message : this.localize.term("blockPreview_renderError"), this._isLoading = !1) : this._isLoading = !1;
    } catch (s) {
      if (this._requestId !== e) return;
      this._error = this.localize.term("blockPreview_renderFailed"), this._isLoading = !1, console.error("Block preview error:", s);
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
    const s = e.match(/\/workspace\/document\/edit\/([a-f0-9-]{36})/i);
    return s ? s[1] : "";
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
      const r = Math.abs(e.clientX - this._pointerStartPos.x), o = Math.abs(e.clientY - this._pointerStartPos.y);
      if (this._pointerStartPos = null, r > 5 || o > 5) {
        e.preventDefault(), e.stopPropagation();
        return;
      }
    }
    this._pointerStartPos = null;
    const i = e.composedPath();
    if (Ne(i)) {
      e.preventDefault(), e.stopPropagation();
      return;
    }
    if (i.filter((r) => r instanceof Element && r.tagName === "A" && r.hasAttribute("data-block-preview-link")).length > 0) {
      e.preventDefault(), e.stopPropagation();
      const r = i.find((o) => o instanceof Element && o.tagName === "A" && o.classList.contains("block-preview-edit"));
      r instanceof Element ? window.history.pushState({}, "", r.getAttribute("href")) : window.history.pushState({}, "", this._blockContext.workspaceEditContentPath);
      return;
    }
  }
  // endregion
  // region Rendering
  render() {
    return J`
            ${this._isLoading ? J`<div class="preview-alert preview-alert-info"><uui-loader></uui-loader> <umb-localize key="blockPreview_loading">Loading preview...</umb-localize></div>` : this._error ? J`<div class="preview-alert preview-alert-error" role="alert">${this._error}</div>` : this._htmlMarkup ? J`<a
                            href=${Be(this._blockContext.workspaceEditContentPath)}
                            @pointerdown=${this._handlePointerDown}
                            @click=${this._handleClick}
                            aria-label=${this.localize.term("blockPreview_editBlock")}
                            class="block-preview-edit"
							title=${Be(this._blockContext.contentElementTypeAlias)}
                        >${ft(this._htmlMarkup)}</a>` : kt}
        `;
  }
  static {
    this.styles = [
      ce`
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
T([
  m({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], p.prototype, "content");
T([
  m({ attribute: !1, hasChanged: (t, e) => JSON.stringify(t) !== JSON.stringify(e) })
], p.prototype, "settings");
T([
  m({ attribute: !1 })
], p.prototype, "contentKey");
T([
  m({ attribute: !1 })
], p.prototype, "config");
T([
  m({ attribute: !1 })
], p.prototype, "unpublished");
T([
  m({ attribute: !1 })
], p.prototype, "icon");
T([
  m({ attribute: !1 })
], p.prototype, "label");
T([
  L()
], p.prototype, "_htmlMarkup");
T([
  L()
], p.prototype, "_isLoading");
T([
  L()
], p.prototype, "_error");
class j {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async previewGridBlock(e, s) {
    return await g(this.#e, x.previewGridBlock({ body: e, query: s }));
  }
  async previewListBlock(e, s) {
    return await g(this.#e, x.previewListBlock({ body: e, query: s }));
  }
  async previewSingleBlock(e, s) {
    return await g(this.#e, x.previewSingleBlock({ body: e, query: s }));
  }
  async previewRichTextMarkup(e, s) {
    return await g(this.#e, x.previewRichTextMarkup({ body: e, query: s }));
  }
  async getGridStylesheets(e) {
    return await g(this.#e, x.getGridStylesheets({ query: e }));
  }
  async getListStylesheets(e) {
    return await g(this.#e, x.getListStylesheets({ query: e }));
  }
  async getSingleBlockStylesheets(e) {
    return await g(this.#e, x.getSingleBlockStylesheets({ query: e }));
  }
  async getRteStylesheets(e) {
    return await g(this.#e, x.getRteStylesheets({ query: e }));
  }
  async storeDocumentValues(e) {
    return await g(this.#e, x.storeDocumentValues({ body: e }));
  }
}
class es {
  #e;
  constructor(e) {
    this.#e = e;
  }
  async getSettings() {
    return await g(this.#e, x.getSettings());
  }
}
class ts extends Ge {
  #e;
  constructor(e) {
    super(e), this.#e = new es(e);
  }
  async getSettings() {
    const e = await this.#e.getSettings();
    if (e && e?.data)
      return e.data;
  }
}
const ss = 300;
function is(t, e, s) {
  const i = (e.areas?.length ?? 0) > 0, n = !t.layoutAreas && !!e.layoutAreas;
  return i && n && s.managerObserved ? { kind: "render", reason: "layout-areas-arrived" } : s.hasMarkup && !!e.layout && (e.layout.columnSpan !== t.layout?.columnSpan || e.layout.rowSpan !== t.layout?.rowSpan) ? { kind: "debounce", reason: "resized", delayMs: ss } : { kind: "none" };
}
class ns {
  #e;
  schedule(e, s) {
    clearTimeout(this.#e), this.#e = setTimeout(s, e);
  }
  cancel() {
    clearTimeout(this.#e);
  }
}
var os = Object.defineProperty, rs = Object.getOwnPropertyDescriptor, Ye = (t) => {
  throw TypeError(t);
}, Qe = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? rs(e, s) : e, r = t.length - 1, o; r >= 0; r--)
    (o = t[r]) && (n = (i ? o(e, s, n) : o(n)) || n);
  return i && n && os(e, s, n), n;
}, ve = (t, e, s) => e.has(t) || Ye("Cannot " + s), q = (t, e, s) => (ve(t, e, "read from private field"), s ? s.call(t) : e.get(t)), F = (t, e, s) => e.has(t) ? Ye("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), $e = (t, e, s, i) => (ve(t, e, "write to private field"), e.set(t, s), s), $ = (t, e, s) => (ve(t, e, "access private method"), s), M, B, Ze, K, Z, et, ae;
const as = "block-grid-preview";
let G = class extends p {
  constructor() {
    super(), F(this, B), F(this, M), this._blockContext = {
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
    }, F(this, K, !1), F(this, Z, new ns()), $e(this, M, new j(this));
  }
  set blockGridValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockGridValue = e;
  }
  get blockGridValue() {
    return this._blockGridValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await $(this, B, Ze).call(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), q(this, Z).cancel();
  }
  observeBlockValue() {
    this.consumeContext(wt, async (t) => {
      t && this.observe(
        f([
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
          n,
          r,
          o,
          a,
          l
        ]) => {
          const u = this._blockContext.layout?.columnSpan, c = this._blockContext.layout?.rowSpan, d = this._blockContext.layoutAreas;
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = r ?? "", this._blockContext.areas = o, this._blockContext.layout = a, this._blockContext.layoutAreas = l, !q(this, K) && this._blockContext.contentUdi && ($e(this, K, !0), await $(this, B, et).call(this));
          const E = is(
            { layoutAreas: d, layout: { columnSpan: u, rowSpan: c } },
            { areas: o, layoutAreas: l, layout: a },
            { hasMarkup: !!this._htmlMarkup, managerObserved: q(this, K) }
          );
          E.kind === "render" ? (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": $(this, B, ae).call(this) }
          }, this.renderBlockPreview()) : E.kind === "debounce" && (this.blockGridValue = {
            ...this._blockGridValue,
            layout: { "Umbraco.BlockGrid": $(this, B, ae).call(this) }
          }, q(this, Z).schedule(E.delayMs, () => this.renderBlockPreview()));
        }
      );
    });
  }
  async callPreviewApi() {
    return await q(this, M).previewGridBlock(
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
    const { data: t } = await q(this, M).getGridStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
M = /* @__PURE__ */ new WeakMap();
B = /* @__PURE__ */ new WeakSet();
Ze = async function() {
  try {
    await this.getContext(D, { passContextAliasMatches: !0 }), this.consumeContext(D, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        f([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
K = /* @__PURE__ */ new WeakMap();
Z = /* @__PURE__ */ new WeakMap();
et = async function() {
  this.consumeContext(gt, (t) => {
    t && this.observe(
      f([
        t.contents,
        t.settings,
        t.exposes,
        t.propertyAlias
      ]),
      async ([e, s, i, n]) => {
        this._blockContext.blockEditorAlias = n ?? "", this.blockGridValue = {
          contentData: e ?? [],
          settingsData: s ?? [],
          expose: i ?? [],
          layout: { "Umbraco.BlockGrid": $(this, B, ae).call(this) }
        }, this._blockContext.blockIndex = (e ?? []).findIndex((r) => r.key === this._blockContext.contentUdi), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
ae = function() {
  return [
    {
      areas: this._blockContext.areas.map((s) => ({
        key: s.key,
        items: this._blockContext.layoutAreas?.find((n) => n.key === s.key)?.items ?? []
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
G.styles = [
  ...p.styles,
  ce`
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
  m({ attribute: !1 })
], G.prototype, "blockGridValue", 1);
G = Qe([
  le(as)
], G);
var cs = Object.defineProperty, ls = Object.getOwnPropertyDescriptor, tt = (t) => {
  throw TypeError(t);
}, me = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? ls(e, s) : e, r = t.length - 1, o; r >= 0; r--)
    (o = t[r]) && (n = (i ? o(e, s, n) : o(n)) || n);
  return i && n && cs(e, s, n), n;
}, Ce = (t, e, s) => e.has(t) || tt("Cannot " + s), pe = (t, e, s) => (Ce(t, e, "read from private field"), e.get(t)), be = (t, e, s) => e.has(t) ? tt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), Me = (t, e, s, i) => (Ce(t, e, "write to private field"), e.set(t, s), s), Ke = (t, e, s) => (Ce(t, e, "access private method"), s), R, ee, st, te, it;
const us = "block-list-preview";
let V = class extends p {
  constructor() {
    super(), be(this, ee), be(this, R), this._blockContext = {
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
    }, be(this, te, !1), Me(this, R, new j(this));
  }
  set blockListValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockListValue = e;
  }
  get blockListValue() {
    return this._blockListValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await Ke(this, ee, st).call(this);
  }
  observeBlockValue() {
    this.consumeContext(xt, (t) => {
      t && this.observe(
        f([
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
          n,
          r
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = r ?? "", !pe(this, te) && this._blockContext.contentUdi && (Me(this, te, !0), await Ke(this, ee, it).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await pe(this, R).previewListBlock(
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
    const { data: t } = await pe(this, R).getListStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
  validatePreviewData() {
    return super.validatePreviewData() && this._blockContext.contentUdi !== "";
  }
};
R = /* @__PURE__ */ new WeakMap();
ee = /* @__PURE__ */ new WeakSet();
st = async function() {
  try {
    await this.getContext(D, { passContextAliasMatches: !0 }), this.consumeContext(D, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        f([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
te = /* @__PURE__ */ new WeakMap();
it = function() {
  this.consumeContext(Tt, (t) => {
    t && this.observe(
      f([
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
        r
      ]) => {
        this._blockContext.blockEditorAlias = r ?? "", this.blockListValue = {
          contentData: e?.filter((o) => o.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((o) => o.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.BlockList": i?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockListValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
V.styles = [
  ...p.styles,
  ce`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
me([
  L()
], V.prototype, "_blockListValue", 2);
me([
  m({ attribute: !1 })
], V.prototype, "blockListValue", 1);
V = me([
  le(us)
], V);
var hs = Object.defineProperty, ds = Object.getOwnPropertyDescriptor, nt = (t) => {
  throw TypeError(t);
}, we = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? ds(e, s) : e, r = t.length - 1, o; r >= 0; r--)
    (o = t[r]) && (n = (i ? o(e, s, n) : o(n)) || n);
  return i && n && hs(e, s, n), n;
}, ge = (t, e, s) => e.has(t) || nt("Cannot " + s), ye = (t, e, s) => (ge(t, e, "read from private field"), e.get(t)), ke = (t, e, s) => e.has(t) ? nt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), Re = (t, e, s, i) => (ge(t, e, "write to private field"), e.set(t, s), s), Ie = (t, e, s) => (ge(t, e, "access private method"), s), I, se, ot, ie, rt;
const ps = "block-single-preview";
let O = class extends p {
  constructor() {
    super(), ke(this, se), ke(this, I), this._blockContext = {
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
    }, ke(this, ie, !1), Re(this, I, new j(this));
  }
  set blockSingleValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockSingleValue = e;
  }
  get blockSingleValue() {
    return this._blockSingleValue;
  }
  async setupContextObservers() {
    this.observePropertyDataset(), await Ie(this, se, ot).call(this);
  }
  observeBlockValue() {
    this.consumeContext(Et, (t) => {
      t && this.observe(
        f([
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
          n,
          r
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = r ?? "", ye(this, ie) || (Re(this, ie, !0), await Ie(this, se, rt).call(this));
        }
      );
    });
  }
  async callPreviewApi() {
    return await ye(this, I).previewSingleBlock(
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
    const { data: t } = await ye(this, I).getSingleBlockStylesheets({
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
se = /* @__PURE__ */ new WeakSet();
ot = async function() {
  try {
    await this.getContext(D, { passContextAliasMatches: !0 }), this.consumeContext(D, (t) => {
      t && (this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        f([t.unique, t.structure.contentTypeUniques]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s?.[0]);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
ie = /* @__PURE__ */ new WeakMap();
rt = function() {
  this.consumeContext(St, (t) => {
    t && this.observe(
      f([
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
        r
      ]) => {
        this._blockContext.blockEditorAlias = r ?? "", this.blockSingleValue = {
          contentData: e?.filter((o) => o.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((o) => o.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.SingleBlock": i?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, this._blockContext.blockIndex = e?.indexOf(this.blockSingleValue.contentData[0]), !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
O.styles = [
  ...p.styles,
  ce`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
];
we([
  L()
], O.prototype, "_blockSingleValue", 2);
we([
  m({ attribute: !1 })
], O.prototype, "blockSingleValue", 1);
O = we([
  le(ps)
], O);
var bs = Object.defineProperty, ys = Object.getOwnPropertyDescriptor, at = (t) => {
  throw TypeError(t);
}, xe = (t, e, s, i) => {
  for (var n = i > 1 ? void 0 : i ? ys(e, s) : e, r = t.length - 1, o; r >= 0; r--)
    (o = t[r]) && (n = (i ? o(e, s, n) : o(n)) || n);
  return i && n && bs(e, s, n), n;
}, Te = (t, e, s) => e.has(t) || at("Cannot " + s), Y = (t, e, s) => (Te(t, e, "read from private field"), e.get(t)), Q = (t, e, s) => e.has(t) ? at("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, s), fe = (t, e, s, i) => (Te(t, e, "write to private field"), e.set(t, s), s), We = (t, e, s) => (Te(t, e, "access private method"), s), W, ne, ct, oe, re, lt;
const ks = "rich-text-preview";
let z = class extends p {
  constructor() {
    super(), Q(this, ne), Q(this, W), this._blockContext = {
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
    }, Q(this, oe, !1), Q(this, re, !1), fe(this, W, new j(this));
  }
  set blockRteValue(t) {
    const e = t ? { ...t } : {};
    e.layout ??= {}, e.contentData ??= [], e.settingsData ??= [], e.expose ??= [], this._blockRteValue = e;
  }
  get blockRteValue() {
    return this._blockRteValue;
  }
  setupContextObservers() {
    this.observePropertyDataset(), this.observeBlockValue(), We(this, ne, ct).call(this);
  }
  observeBlockValue() {
    Y(this, oe) || (fe(this, oe, !0), this.consumeContext(Ut, (t) => {
      t != null && this.observe(
        f([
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
          n,
          r
        ]) => {
          this._blockContext.contentUdi = e ?? "", this._blockContext.settingsUdi = s ?? "", this._blockContext.workspaceEditContentPath = i ?? "", this._blockContext.contentElementTypeAlias = n ?? "", this._blockContext.contentElementTypeKey = r ?? "", !Y(this, re) && this._blockContext.contentUdi && (fe(this, re, !0), await We(this, ne, lt).call(this));
        }
      );
    }));
  }
  async callPreviewApi() {
    return await Y(this, W).previewRichTextMarkup(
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
    const { data: t } = await Y(this, W).getRteStylesheets({
      documentTypeUnique: this._blockContext.documentTypeUnique,
      nodeKey: this._blockContext.unique
    });
    return t;
  }
};
W = /* @__PURE__ */ new WeakMap();
ne = /* @__PURE__ */ new WeakSet();
ct = function() {
  try {
    this.consumeContext(At, (t) => {
      t && (this._workspaceContextResolved = !0, this.observeIsNewDocument(t.isNew), this.observeDocumentValues(t), this.observe(
        f([t.unique, t.contentTypeUnique]),
        async ([e, s]) => {
          await this.handleWorkspaceData(e?.toString(), s);
        }
      ));
    }).passContextAliasMatches();
  } catch {
    this.observeBlockWorkspaceFallback();
  }
};
oe = /* @__PURE__ */ new WeakMap();
re = /* @__PURE__ */ new WeakMap();
lt = function() {
  this.consumeContext(Pt, (t) => {
    t != null && this.observe(
      f([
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
        r
      ]) => {
        this._blockContext.blockEditorAlias = r ?? "", this.blockRteValue = {
          contentData: e?.filter((o) => o.key === this._blockContext.contentUdi) ?? [],
          settingsData: s?.filter((o) => o.key === this._blockContext.settingsUdi) ?? [],
          expose: n?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? [],
          layout: {
            "Umbraco.RichText": i?.filter((o) => o.contentKey === this._blockContext.contentUdi) ?? []
          }
        }, !this._htmlMarkup && !this._isLoading && this.renderBlockPreview();
      }
    );
  });
};
xe([
  L()
], z.prototype, "_blockRteValue", 2);
xe([
  m({ attribute: !1 })
], z.prototype, "blockRteValue", 1);
z = xe([
  le(ks)
], z);
class fs {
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
    this.#t >= this.#e && await new Promise((s) => {
      this.#s.push(s);
    }), this.#t++;
    try {
      return await e();
    } finally {
      this.#t--, this.#s.length > 0 && this.#s.shift()();
    }
  }
}
class _e extends Ge {
  #e = new fs(3);
  #t = /* @__PURE__ */ new Map();
  /** Shared concurrency-limited queue for preview API requests. */
  get requestQueue() {
    return this.#e;
  }
  // Node key cache used as a fallback when a preview cannot reach its content
  // workspace directly (e.g. when nested inside another block, whose workspace
  // context shadows the document workspace under the shared 'UmbWorkspaceContext'
  // alias).
  #s = new De("");
  #i = new De("");
  #n;
  constructor(e) {
    super(e);
    const s = new j(this);
    this.#n = new Ft(async (i) => (await s.storeDocumentValues(i)).data ?? void 0);
  }
  /**
   * Stores the editor's unsaved document values on the server and returns the key the preview endpoints take.
   * Previews that ask with the same values share one request. Resolves to undefined when nothing was stored,
   * in which case the preview renders the saved values.
   */
  getDocumentValuesKey(e) {
    return this.#n.getKey(e);
  }
  getUnique() {
    return this.#s.getValue();
  }
  async setUnique(e) {
    e !== "" && this.#s.setValue(e);
  }
  getDocumentTypeUnique() {
    return this.#i.getValue();
  }
  async setDocumentTypeUnique(e) {
    e !== "" && this.#i.setValue(e);
  }
  getOrCreateStylesheet(e) {
    const s = this.#t.get(e);
    if (s) return s;
    const i = fetch(e).then((n) => n.text()).then((n) => {
      const r = new CSSStyleSheet();
      return r.replaceSync(n), r;
    });
    return this.#t.set(e, i), i;
  }
}
const _s = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BlockPreviewContext: _e,
  default: _e
}, Symbol.toStringTag, { value: "Module" })), vs = [
  {
    type: "globalContext",
    alias: "BlockPreview.Context",
    name: "BlockPreview Context",
    js: () => Promise.resolve().then(() => _s)
  }
], ms = vs, Cs = [
  {
    type: "localization",
    alias: "BlockPreview.Localization.En",
    name: "BlockPreview English Localization",
    meta: {
      culture: "en"
    },
    js: () => import("./en-BNTuLdKT.js")
  }
], ws = Cs, Ms = async (t, e) => {
  t.consumeContext(bt, async (s) => {
    if (!s) return;
    const i = s.getOpenApiConfiguration();
    y.setConfig({
      baseUrl: i?.base ?? "",
      auth: i?.token ?? void 0,
      credentials: i?.credentials ?? "same-origin"
    }), y.interceptors.request.use(async (a, l) => {
      const u = await i.token();
      return a.headers.set("Authorization", `Bearer ${u}`), a;
    });
    const r = await new ts(t).getSettings();
    let o = [];
    if (r) {
      if (r.blockGrid.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.GridCustomView",
          name: "BlockPreview Grid Custom View",
          element: G,
          forBlockEditor: "block-grid"
        };
        r.blockGrid.contentTypes?.length !== 0 && (a.forContentTypeAlias = r.blockGrid.contentTypes), o.push(a);
      }
      if (r.blockList.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.ListCustomView",
          name: "BlockPreview List Custom View",
          element: V,
          forBlockEditor: "block-list"
        };
        r.blockList.contentTypes?.length !== 0 && (a.forContentTypeAlias = r.blockList.contentTypes), o.push(a);
      }
      if (r.singleBlock.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.SingleBlockCustomView",
          name: "BlockPreview Single Block Custom View",
          element: O,
          forBlockEditor: "block-single"
        };
        r.singleBlock.contentTypes?.length !== 0 && (a.forContentTypeAlias = r.singleBlock.contentTypes), o.push(a);
      }
      if (r.richText.enabled) {
        let a = {
          type: "blockEditorCustomView",
          alias: "BlockPreview.RichTextCustomView",
          name: "BlockPreview Rich Text Custom View",
          element: z,
          forBlockEditor: "block-rte"
        };
        r.richText.contentTypes?.length !== 0 && (a.forContentTypeAlias = r.richText.contentTypes), o.push(a);
      }
    }
    e.registerMany([
      ...o,
      ...ms,
      ...ws
    ]), t.provideContext(Fe, new _e(t));
  });
};
export {
  G as BlockGridPreviewCustomView,
  V as BlockListPreviewCustomView,
  p as BlockPreviewBaseElement,
  O as BlockSinglePreviewCustomView,
  Qt as DOCUMENT_VALUES_RENDER_DELAY,
  j as PreviewDataSource,
  z as RichTextPreviewCustomView,
  es as SettingsDataSource,
  ts as SettingsRepository,
  Ne as isBlockActionNavigation,
  Ms as onInit
};
//# sourceMappingURL=index.js.map
