/*! LICENSE: picture-studio.js.LICENSE.txt */
/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const css_tag_t = globalThis, css_tag_e = css_tag_t.ShadowRoot && (void 0 === css_tag_t.ShadyCSS || css_tag_t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, css_tag_s = Symbol(), css_tag_o = new WeakMap;
class css_tag_n {
    constructor(t, e, o){
        if (this._$cssResult$ = !0, o !== css_tag_s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
        this.cssText = t, this.t = e;
    }
    get styleSheet() {
        let t = this.o;
        const s = this.t;
        if (css_tag_e && void 0 === t) {
            const e = void 0 !== s && 1 === s.length;
            e && (t = css_tag_o.get(s)), void 0 === t && ((this.o = t = new CSSStyleSheet).replaceSync(this.cssText), e && css_tag_o.set(s, t));
        }
        return t;
    }
    toString() {
        return this.cssText;
    }
}
const css_tag_r = (t)=>new css_tag_n("string" == typeof t ? t : t + "", void 0, css_tag_s), css_tag_i = (t, ...e)=>{
    const o = 1 === t.length ? t[0] : e.reduce((e, s, o)=>e + ((t)=>{
            if (!0 === t._$cssResult$) return t.cssText;
            if ("number" == typeof t) return t;
            throw Error("Value passed to 'css' function must be a 'css' function result: " + t + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
        })(s) + t[o + 1], t[0]);
    return new css_tag_n(o, t, css_tag_s);
}, S = (s, o)=>{
    if (css_tag_e) s.adoptedStyleSheets = o.map((t)=>t instanceof CSSStyleSheet ? t : t.styleSheet);
    else for (const e of o){
        const o = document.createElement("style"), n = css_tag_t.litNonce;
        void 0 !== n && o.setAttribute("nonce", n), o.textContent = e.cssText, s.appendChild(o);
    }
}, css_tag_c = css_tag_e ? (t)=>t : (t)=>t instanceof CSSStyleSheet ? ((t)=>{
        let e = "";
        for (const s of t.cssRules)e += s.cssText;
        return css_tag_r(e);
    })(t) : t;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const { is: reactive_element_i, defineProperty: reactive_element_e, getOwnPropertyDescriptor: reactive_element_h, getOwnPropertyNames: reactive_element_r, getOwnPropertySymbols: reactive_element_o, getPrototypeOf: reactive_element_n } = Object, reactive_element_a = globalThis, reactive_element_c = reactive_element_a.trustedTypes, reactive_element_l = reactive_element_c ? reactive_element_c.emptyScript : "", reactive_element_p = reactive_element_a.reactiveElementPolyfillSupport, reactive_element_d = (t, s)=>t, reactive_element_u = {
    toAttribute (t, s) {
        switch(s){
            case Boolean:
                t = t ? reactive_element_l : null;
                break;
            case Object:
            case Array:
                t = null == t ? t : JSON.stringify(t);
        }
        return t;
    },
    fromAttribute (t, s) {
        let i = t;
        switch(s){
            case Boolean:
                i = null !== t;
                break;
            case Number:
                i = null === t ? null : Number(t);
                break;
            case Object:
            case Array:
                try {
                    i = JSON.parse(t);
                } catch (t) {
                    i = null;
                }
        }
        return i;
    }
}, reactive_element_f = (t, s)=>!reactive_element_i(t, s), b = {
    attribute: !0,
    type: String,
    converter: reactive_element_u,
    reflect: !1,
    useDefault: !1,
    hasChanged: reactive_element_f
};
Symbol.metadata ??= Symbol("metadata"), reactive_element_a.litPropertyMetadata ??= new WeakMap;
class reactive_element_y extends HTMLElement {
    static addInitializer(t) {
        this._$Ei(), (this.l ??= []).push(t);
    }
    static get observedAttributes() {
        return this.finalize(), this._$Eh && [
            ...this._$Eh.keys()
        ];
    }
    static createProperty(t, s = b) {
        if (s.state && (s.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((s = Object.create(s)).wrapped = !0), this.elementProperties.set(t, s), !s.noAccessor) {
            const i = Symbol(), h = this.getPropertyDescriptor(t, i, s);
            void 0 !== h && reactive_element_e(this.prototype, t, h);
        }
    }
    static getPropertyDescriptor(t, s, i) {
        const { get: e, set: r } = reactive_element_h(this.prototype, t) ?? {
            get () {
                return this[s];
            },
            set (t) {
                this[s] = t;
            }
        };
        return {
            get: e,
            set (s) {
                const h = e?.call(this);
                r?.call(this, s), this.requestUpdate(t, h, i);
            },
            configurable: !0,
            enumerable: !0
        };
    }
    static getPropertyOptions(t) {
        return this.elementProperties.get(t) ?? b;
    }
    static _$Ei() {
        if (this.hasOwnProperty(reactive_element_d("elementProperties"))) return;
        const t = reactive_element_n(this);
        t.finalize(), void 0 !== t.l && (this.l = [
            ...t.l
        ]), this.elementProperties = new Map(t.elementProperties);
    }
    static finalize() {
        if (this.hasOwnProperty(reactive_element_d("finalized"))) return;
        if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(reactive_element_d("properties"))) {
            const t = this.properties, s = [
                ...reactive_element_r(t),
                ...reactive_element_o(t)
            ];
            for (const i of s)this.createProperty(i, t[i]);
        }
        const t = this[Symbol.metadata];
        if (null !== t) {
            const s = litPropertyMetadata.get(t);
            if (void 0 !== s) for (const [t, i] of s)this.elementProperties.set(t, i);
        }
        this._$Eh = new Map;
        for (const [t, s] of this.elementProperties){
            const i = this._$Eu(t, s);
            void 0 !== i && this._$Eh.set(i, t);
        }
        this.elementStyles = this.finalizeStyles(this.styles);
    }
    static finalizeStyles(s) {
        const i = [];
        if (Array.isArray(s)) {
            const e = new Set(s.flat(1 / 0).reverse());
            for (const s of e)i.unshift(css_tag_c(s));
        } else void 0 !== s && i.push(css_tag_c(s));
        return i;
    }
    static _$Eu(t, s) {
        const i = s.attribute;
        return !1 === i ? void 0 : "string" == typeof i ? i : "string" == typeof t ? t.toLowerCase() : void 0;
    }
    constructor(){
        super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
    }
    _$Ev() {
        this._$ES = new Promise((t)=>this.enableUpdating = t), this._$AL = new Map, this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t)=>t(this));
    }
    addController(t) {
        (this._$EO ??= new Set).add(t), void 0 !== this.renderRoot && this.isConnected && t.hostConnected?.();
    }
    removeController(t) {
        this._$EO?.delete(t);
    }
    _$E_() {
        const t = new Map, s = this.constructor.elementProperties;
        for (const i of s.keys())this.hasOwnProperty(i) && (t.set(i, this[i]), delete this[i]);
        t.size > 0 && (this._$Ep = t);
    }
    createRenderRoot() {
        const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
        return S(t, this.constructor.elementStyles), t;
    }
    connectedCallback() {
        this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t)=>t.hostConnected?.());
    }
    enableUpdating(t) {}
    disconnectedCallback() {
        this._$EO?.forEach((t)=>t.hostDisconnected?.());
    }
    attributeChangedCallback(t, s, i) {
        this._$AK(t, i);
    }
    _$ET(t, s) {
        const i = this.constructor.elementProperties.get(t), e = this.constructor._$Eu(t, i);
        if (void 0 !== e && !0 === i.reflect) {
            const h = (void 0 !== i.converter?.toAttribute ? i.converter : reactive_element_u).toAttribute(s, i.type);
            this._$Em = t, null == h ? this.removeAttribute(e) : this.setAttribute(e, h), this._$Em = null;
        }
    }
    _$AK(t, s) {
        const i = this.constructor, e = i._$Eh.get(t);
        if (void 0 !== e && this._$Em !== e) {
            const t = i.getPropertyOptions(e), h = "function" == typeof t.converter ? {
                fromAttribute: t.converter
            } : void 0 !== t.converter?.fromAttribute ? t.converter : reactive_element_u;
            this._$Em = e;
            const r = h.fromAttribute(s, t.type);
            this[e] = r ?? this._$Ej?.get(e) ?? r, this._$Em = null;
        }
    }
    requestUpdate(t, s, i, e = !1, h) {
        if (void 0 !== t) {
            const r = this.constructor;
            if (!1 === e && (h = this[t]), i ??= r.getPropertyOptions(t), !((i.hasChanged ?? reactive_element_f)(h, s) || i.useDefault && i.reflect && h === this._$Ej?.get(t) && !this.hasAttribute(r._$Eu(t, i)))) return;
            this.C(t, s, i);
        }
        !1 === this.isUpdatePending && (this._$ES = this._$EP());
    }
    C(t, s, { useDefault: i, reflect: e, wrapped: h }, r) {
        i && !(this._$Ej ??= new Map).has(t) && (this._$Ej.set(t, r ?? s ?? this[t]), !0 !== h || void 0 !== r) || (this._$AL.has(t) || (this.hasUpdated || i || (s = void 0), this._$AL.set(t, s)), !0 === e && this._$Em !== t && (this._$Eq ??= new Set).add(t));
    }
    async _$EP() {
        this.isUpdatePending = !0;
        try {
            await this._$ES;
        } catch (t) {
            Promise.reject(t);
        }
        const t = this.scheduleUpdate();
        return null != t && await t, !this.isUpdatePending;
    }
    scheduleUpdate() {
        return this.performUpdate();
    }
    performUpdate() {
        if (!this.isUpdatePending) return;
        if (!this.hasUpdated) {
            if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
                for (const [t, s] of this._$Ep)this[t] = s;
                this._$Ep = void 0;
            }
            const t = this.constructor.elementProperties;
            if (t.size > 0) for (const [s, i] of t){
                const { wrapped: t } = i, e = this[s];
                !0 !== t || this._$AL.has(s) || void 0 === e || this.C(s, void 0, i, e);
            }
        }
        let t = !1;
        const s = this._$AL;
        try {
            t = this.shouldUpdate(s), t ? (this.willUpdate(s), this._$EO?.forEach((t)=>t.hostUpdate?.()), this.update(s)) : this._$EM();
        } catch (s) {
            throw t = !1, this._$EM(), s;
        }
        t && this._$AE(s);
    }
    willUpdate(t) {}
    _$AE(t) {
        this._$EO?.forEach((t)=>t.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
    }
    _$EM() {
        this._$AL = new Map, this.isUpdatePending = !1;
    }
    get updateComplete() {
        return this.getUpdateComplete();
    }
    getUpdateComplete() {
        return this._$ES;
    }
    shouldUpdate(t) {
        return !0;
    }
    update(t) {
        this._$Eq &&= this._$Eq.forEach((t)=>this._$ET(t, this[t])), this._$EM();
    }
    updated(t) {}
    firstUpdated(t) {}
}
reactive_element_y.elementStyles = [], reactive_element_y.shadowRootOptions = {
    mode: "open"
}, reactive_element_y[reactive_element_d("elementProperties")] = new Map, reactive_element_y[reactive_element_d("finalized")] = new Map, reactive_element_p?.({
    ReactiveElement: reactive_element_y
}), (reactive_element_a.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const lit_html_t = globalThis, lit_html_i = (t)=>t, lit_html_s = lit_html_t.trustedTypes, lit_html_e = lit_html_s ? lit_html_s.createPolicy("lit-html", {
    createHTML: (t)=>t
}) : void 0, lit_html_h = "$lit$", lit_html_o = `lit$${Math.random().toFixed(9).slice(2)}$`, lit_html_n = "?" + lit_html_o, lit_html_r = `<${lit_html_n}>`, lit_html_l = document, lit_html_c = ()=>lit_html_l.createComment(""), lit_html_a = (t)=>null === t || "object" != typeof t && "function" != typeof t, lit_html_u = Array.isArray, lit_html_d = (t)=>lit_html_u(t) || "function" == typeof t?.[Symbol.iterator], lit_html_f = "[ \t\n\f\r]", lit_html_v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, lit_html_ = /-->/g, lit_html_m = />/g, lit_html_p = RegExp(`>|${lit_html_f}(?:([^\\s"'>=/]+)(${lit_html_f}*=${lit_html_f}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), g = /'/g, $ = /"/g, lit_html_y = /^(?:script|style|textarea|title)$/i, lit_html_x = (t)=>(i, ...s)=>({
            _$litType$: t,
            strings: i,
            values: s
        }), lit_html_b = lit_html_x(1), E = Symbol.for("lit-noChange"), A = Symbol.for("lit-nothing"), C = new WeakMap, P = lit_html_l.createTreeWalker(lit_html_l, 129);
function V(t, i) {
    if (!lit_html_u(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
    return void 0 !== lit_html_e ? lit_html_e.createHTML(i) : i;
}
const N = (t, i)=>{
    const s = t.length - 1, e = [];
    let n, l = 2 === i ? "<svg>" : 3 === i ? "<math>" : "", c = lit_html_v;
    for(let i = 0; i < s; i++){
        const s = t[i];
        let a, u, d = -1, f = 0;
        for(; f < s.length && (c.lastIndex = f, u = c.exec(s), null !== u);)f = c.lastIndex, c === lit_html_v ? "!--" === u[1] ? c = lit_html_ : void 0 !== u[1] ? c = lit_html_m : void 0 !== u[2] ? (lit_html_y.test(u[2]) && (n = RegExp("</" + u[2], "g")), c = lit_html_p) : void 0 !== u[3] && (c = lit_html_p) : c === lit_html_p ? ">" === u[0] ? (c = n ?? lit_html_v, d = -1) : void 0 === u[1] ? d = -2 : (d = c.lastIndex - u[2].length, a = u[1], c = void 0 === u[3] ? lit_html_p : '"' === u[3] ? $ : g) : c === $ || c === g ? c = lit_html_p : c === lit_html_ || c === lit_html_m ? c = lit_html_v : (c = lit_html_p, n = void 0);
        const x = c === lit_html_p && t[i + 1].startsWith("/>") ? " " : "";
        l += c === lit_html_v ? s + lit_html_r : d >= 0 ? (e.push(a), s.slice(0, d) + lit_html_h + s.slice(d) + lit_html_o + x) : s + lit_html_o + (-2 === d ? i : x);
    }
    return [
        V(t, l + (t[s] || "<?>") + (2 === i ? "</svg>" : 3 === i ? "</math>" : "")),
        e
    ];
};
class lit_html_S {
    constructor({ strings: t, _$litType$: i }, e){
        let r;
        this.parts = [];
        let l = 0, a = 0;
        const u = t.length - 1, d = this.parts, [f, v] = N(t, i);
        if (this.el = lit_html_S.createElement(f, e), P.currentNode = this.el.content, 2 === i || 3 === i) {
            const t = this.el.content.firstChild;
            t.replaceWith(...t.childNodes);
        }
        for(; null !== (r = P.nextNode()) && d.length < u;){
            if (1 === r.nodeType) {
                if (r.hasAttributes()) for (const t of r.getAttributeNames())if (t.endsWith(lit_html_h)) {
                    const i = v[a++], s = r.getAttribute(t).split(lit_html_o), e = /([.?@])?(.*)/.exec(i);
                    d.push({
                        type: 1,
                        index: l,
                        name: e[2],
                        strings: s,
                        ctor: "." === e[1] ? I : "?" === e[1] ? L : "@" === e[1] ? z : H
                    }), r.removeAttribute(t);
                } else t.startsWith(lit_html_o) && (d.push({
                    type: 6,
                    index: l
                }), r.removeAttribute(t));
                if (lit_html_y.test(r.tagName)) {
                    const t = r.textContent.split(lit_html_o), i = t.length - 1;
                    if (i > 0) {
                        r.textContent = lit_html_s ? lit_html_s.emptyScript : "";
                        for(let s = 0; s < i; s++)r.append(t[s], lit_html_c()), P.nextNode(), d.push({
                            type: 2,
                            index: ++l
                        });
                        r.append(t[i], lit_html_c());
                    }
                }
            } else if (8 === r.nodeType) if (r.data === lit_html_n) d.push({
                type: 2,
                index: l
            });
            else {
                let t = -1;
                for(; -1 !== (t = r.data.indexOf(lit_html_o, t + 1));)d.push({
                    type: 7,
                    index: l
                }), t += lit_html_o.length - 1;
            }
            l++;
        }
    }
    static createElement(t, i) {
        const s = lit_html_l.createElement("template");
        return s.innerHTML = t, s;
    }
}
function M(t, i, s = t, e) {
    if (i === E) return i;
    let h = void 0 !== e ? s._$Co?.[e] : s._$Cl;
    const o = lit_html_a(i) ? void 0 : i._$litDirective$;
    return h?.constructor !== o && (h?._$AO?.(!1), void 0 === o ? h = void 0 : (h = new o(t), h._$AT(t, s, e)), void 0 !== e ? (s._$Co ??= [])[e] = h : s._$Cl = h), void 0 !== h && (i = M(t, h._$AS(t, i.values), h, e)), i;
}
class R {
    constructor(t, i){
        this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = i;
    }
    get parentNode() {
        return this._$AM.parentNode;
    }
    get _$AU() {
        return this._$AM._$AU;
    }
    u(t) {
        const { el: { content: i }, parts: s } = this._$AD, e = (t?.creationScope ?? lit_html_l).importNode(i, !0);
        P.currentNode = e;
        let h = P.nextNode(), o = 0, n = 0, r = s[0];
        for(; void 0 !== r;){
            if (o === r.index) {
                let i;
                2 === r.type ? i = new lit_html_k(h, h.nextSibling, this, t) : 1 === r.type ? i = new r.ctor(h, r.name, r.strings, this, t) : 6 === r.type && (i = new Z(h, this, t)), this._$AV.push(i), r = s[++n];
            }
            o !== r?.index && (h = P.nextNode(), o++);
        }
        return P.currentNode = lit_html_l, e;
    }
    p(t) {
        let i = 0;
        for (const s of this._$AV)void 0 !== s && (void 0 !== s.strings ? (s._$AI(t, s, i), i += s.strings.length - 2) : s._$AI(t[i])), i++;
    }
}
class lit_html_k {
    get _$AU() {
        return this._$AM?._$AU ?? this._$Cv;
    }
    constructor(t, i, s, e){
        this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t, this._$AB = i, this._$AM = s, this.options = e, this._$Cv = e?.isConnected ?? !0;
    }
    get parentNode() {
        let t = this._$AA.parentNode;
        const i = this._$AM;
        return void 0 !== i && 11 === t?.nodeType && (t = i.parentNode), t;
    }
    get startNode() {
        return this._$AA;
    }
    get endNode() {
        return this._$AB;
    }
    _$AI(t, i = this) {
        t = M(this, t, i), lit_html_a(t) ? t === A || null == t || "" === t ? (this._$AH !== A && this._$AR(), this._$AH = A) : t !== this._$AH && t !== E && this._(t) : void 0 !== t._$litType$ ? this.$(t) : void 0 !== t.nodeType ? this.T(t) : lit_html_d(t) ? this.k(t) : this._(t);
    }
    O(t) {
        return this._$AA.parentNode.insertBefore(t, this._$AB);
    }
    T(t) {
        this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
    }
    _(t) {
        this._$AH !== A && lit_html_a(this._$AH) ? this._$AA.nextSibling.data = t : this.T(lit_html_l.createTextNode(t)), this._$AH = t;
    }
    $(t) {
        const { values: i, _$litType$: s } = t, e = "number" == typeof s ? this._$AC(t) : (void 0 === s.el && (s.el = lit_html_S.createElement(V(s.h, s.h[0]), this.options)), s);
        if (this._$AH?._$AD === e) this._$AH.p(i);
        else {
            const t = new R(e, this), s = t.u(this.options);
            t.p(i), this.T(s), this._$AH = t;
        }
    }
    _$AC(t) {
        let i = C.get(t.strings);
        return void 0 === i && C.set(t.strings, i = new lit_html_S(t)), i;
    }
    k(t) {
        lit_html_u(this._$AH) || (this._$AH = [], this._$AR());
        const i = this._$AH;
        let s, e = 0;
        for (const h of t)e === i.length ? i.push(s = new lit_html_k(this.O(lit_html_c()), this.O(lit_html_c()), this, this.options)) : s = i[e], s._$AI(h), e++;
        e < i.length && (this._$AR(s && s._$AB.nextSibling, e), i.length = e);
    }
    _$AR(t = this._$AA.nextSibling, s) {
        for(this._$AP?.(!1, !0, s); t !== this._$AB;){
            const s = lit_html_i(t).nextSibling;
            lit_html_i(t).remove(), t = s;
        }
    }
    setConnected(t) {
        void 0 === this._$AM && (this._$Cv = t, this._$AP?.(t));
    }
}
class H {
    get tagName() {
        return this.element.tagName;
    }
    get _$AU() {
        return this._$AM._$AU;
    }
    constructor(t, i, s, e, h){
        this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t, this.name = i, this._$AM = e, this.options = h, s.length > 2 || "" !== s[0] || "" !== s[1] ? (this._$AH = Array(s.length - 1).fill(new String), this.strings = s) : this._$AH = A;
    }
    _$AI(t, i = this, s, e) {
        const h = this.strings;
        let o = !1;
        if (void 0 === h) t = M(this, t, i, 0), o = !lit_html_a(t) || t !== this._$AH && t !== E, o && (this._$AH = t);
        else {
            const e = t;
            let n, r;
            for(t = h[0], n = 0; n < h.length - 1; n++)r = M(this, e[s + n], i, n), r === E && (r = this._$AH[n]), o ||= !lit_html_a(r) || r !== this._$AH[n], r === A ? t = A : t !== A && (t += (r ?? "") + h[n + 1]), this._$AH[n] = r;
        }
        o && !e && this.j(t);
    }
    j(t) {
        t === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
    }
}
class I extends H {
    constructor(){
        super(...arguments), this.type = 3;
    }
    j(t) {
        this.element[this.name] = t === A ? void 0 : t;
    }
}
class L extends H {
    constructor(){
        super(...arguments), this.type = 4;
    }
    j(t) {
        this.element.toggleAttribute(this.name, !!t && t !== A);
    }
}
class z extends H {
    constructor(t, i, s, e, h){
        super(t, i, s, e, h), this.type = 5;
    }
    _$AI(t, i = this) {
        if ((t = M(this, t, i, 0) ?? A) === E) return;
        const s = this._$AH, e = t === A && s !== A || t.capture !== s.capture || t.once !== s.once || t.passive !== s.passive, h = t !== A && (s === A || e);
        e && this.element.removeEventListener(this.name, this, s), h && this.element.addEventListener(this.name, this, t), this._$AH = t;
    }
    handleEvent(t) {
        "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
    }
}
class Z {
    constructor(t, i, s){
        this.element = t, this.type = 6, this._$AN = void 0, this._$AM = i, this.options = s;
    }
    get _$AU() {
        return this._$AM._$AU;
    }
    _$AI(t) {
        M(this, t);
    }
}
const lit_html_j = {
    M: lit_html_h,
    P: lit_html_o,
    A: lit_html_n,
    C: 1,
    L: N,
    R: R,
    D: lit_html_d,
    V: M,
    I: lit_html_k,
    H: H,
    N: L,
    U: z,
    B: I,
    F: Z
}, B = lit_html_t.litHtmlPolyfillSupport;
B?.(lit_html_S, lit_html_k), (lit_html_t.litHtmlVersions ??= []).push("3.3.3");
const D = (t, i, s)=>{
    const e = s?.renderBefore ?? i;
    let h = e._$litPart$;
    if (void 0 === h) {
        const t = s?.renderBefore ?? null;
        e._$litPart$ = h = new lit_html_k(i.insertBefore(lit_html_c(), t), t, void 0, s ?? {});
    }
    return h._$AI(t), h;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const lit_element_s = globalThis;
class lit_element_i extends reactive_element_y {
    constructor(){
        super(...arguments), this.renderOptions = {
            host: this
        }, this._$Do = void 0;
    }
    createRenderRoot() {
        const t = super.createRenderRoot();
        return this.renderOptions.renderBefore ??= t.firstChild, t;
    }
    update(t) {
        const r = this.render();
        this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = D(r, this.renderRoot, this.renderOptions);
    }
    connectedCallback() {
        super.connectedCallback(), this._$Do?.setConnected(!0);
    }
    disconnectedCallback() {
        super.disconnectedCallback(), this._$Do?.setConnected(!1);
    }
    render() {
        return E;
    }
}
lit_element_i._$litElement$ = !0, lit_element_i["finalized"] = !0, lit_element_s.litElementHydrateSupport?.({
    LitElement: lit_element_i
});
const lit_element_o = lit_element_s.litElementPolyfillSupport;
lit_element_o?.({
    LitElement: lit_element_i
});
(lit_element_s.litElementVersions ??= []).push("4.2.2");
const HEADING_BADGE = "hui-heading-badge";
class PictureStudioHeading extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        heading: {
            attribute: false
        },
        preview: {
            type: Boolean
        }
    };
    constructor(){
        super();
        this.preview = false;
    }
    render() {
        const heading = this.heading;
        if (!heading) return A;
        const badges = heading.badges?.length ? heading.badges : void 0;
        const available = !!customElements.get(HEADING_BADGE);
        return lit_html_b`
      <div class="container">
        <div class="content">
          ${heading.icon ? lit_html_b`<ha-icon .icon=${heading.icon}></ha-icon>` : A}
          ${heading.title ? lit_html_b`<p>${heading.title}</p>` : A}
        </div>
        ${badges && available ? lit_html_b`
                <div class="badges">
                  <div class="badges-row">
                    ${badges.map((config)=>lit_html_b`
                        <hui-heading-badge
                          .config=${config}
                          .hass=${this.hass}
                          .preview=${this.preview}
                        ></hui-heading-badge>
                      `)}
                  </div>
                </div>
              ` : A}
      </div>
    `;
    }
    static styles = css_tag_i`
    :host {
      display: block;
    }
    .container {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      flex-wrap: nowrap;
      align-items: center;
      overflow: visible;
      gap: var(--ha-space-2);
      padding: var(--ha-space-3) var(--ha-space-4) var(--ha-space-4);
    }
    /* The title yields to the badges rather than pushing them off: it is
       max-content while alone, and a shrinkable 150px floor once it has a
       neighbour. This pair is the whole reason the block is copied. */
    .content {
      flex: 0 1 max-content;
      min-width: 0;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: var(--ha-space-2);
      color: var(--psc-heading-title-color, var(--primary-text-color));
      font-size: var(--psc-heading-title-font-size, var(--ha-font-size-xl));
      font-weight: var(--psc-heading-title-font-weight, var(--ha-font-weight-normal));
      line-height: var(--psc-heading-title-line-height, var(--ha-line-height-normal));
      letter-spacing: 0.1px;
      --mdc-icon-size: 22px;
    }
    .content:not(:only-child) {
      flex: 1 0 var(--psc-heading-title-min-width, 150px);
      max-width: max-content;
      min-width: 0;
    }
    .content ha-icon {
      display: flex;
      flex: none;
    }
    .content p {
      margin: 0;
      font-style: normal;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex-shrink: 1;
      min-width: 0;
    }
    .badges {
      position: relative;
      display: flex;
      flex: 0 1 auto;
      min-width: 0;
      overflow: auto;
      max-width: 100%;
      scrollbar-width: none;
    }
    .badges-row {
      display: flex;
      flex-direction: row;
      align-items: center;
      flex-wrap: nowrap;
      justify-content: flex-start;
      gap: var(--ha-space-2);
      margin: 0;
    }
    .badges-row > * {
      min-width: fit-content;
    }
  `;
}
const editors = new Set();
const cards = new Set();
const listeners = new Set();
const notify = ()=>{
    for (const listener of listeners)listener();
};
const notifyEditors = notify;
const registerEditor = (channel)=>{
    editors.add(channel);
    notify();
    let released = false;
    return ()=>{
        if (released) return;
        released = true;
        editors.delete(channel);
        notify();
    };
};
const subscribeEditors = (listener)=>{
    listeners.add(listener);
    listener();
    return ()=>{
        listeners.delete(listener);
    };
};
const activeEditor = ()=>1 === editors.size ? [
        ...editors
    ][0] : void 0;
const registerCard = (channel)=>{
    cards.add(channel);
    let released = false;
    return ()=>{
        if (released) return;
        released = true;
        cards.delete(channel);
    };
};
const activeCard = ()=>1 === cards.size ? [
        ...cards
    ][0] : void 0;
const DEFAULT_ICON_CHROME = {
    theme: "none",
    radius: 50,
    opacity: 1,
    content_ratio: 0.6
};
const THEMES = [
    "none",
    "auto",
    "light",
    "dark"
];
const finiteOrDefault = (value, fallback)=>"number" == typeof value && Number.isFinite(value) ? value : fallback;
const normalizeIconChrome = (raw)=>{
    if ("object" != typeof raw || null === raw) return {
        ...DEFAULT_ICON_CHROME
    };
    const chrome = raw;
    const theme = chrome.theme;
    return {
        theme: THEMES.includes(theme) ? theme : DEFAULT_ICON_CHROME.theme,
        radius: finiteOrDefault(chrome.radius, DEFAULT_ICON_CHROME.radius),
        opacity: finiteOrDefault(chrome.opacity, DEFAULT_ICON_CHROME.opacity),
        content_ratio: finiteOrDefault(chrome.content_ratio, DEFAULT_ICON_CHROME.content_ratio)
    };
};
const isDefaultIconChrome = (chrome)=>chrome.theme === DEFAULT_ICON_CHROME.theme && chrome.radius === DEFAULT_ICON_CHROME.radius && chrome.opacity === DEFAULT_ICON_CHROME.opacity && chrome.content_ratio === DEFAULT_ICON_CHROME.content_ratio;
const DEFAULT_LABEL_CHROME = {
    theme: "none",
    radius: 0,
    pill: false,
    opacity: 1,
    padding: 6
};
const normalizeLabelChrome = (raw)=>{
    if ("object" != typeof raw || null === raw) return {
        ...DEFAULT_LABEL_CHROME
    };
    const chrome = raw;
    const theme = chrome.theme;
    return {
        theme: THEMES.includes(theme) ? theme : DEFAULT_LABEL_CHROME.theme,
        radius: finiteOrDefault(chrome.radius, DEFAULT_LABEL_CHROME.radius),
        pill: true === chrome.pill,
        opacity: finiteOrDefault(chrome.opacity, DEFAULT_LABEL_CHROME.opacity),
        padding: finiteOrDefault(chrome.padding, DEFAULT_LABEL_CHROME.padding)
    };
};
const isDefaultLabelChrome = (chrome)=>chrome.theme === DEFAULT_LABEL_CHROME.theme && chrome.radius === DEFAULT_LABEL_CHROME.radius && chrome.pill === DEFAULT_LABEL_CHROME.pill && chrome.opacity === DEFAULT_LABEL_CHROME.opacity && chrome.padding === DEFAULT_LABEL_CHROME.padding;
const chromeFill = (theme)=>{
    if ("light" === theme) return "var(--ha-color-white, #fff)";
    if ("dark" === theme) return "var(--ha-color-neutral-10, #202020)";
    return "var(--ha-card-background, var(--card-background-color, #fff))";
};
const DEFAULT_ICON_SIZE = {
    mode: "auto",
    ratio: 8,
    min: 24,
    max: 48,
    value: 48
};
const DEFAULT_LABEL_SIZE = {
    mode: "auto",
    ratio: 3,
    min: 11,
    max: 20,
    value: 14
};
const finite = (value, fallback)=>"number" == typeof value && Number.isFinite(value) ? value : fallback;
const normalizeElementSize = (raw, defaults)=>{
    if ("object" != typeof raw || null === raw) return {
        ...defaults
    };
    const size = raw;
    let mode;
    if ("auto" in size) mode = false !== size.auto ? "auto" : "adaptive";
    else {
        const m = size.mode;
        mode = "auto" === m || "adaptive" === m || "fixed" === m ? m : "auto";
    }
    return {
        mode,
        ratio: finite(size.ratio, defaults.ratio),
        min: finite(size.min, defaults.min),
        max: finite(size.max, defaults.max),
        value: finite(size.value, defaults.value)
    };
};
const isDefaultElementSize = (size, defaults)=>size.mode === defaults.mode && size.min === defaults.min && size.ratio === defaults.ratio && size.max === defaults.max && size.value === defaults.value;
const elementSizeCss = (size, defaults)=>{
    if ("fixed" === size.mode) return `${size.value}px`;
    if ("auto" === size.mode) {
        const { min, ratio, max } = defaults;
        return `clamp(${min}px, ${ratio}cqw, ${max}px)`;
    }
    return `clamp(${size.min}px, ${size.ratio}cqw, ${size.max}px)`;
};
const DEFAULT_POSITION = {
    top: 50,
    left: 50
};
const DEFAULT_ANCHOR = "auto";
const ANCHOR_OFFSETS = {
    "top-left": {
        x: 0,
        y: 0
    },
    "top-center": {
        x: 50,
        y: 0
    },
    "top-right": {
        x: 100,
        y: 0
    },
    "center-left": {
        x: 0,
        y: 50
    },
    center: {
        x: 50,
        y: 50
    },
    "center-right": {
        x: 100,
        y: 50
    },
    "bottom-left": {
        x: 0,
        y: 100
    },
    "bottom-center": {
        x: 50,
        y: 100
    },
    "bottom-right": {
        x: 100,
        y: 100
    }
};
const parseAnchor = (raw)=>{
    if ("proportional" === raw) return "auto";
    return "string" == typeof raw && Object.hasOwn(ANCHOR_OFFSETS, raw) ? raw : DEFAULT_ANCHOR;
};
const axisOffset = (anchor, axis)=>"auto" === anchor ? null : ANCHOR_OFFSETS[anchor][axis];
const parsePercent = (raw, fallback)=>{
    if ("number" == typeof raw) return Number.isFinite(raw) ? raw : fallback;
    if ("string" != typeof raw) return fallback;
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) ? value : fallback;
};
const round2 = (value)=>Math.round(100 * value) / 100;
const percentString = (value)=>`${round2(value)}%`;
const storedPosition = (position)=>({
        top: percentString(position.top),
        left: percentString(position.left)
    });
const span = (container, element)=>Math.max(0, container - element);
const OPEN_BOUNDS = {
    lo: -1 / 0,
    hi: 1 / 0
};
const tighten = (bounds, current, container, element)=>({
        lo: Math.max(bounds.lo, Math.min(0, current)),
        hi: Math.min(bounds.hi, Math.max(span(container, element), current))
    });
const advance = (raw, current, bounds, container, element)=>{
    const next = tighten(bounds, current, container, element);
    return {
        px: Math.min(Math.max(raw, next.lo), next.hi),
        bounds: next
    };
};
const toPx = (percent, container, element, offset)=>null === offset ? span(container, element) * percent / 100 : container * percent / 100 - element * offset / 100;
const MARKER_TOP_BAND = 10;
const markerCorner = (position)=>{
    const vertical = position.top <= MARKER_TOP_BAND ? "bottom" : "top";
    const horizontal = position.left >= 50 ? "left" : "right";
    return `${vertical}-${horizontal}`;
};
const toPercent = (px, container, element, offset)=>{
    if (null === offset) {
        const free = span(container, element);
        return 0 === free ? 0 : round2(100 * px / free);
    }
    return 0 === container ? 0 : round2(100 * (px + element * offset / 100) / container);
};
const reanchor = (position, from, to, container, element)=>({
        left: toPercent(toPx(position.left, container.width, element.width, axisOffset(from, "x")), container.width, element.width, axisOffset(to, "x")),
        top: toPercent(toPx(position.top, container.height, element.height, axisOffset(from, "y")), container.height, element.height, axisOffset(to, "y"))
    });
const positionStyle = (p, anchor)=>({
        top: `${p.top}%`,
        left: `${p.left}%`,
        transform: `translate(-${axisOffset(anchor, "x") ?? p.left}%, -${axisOffset(anchor, "y") ?? p.top}%)`
    });
const CARD_TAG = "picture-studio";
const EDITOR_TAG = "picture-studio-editor";
const LIST_TAG = "picture-studio-badge-list";
const FORM_TAG = "picture-studio-badge-form";
const PICKER_TAG = "picture-studio-anchor-picker";
const ICON_TAG = "picture-studio-state-icon";
const LABEL_TAG = "picture-studio-state-label";
const ELEMENT_FORM_TAG = "picture-studio-element-form";
const PROBE_TAG = "picture-studio-visibility-probe";
const VISIBILITY_SECTION_TAG = "picture-studio-visibility-section";
const HEADING_TAG = "picture-studio-heading";
const SECTION_TAG = "picture-studio-section";
const HEADING_SECTION_TAG = "picture-studio-heading-section";
const PROBE_TYPE = `custom:${PROBE_TAG}`;
const CARD_TYPE = "custom:picture-studio";
const CUSTOM_PREFIX = "custom:";
const CORE_BADGE_TYPES = [
    "entity",
    "shortcut"
];
const isSupportedBadgeType = (type)=>type.startsWith(CUSTOM_PREFIX) || CORE_BADGE_TYPES.includes(type);
const assertNever = (value, what)=>{
    throw new Error(`picture-studio: unhandled ${what}: ${String(value)}`);
};
const DEFAULT_LABEL_SHOW = [
    "state"
];
const LABEL_PARTS = [
    "state",
    "name"
];
const normalizeLabelShow = (raw)=>{
    if (!Array.isArray(raw)) return [
        ...DEFAULT_LABEL_SHOW
    ];
    const seen = new Set();
    for (const entry of raw)if ("string" == typeof entry && LABEL_PARTS.includes(entry)) seen.add(entry);
    return [
        ...seen
    ];
};
const imagePath = (value)=>"object" == typeof value ? value.media_content_id : value;
const hasHeading = (heading)=>!!(heading?.title || heading?.icon || heading?.badges?.length);
const STUB_IMAGE = "https://demo.home-assistant.io/stub_config/floorplan.png";
const isRecord = (value)=>"object" == typeof value && null !== value && !Array.isArray(value);
const normalizePosition = (raw)=>{
    if (!isRecord(raw)) return {
        ...DEFAULT_POSITION
    };
    return {
        top: parsePercent(raw.top, DEFAULT_POSITION.top),
        left: parsePercent(raw.left, DEFAULT_POSITION.left)
    };
};
const normalizeElementConfig = (raw, index)=>{
    if ("state-icon" === raw.type) return {
        ...raw,
        type: "state-icon",
        size: normalizeElementSize(raw.size, DEFAULT_ICON_SIZE),
        chrome: normalizeIconChrome(raw.chrome),
        halo: true === raw.halo
    };
    if ("state-label" === raw.type) return {
        ...raw,
        type: "state-label",
        size: normalizeElementSize(raw.size, DEFAULT_LABEL_SIZE),
        chrome: normalizeLabelChrome(raw.chrome),
        halo: true === raw.halo,
        show: normalizeLabelShow(raw.show)
    };
    throw new Error(`picture-studio: items[${index}].config has an unreadable type`);
};
const hasVisibility = (item)=>"unknown" !== item.type && Array.isArray(item.visibility) && item.visibility.length > 0;
const normalizeConfig = (raw)=>{
    if (!isRecord(raw)) throw new Error("picture-studio: config must be an object");
    const rawItems = raw.items ?? [];
    if (!Array.isArray(rawItems)) throw new Error("picture-studio: `items` must be a list");
    const items = rawItems.map((entry, index)=>{
        if (!isRecord(entry)) throw new Error(`picture-studio: items[${index}] must be an object`);
        const unknown = (reason, token)=>({
                type: "unknown",
                raw: entry,
                reason,
                ...token ? {
                    token
                } : {}
            });
        const type = entry.type;
        if ("badge" !== type && "element" !== type) return unknown("item-type", "string" == typeof type ? type : void 0);
        if (!isRecord(entry.config)) return unknown("config-missing", type);
        if ("element" === type) {
            const kind = entry.config.type;
            if ("state-icon" !== kind && "state-label" !== kind) return unknown("element-type", "string" == typeof kind ? kind : void 0);
        }
        const position = normalizePosition(entry.position);
        const anchor = parseAnchor((isRecord(entry.position) ? entry.position.anchor : void 0) ?? entry.anchor);
        const visibility = entry.visibility;
        const base = {
            position,
            anchor,
            ...void 0 !== visibility ? {
                visibility
            } : {}
        };
        return "badge" === type ? {
            ...base,
            type,
            config: entry.config
        } : {
            ...base,
            type,
            config: normalizeElementConfig(entry.config, index)
        };
    });
    const record = raw;
    const { title, heading: rawHeading, ...rest } = record;
    const heading = isRecord(rawHeading) ? {
        ...rawHeading
    } : {};
    if (void 0 === heading.title && "string" == typeof title) heading.title = title;
    return {
        ...rest,
        ...hasHeading(heading) ? {
            heading
        } : {},
        items
    };
};
const storedConfig = (config)=>({
        ...config,
        items: config.items.map((item)=>{
            if ("unknown" === item.type) return item.raw;
            const stored = {
                ...item,
                position: {
                    ...storedPosition(item.position),
                    ..."auto" === item.anchor ? {} : {
                        anchor: item.anchor
                    }
                }
            };
            delete stored.anchor;
            if (void 0 === item.visibility || Array.isArray(item.visibility) && 0 === item.visibility.length) delete stored.visibility;
            if ("element" === item.type) {
                const element = item.config;
                const common = (rest, size, halo, sizeDefaults)=>{
                    const out = {
                        ...rest
                    };
                    if (!isDefaultElementSize(size, sizeDefaults)) out.size = size;
                    if (halo) out.halo = true;
                    return out;
                };
                if ("state-label" === element.type) {
                    const { size, chrome, halo, show, ...rest } = element;
                    const config = common({
                        ...rest
                    }, size, halo, DEFAULT_LABEL_SIZE);
                    if (chrome && !isDefaultLabelChrome(chrome)) config.chrome = chrome;
                    if (show && !(1 === show.length && "state" === show[0])) config.show = show;
                    stored.config = config;
                } else if ("state-icon" === element.type) {
                    const { size, chrome, halo, ...rest } = element;
                    const config = common({
                        ...rest
                    }, size, halo, DEFAULT_ICON_SIZE);
                    if (chrome && !isDefaultIconChrome(chrome)) config.chrome = chrome;
                    stored.config = config;
                } else assertNever(element, "element kind");
            }
            return stored;
        })
    });
const BACKGROUND_KEYS = [
    "entity",
    "image_entity",
    "image",
    "camera_image",
    "camera_view",
    "state_image",
    "state_filter",
    "dark_mode_image",
    "dark_mode_filter",
    "aspect_ratio",
    "filter"
];
const stubConfig = ()=>({
        type: CARD_TYPE,
        image: STUB_IMAGE,
        items: []
    });
const DRAG_THRESHOLD_PX = 4;
const hasMoved = (dx, dy)=>dx * dx + dy * dy > DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX;
const DRAG_HOLD_MS = 300;
const isDrag = (travelled, heldMs, displaced)=>travelled || heldMs >= DRAG_HOLD_MS && displaced;
const createDragController = (options)=>{
    let root;
    let state;
    let emptyPress;
    const now = ()=>(options.now ?? performance.now.bind(performance))();
    const onPointerDown = (ev)=>{
        if (0 !== ev.button) return;
        if (state) return;
        emptyPress = void 0;
        const hit = options.getIndexedWrapper(ev.target);
        if (!hit) {
            emptyPress = ev.pointerId;
            return;
        }
        const surface = options.getSurface();
        if (!surface) return;
        const box = hit.element.getBoundingClientRect();
        const surfaceBox = surface.getBoundingClientRect();
        state = {
            hit,
            pointerId: ev.pointerId,
            grabX: ev.clientX - box.left,
            grabY: ev.clientY - box.top,
            surface: surfaceBox,
            width: box.width,
            height: box.height,
            x: box.left - surfaceBox.left,
            y: box.top - surfaceBox.top,
            boundsX: OPEN_BOUNDS,
            boundsY: OPEN_BOUNDS,
            startX: ev.clientX,
            startY: ev.clientY,
            moved: false,
            downAt: now(),
            originX: box.left - surfaceBox.left,
            originY: box.top - surfaceBox.top,
            originStyle: {
                left: hit.element.style.left,
                top: hit.element.style.top,
                transform: hit.element.style.transform
            }
        };
        hit.element.setPointerCapture(ev.pointerId);
        hit.element.classList.add("dragging");
        hit.element.style.left = `${state.x}px`;
        hit.element.style.top = `${state.y}px`;
        hit.element.style.transform = "none";
        ev.preventDefault();
        ev.stopPropagation();
    };
    const onPointerMove = (ev)=>{
        if (!state || ev.pointerId !== state.pointerId) return;
        state.moved ||= hasMoved(ev.clientX - state.startX, ev.clientY - state.startY);
        const nextX = advance(ev.clientX - state.surface.left - state.grabX, state.x, state.boundsX, state.surface.width, state.width);
        const nextY = advance(ev.clientY - state.surface.top - state.grabY, state.y, state.boundsY, state.surface.height, state.height);
        state.x = nextX.px;
        state.boundsX = nextX.bounds;
        state.y = nextY.px;
        state.boundsY = nextY.bounds;
        state.hit.element.style.left = `${state.x}px`;
        state.hit.element.style.top = `${state.y}px`;
        if (options.onMove) {
            const anchor = options.getAnchor(state.hit.index);
            options.onMove(state.hit.index, {
                left: toPercent(state.x, state.surface.width, state.width, axisOffset(anchor, "x")),
                top: toPercent(state.y, state.surface.height, state.height, axisOffset(anchor, "y"))
            });
        }
        ev.preventDefault();
    };
    const endGesture = (ev, cancelled)=>{
        if (!state || ev.pointerId !== state.pointerId) return;
        const { hit, x, y, surface, width, height, moved, downAt, originX, originY, originStyle } = state;
        state = void 0;
        hit.element.releasePointerCapture(ev.pointerId);
        hit.element.classList.remove("dragging");
        const displaced = x !== originX || y !== originY;
        if (cancelled || !isDrag(moved, now() - downAt, displaced)) {
            hit.element.style.left = originStyle.left;
            hit.element.style.top = originStyle.top;
            hit.element.style.transform = originStyle.transform;
        } else {
            const anchor = options.getAnchor(hit.index);
            const position = {
                left: toPercent(x, surface.width, width, axisOffset(anchor, "x")),
                top: toPercent(y, surface.height, height, axisOffset(anchor, "y"))
            };
            const style = positionStyle(position, anchor);
            hit.element.style.left = style.left;
            hit.element.style.top = style.top;
            hit.element.style.transform = style.transform;
            options.onCommit(hit.index, position);
        }
        if (!cancelled) options.onSelect(hit.index);
    };
    const onPointerUp = (ev)=>{
        if (emptyPress === ev.pointerId && 0 === ev.button) {
            emptyPress = void 0;
            options.onSelect(void 0);
            return;
        }
        endGesture(ev, false);
    };
    const onPointerCancel = (ev)=>{
        if (emptyPress === ev.pointerId) {
            emptyPress = void 0;
            return;
        }
        endGesture(ev, true);
    };
    const onTouchMove = (ev)=>{
        if (!state) return;
        if (!ev.cancelable) return;
        ev.preventDefault();
    };
    return {
        attach (element) {
            if (root) return;
            root = element;
            root.addEventListener("pointerdown", onPointerDown);
            root.addEventListener("pointermove", onPointerMove);
            root.addEventListener("pointerup", onPointerUp);
            root.addEventListener("pointercancel", onPointerCancel);
            root.addEventListener("touchmove", onTouchMove, {
                passive: false
            });
        },
        detach () {
            root?.removeEventListener("pointerdown", onPointerDown);
            root?.removeEventListener("pointermove", onPointerMove);
            root?.removeEventListener("pointerup", onPointerUp);
            root?.removeEventListener("pointercancel", onPointerCancel);
            root?.removeEventListener("touchmove", onTouchMove);
            root = void 0;
            state = void 0;
            emptyPress = void 0;
        },
        draggingIndex () {
            return state?.hit.index;
        }
    };
};
const MARKER_CORNERS = [
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right"
];
const ERROR_BADGE_TAG = "hui-error-badge";
const PRIMING_TYPE = "picture-studio-priming";
let lastPreviewHeight = 0;
const RESERVE_FRAMES = 3;
class PictureStudioCard extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        preview: {
            type: Boolean
        },
        editing: {
            state: true
        },
        selected: {
            state: true
        },
        isPanel: {
            type: Boolean,
            reflect: true
        },
        _config: {
            state: true
        }
    };
    _hass;
    _bgElement;
    _elements = [];
    _wrappers = [];
    _probes = [];
    _renderedTypes = [];
    _awaitingErrorBadge = false;
    _unregisterCard;
    _unsubscribe;
    _drag = createDragController({
        getIndexedWrapper: (target)=>{
            const wrapper = target?.closest?.(".item");
            const index = wrapper?.dataset.index;
            return wrapper && void 0 !== index ? {
                element: wrapper,
                index: Number(index)
            } : void 0;
        },
        getSurface: ()=>this.renderRoot.querySelector(".layer"),
        getAnchor: (index)=>{
            const item = this._config?.items[index];
            if (!item || "unknown" === item.type) return "auto";
            return item.anchor ?? "auto";
        },
        onCommit: (index, position)=>activeEditor()?.patchPosition(index, position),
        onMove: (index, position)=>{
            const wrapper = this._wrappers[index];
            if (wrapper?.classList.contains("conditional")) this._applyMarkerCorner(wrapper, position);
        },
        onSelect: (index)=>activeEditor()?.select(index, "picture")
    });
    constructor(){
        super();
        this.preview = false;
        this.editing = false;
    }
    set hass(hass) {
        this._hass = hass;
        if (this._bgElement) this._bgElement.hass = hass;
        for (const el of this._elements)if (el) el.hass = hass;
        for (const probe of this._probes)if (probe) probe.hass = hass;
    }
    get hass() {
        return this._hass;
    }
    static getStubConfig() {
        return stubConfig();
    }
    static getConfigElement() {
        return document.createElement(EDITOR_TAG);
    }
    setConfig(config) {
        this._config = normalizeConfig(config);
        this._config.items.forEach((item, index)=>{
            if ("unknown" !== item.type) return;
            console.warn(`picture-studio: items[${index}] ignored (${item.reason}${item.token ? `: ${item.token}` : ""})`);
        });
    }
    getCardSize() {
        return 4;
    }
    getGridOptions() {
        return {
            columns: 12,
            rows: "auto",
            min_columns: 3
        };
    }
    _syncEditing() {
        const editor = activeEditor();
        const editing = this.preview && void 0 !== editor && this._inEditPreview();
        const selected = editing ? editor?.selectedIndex() : void 0;
        if (selected !== this.selected) this.selected = selected;
        if (editing === this.editing) return;
        this.editing = editing;
    }
    _inEditPreview() {
        let current = this;
        while(current){
            if (current.closest("hui-card-options, hui-card-edit-mode")) return false;
            const root = current.getRootNode();
            current = root instanceof ShadowRoot ? root.host : null;
        }
        return true;
    }
    _syncEditingAndDrag() {
        this._syncEditing();
        const root = this.hasUpdated ? this.renderRoot.querySelector(".root") : null;
        if (this.editing && root instanceof HTMLElement) this._drag.attach(root);
        else this._drag.detach();
        if (this.editing) this._unregisterCard ??= registerCard(this);
        else {
            this._unregisterCard?.();
            this._unregisterCard = void 0;
        }
        this._config?.items.forEach((item, index)=>{
            if ("element" !== item.type) return;
            const child = this._elements[index];
            if (child) child.editing = this.editing;
        });
    }
    connectedCallback() {
        super.connectedCallback();
        if (lastPreviewHeight > 0 && void 0 !== activeEditor()) {
            this.style.minHeight = `${lastPreviewHeight}px`;
            let frames = 0;
            const release = ()=>{
                if (++frames < RESERVE_FRAMES) return void requestAnimationFrame(release);
                this.style.removeProperty("min-height");
            };
            requestAnimationFrame(release);
        }
        this._unsubscribe = subscribeEditors(()=>this._syncEditingAndDrag());
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        this._unsubscribe?.();
        this._unsubscribe = void 0;
        this._unregisterCard?.();
        this._unregisterCard = void 0;
        this._drag.detach();
    }
    updated(changed) {
        if (this._unregisterCard) {
            const box = this.getBoundingClientRect().height;
            if (box > 0) {
                const style = getComputedStyle(this);
                const margins = (Number.parseFloat(style.marginTop) || 0) + (Number.parseFloat(style.marginBottom) || 0);
                lastPreviewHeight = Math.ceil(box + margins);
            }
        }
        const configChanged = changed.has("_config");
        if (configChanged || changed.has("preview") || changed.has("editing")) this._syncEditingAndDrag();
        if (changed.has("preview")) {
            for (const probe of this._probes)if (probe) probe.preview = this.preview;
        }
        if (configChanged) {
            this._syncBackground();
            this._syncItems();
        } else if (changed.has("editing") || changed.has("selected") || changed.has("preview")) this._applyMarks(this._config?.items ?? []);
    }
    get _layer() {
        return this.renderRoot.querySelector(".layer");
    }
    _bgConfig(config) {
        const out = {
            type: "image",
            tap_action: {
                action: "none"
            },
            hold_action: {
                action: "none"
            }
        };
        for (const key of BACKGROUND_KEYS){
            const value = config[key];
            if (void 0 !== value) out[key] = value;
        }
        if (void 0 !== config.image) out.image = imagePath(config.image);
        if (void 0 !== config.dark_mode_image) out.dark_mode_image = imagePath(config.dark_mode_image);
        return out;
    }
    async _syncBackground() {
        const root = this.renderRoot.querySelector(".root");
        if (!root) return;
        if (!this._bgElement) {
            const config = this._config;
            if (!config) return;
            const bgConfig = this._bgConfig(config);
            const helpers = await window.loadCardHelpers();
            if (!this._bgElement) {
                const el = helpers.createHuiElement(bgConfig);
                el.className = "background";
                this._bgElement = el;
                root.insertBefore(el, root.querySelector(".layer"));
            }
        }
        const config = this._config;
        if (config) this._bgElement.setConfig(this._bgConfig(config));
        if (this._hass) this._bgElement.hass = this._hass;
    }
    async _syncItems() {
        const layer = this._layer;
        if (!layer) return;
        const shapesOf = (list)=>list.map((item)=>"unknown" === item.type ? "unknown::" : `${item.type}:${String(item.config.type ?? "")}:${hasVisibility(item) ? "v" : ""}`);
        let items = this._config?.items ?? [];
        let types = shapesOf(items);
        const sameShape = types.length === this._renderedTypes.length && types.every((t, i)=>t === this._renderedTypes[i]);
        if (sameShape) items.forEach((item, index)=>{
            if ("unknown" === item.type) return;
            const child = this._elements[index];
            if (!child) return;
            child.setConfig(item.config);
            if (this._hass) child.hass = this._hass;
            const probe = this._probes[index];
            if (probe) probe.config = {
                type: PROBE_TYPE,
                visibility: item.visibility
            };
        });
        else {
            const helpers = await window.loadCardHelpers();
            items = this._config?.items ?? [];
            types = shapesOf(items);
            layer.replaceChildren();
            this._elements = [];
            this._wrappers = [];
            this._probes = [];
            items.forEach((item, index)=>{
                const child = this._createChild(item, helpers);
                if (!child) {
                    this._elements.push(void 0);
                    this._wrappers.push(void 0);
                    this._probes.push(void 0);
                    return;
                }
                const wrapper = document.createElement("div");
                wrapper.className = `item ${item.type}`;
                wrapper.dataset.index = String(index);
                if (this._hass) child.hass = this._hass;
                wrapper.append(child);
                const probe = this._createProbe(item);
                if (probe) layer.append(probe);
                layer.append(wrapper);
                this._elements.push(child);
                this._wrappers.push(wrapper);
                this._probes.push(probe);
            });
            this._renderedTypes = types;
        }
        this._applyPositions(items);
    }
    _createChild(item, helpers) {
        if ("unknown" === item.type) return;
        if ("badge" === item.type) {
            const type = String(item.config.type ?? "");
            const el = helpers.createBadgeElement(item.config);
            if (type && !isSupportedBadgeType(type) && el.tagName.toLowerCase() !== ERROR_BADGE_TAG) {
                const message = `Unsupported badge type: ${type}`;
                if (!customElements.get(ERROR_BADGE_TAG)) return this._primeErrorBadge(helpers);
                try {
                    const errorBadge = document.createElement(ERROR_BADGE_TAG);
                    errorBadge.setConfig({
                        type: "error",
                        error: message,
                        origConfig: item.config
                    });
                    console.error("badge", type, new Error(message));
                    return errorBadge;
                } catch  {
                    return;
                }
            }
            if (this.editing && el.tagName.toLowerCase() === ERROR_BADGE_TAG) el.style.display = "";
            return el;
        }
        let tag;
        if ("state-label" === item.config.type) tag = LABEL_TAG;
        else if ("state-icon" === item.config.type) tag = ICON_TAG;
        if (!tag) return;
        const el = document.createElement(tag);
        el.setConfig(item.config);
        el.editing = this.editing;
        return el;
    }
    _primeErrorBadge(helpers) {
        const log = console.error;
        console.error = (...args)=>{
            if (args[1] !== PRIMING_TYPE) log(...args);
        };
        try {
            helpers.createBadgeElement({
                type: PRIMING_TYPE
            });
        } finally{
            console.error = log;
        }
        if (!this._awaitingErrorBadge) {
            this._awaitingErrorBadge = true;
            customElements.whenDefined(ERROR_BADGE_TAG).then(()=>{
                this._awaitingErrorBadge = false;
                if (!this.isConnected) return;
                this._renderedTypes = [];
                this._syncItems();
            });
        }
    }
    _createProbe(item) {
        if ("unknown" === item.type || this.editing || !hasVisibility(item)) return;
        const probe = document.createElement("hui-card");
        probe.className = "probe";
        probe.config = {
            type: PROBE_TYPE,
            visibility: item.visibility
        };
        probe.preview = this.preview;
        if (this._hass) probe.hass = this._hass;
        probe.load?.();
        return probe;
    }
    _applyMarks(items) {
        const dragging = this._drag.draggingIndex();
        items.forEach((item, index)=>{
            const wrapper = this._wrappers[index];
            if (!wrapper) return;
            if ("unknown" === item.type) return;
            wrapper.classList.toggle("selected", this.editing && index === this.selected);
            const conditional = this.preview && hasVisibility(item);
            wrapper.classList.toggle("conditional", conditional);
            if (index === dragging) return;
            this._applyMarkerCorner(wrapper, conditional ? item.position : void 0);
        });
    }
    _applyPositions(items) {
        this._applyMarks(items);
        const dragging = this._drag.draggingIndex();
        items.forEach((item, index)=>{
            const wrapper = this._wrappers[index];
            if (!wrapper) return;
            if ("unknown" === item.type) return;
            if (index === dragging) return;
            const style = positionStyle(item.position, item.anchor);
            wrapper.style.top = style.top;
            wrapper.style.left = style.left;
            wrapper.style.transform = style.transform;
        });
    }
    _applyMarkerCorner(wrapper, position) {
        const corner = position ? markerCorner(position) : void 0;
        for (const c of MARKER_CORNERS)wrapper.classList.toggle(`marker-${c}`, c === corner);
    }
    reanchor(index, anchor) {
        const item = this._config?.items[index];
        const wrapper = this._wrappers[index];
        const layer = this._layer;
        if (!item || !wrapper || !layer || "unknown" === item.type || item.anchor === anchor) return;
        return reanchor(item.position, item.anchor, anchor, layer.getBoundingClientRect(), wrapper.getBoundingClientRect());
    }
    viewportTop() {
        const rect = this.getBoundingClientRect();
        return rect.height > 0 ? rect.top : void 0;
    }
    render() {
        if (!this._config) return A;
        return lit_html_b`
      <ha-card>
        ${hasHeading(this._config.heading) ? lit_html_b`
                <picture-studio-heading
                  .hass=${this.hass}
                  .heading=${this._config.heading}
                  .preview=${this.preview}
                ></picture-studio-heading>
              ` : A}
        <div class="root ${this.editing ? "editing" : ""} ${this.preview ? "previewing" : ""}">
          <div class="layer"></div>
        </div>
      </ha-card>
    `;
    }
    static styles = css_tag_i`
    /* hui-card is height: 100%, so a card that does not claim that height renders
       at its natural size and spills out of the cell. With a fixed row count in
       grid_options the cell is shorter than the image, and without these rules the
       image is drawn over whatever sits below.
       The vertical overflow scrolls rather than being clipped, so the bottom of the
       image — and any badge on it — stays reachable. Horizontally there is nothing
       to reach: positions are clamped to the image width, and a scrollbar there
       would only come from the card's own rounding. */
    :host {
      display: block;
      height: 100%;
      /* mdi:eye, inlined once as a mask source. Named here rather than at the
         call site so the glyph is one edit away from being another one. The
         open eye, not the crossed-out one: the mark says the item has
         visibility conditions, not that it is hidden. */
      --psc-marker-glyph: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z'/></svg>");
    }
    ha-card {
      height: 100%;
      overflow-x: hidden;
      overflow-y: auto;
    }
    /* .root holds only the background element in normal flow, so the drag
       surface matches the image's aspect ratio exactly.
       It is also the size container: an element's clamp is written in cqw, i.e.
       a percentage of THIS box. Without this declaration cqw silently falls back
       to the viewport, which is the very bug the element exists to fix. */
    .root {
      position: relative;
      container-type: inline-size;
    }
    .background {
      display: block;
      width: 100%;
    }
    /* While editing, pointer events must not reach the background — otherwise a
       click on the image during badge positioning would fire tap_action. */
    .editing .background {
      pointer-events: none;
    }
    /* The layer is transparent to pointers; only the wrappers catch them, so
       the image stays clickable between badges. */
    .layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    /* The probe is a hui-card carrying the item's conditions. It stays in the
       DOM — the Lit context a view_columns condition consumes resolves through
       it, and display: none is not detachment — and never draws.
       The important beats the inline display hui-card drives on itself, without
       touching the hidden attribute, which is the signal. */
    .probe {
      display: none !important;
    }
    .probe[hidden] + .item {
      display: none;
    }
    /* max-content, not shrink-to-fit: an absolutely positioned box with a left
       and no right is sized against the space remaining to its right, which is
       zero at left:100% — the badge would collapse to its minimum width and
       wrap its text. The transform runs after layout, so it cannot give the
       space back. Sizing to the content also keeps the width constant while
       dragging, which the drag clamp relies on: it measures the badge once at
       pointerdown and bounds the gesture to [0, W - w]. */
    .item {
      position: absolute;
      width: max-content;
      pointer-events: auto;
    }
    /* A panel view saves the theme's card tokens under --restore-card-* and then
       zeroes them for every descendant, so a card that fills the view carries no
       border, radius or shadow. Custom properties inherit, so that zeroing
       crosses into our shadow DOM and reaches a badge, which reads
       --ha-card-border-width and --ha-card-box-shadow to draw its own outline —
       a badge in our card lost the outline the same badge wears in a sections
       view. Home Assistant's own container cards answer this with exactly these
       three declarations, on the box that holds their children; ours is .item.
       The host keeps the zeroed values, so the card still touches the edges.
       Conditional because --restore-card-* exists only under a panel view:
       applied everywhere, the declarations would be invalid elsewhere and a
       badge would fall back to its own 1px, overruling a theme that asked for
       none. */
    :host([ispanel]) .item {
      --ha-card-border-radius: var(--restore-card-border-radius);
      --ha-card-border-width: var(--restore-card-border-width);
      --ha-card-box-shadow: var(--restore-card-box-shadow);
    }
    /* While editing, the wrapper keeps the pointer and the badge never sees a
       click, so tapping a badge cannot toggle a light. */
    .editing .item {
      /* Pointer, not grab: clicking opens the badge's form, which is the more
         discoverable of the two gestures. Grab belongs to the gesture itself. */
      cursor: pointer;
      touch-action: none;
      /* The rings follow this radius; badges are pills, so match them. */
      border-radius: var(--ha-badge-border-radius, 999px);
    }
    /* Elements (state-icon) have a square shape; the pill radius is wrong for
       them. Badges keep the default pill via the rule above. */
    .editing .item.element {
      border-radius: 4px;
    }
    .editing .item.dragging {
      cursor: grabbing;
    }
    /* Two independent channels, so a badge can carry both marks at once and stay
       readable — hovering the selected badge is not a no-op. The weights follow
       the meanings: a soft halo for "under the pointer", which is transient and
       needs no emphasis, and a hard ring for "this is the one whose form is
       open", which is a state the eye should find without hunting.
       The ring is an outline, not a box-shadow, because outline-offset leaves a
       real gap the image shows through; a ring flush against the badge reads as
       part of it.
       The dragging class repeats the ring for the length of the gesture: the
       selection arrives through a re-render, and pointer capture plus the config
       round trip can each cost a frame. No transition anywhere, for the same
       reason — a re-entry would fade in from zero and turn a one-frame gap into
       a visible flash. */
    .editing .item:hover {
      box-shadow: 0 0 0 4px rgba(var(--rgb-primary-color, 3, 169, 244), 0.35);
    }
    /* Twin ring lives in badge-list.ts under .item.selected (--error-color, for
       items that are selected but refused a form). Two lines, not worth a shared
       module — the comment is the link between them. */
    .editing .item.selected,
    .editing .item.dragging {
      outline: 2px solid var(--primary-color);
      outline-offset: 1px;
    }
    /* The item being edited comes to the front. This is the one exception to
       "no z-index": it is an editor affordance, it never reaches the config,
       and it does not exist on a dashboard — the rendered stacking still has a
       single authority, the list order. .dragging is there in its own right:
       the selection arrives through a re-render, which pointer capture can
       precede by a frame. */
    .editing .item.selected,
    .editing .item.dragging {
      z-index: 1;
    }
    /* "This item carries conditions". Out of flow, so it adds nothing to the
       wrapper's max-content width: the halo, the ring and the radius keep
       tracing the item alone, and getBoundingClientRect — which the drag clamp
       measures — returns the same box it did before.
       Its own pointer-events, because \`.editing .item > *\` matches real
       children and not a pseudo-element. */
    /* Two pseudo-elements over one box: the disc below, the glyph above. One
       element cannot hold both — the mask that colours the glyph would clip the
       disc away with it.
       Both are out of flow, so neither adds anything to the wrapper's
       max-content width: the halo, the ring and the radius keep tracing the
       item alone, and getBoundingClientRect — which the drag clamp measures —
       returns the same box it did before. They carry their own pointer-events,
       because the rule muting the wrapper's children matches real children and
       not pseudo-elements.
       The corner comes in as four variables rather than being written on each
       pseudo-element, so the two stay glued together by construction. */
    /* The glyph leads and the disc follows. It is the eye that has to read on
       a photograph; the disc is only what separates it from one, and the ring
       between them is a constant so the two cannot drift apart. One value to
       change, and the disc, the mask and the corner offsets all follow. */
    .previewing .item.conditional {
      --psc-marker-glyph-size: 16px;
      --psc-marker-size: calc(var(--psc-marker-glyph-size) + 6px);
    }
    .previewing .item.conditional::before,
    .previewing .item.conditional::after {
      content: "";
      position: absolute;
      width: var(--psc-marker-size);
      height: var(--psc-marker-size);
      box-sizing: border-box;
      top: var(--psc-marker-top, auto);
      right: var(--psc-marker-right, auto);
      bottom: var(--psc-marker-bottom, auto);
      left: var(--psc-marker-left, auto);
      pointer-events: none;
    }
    /* The badge's own tokens, so the mark follows the theme wherever the card
       is dropped rather than carrying two hand-picked colours that would each
       be wrong in one of the two modes. */
    .previewing .item.conditional::before {
      border-radius: var(--ha-border-radius-circle, 50%);
      background: var(--ha-card-background, var(--card-background-color, #fff));
      /* 1px outright, not --ha-card-border-width: plenty of themes set that to
         0 and let a shadow separate their cards instead. Here the ring is what
         lifts the mark off a photograph, so it is not the theme's to remove —
         only its colour is. */
      border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
    }
    /* Same box as the disc, so the glyph needs no offset of its own: what is
       smaller and centred is the mask. --badge-color is what a badge colours
       its own icon with; outside one it resolves to the fallback, which is the
       colour a badge's icon takes when nothing overrides it. */
    .previewing .item.conditional::after {
      background-color: var(--badge-color, var(--secondary-text-color));
      -webkit-mask: var(--psc-marker-glyph) center /
        var(--psc-marker-glyph-size) var(--psc-marker-glyph-size) no-repeat;
      mask: var(--psc-marker-glyph) center / var(--psc-marker-glyph-size)
        var(--psc-marker-glyph-size) no-repeat;
    }
    /* Half the disc, so it straddles the corner exactly whatever its size. */
    .previewing .item.marker-top-right {
      --psc-marker-top: calc(var(--psc-marker-size) / -2);
      --psc-marker-right: calc(var(--psc-marker-size) / -2);
    }
    .previewing .item.marker-top-left {
      --psc-marker-top: calc(var(--psc-marker-size) / -2);
      --psc-marker-left: calc(var(--psc-marker-size) / -2);
    }
    .previewing .item.marker-bottom-right {
      --psc-marker-bottom: calc(var(--psc-marker-size) / -2);
      --psc-marker-right: calc(var(--psc-marker-size) / -2);
    }
    .previewing .item.marker-bottom-left {
      --psc-marker-bottom: calc(var(--psc-marker-size) / -2);
      --psc-marker-left: calc(var(--psc-marker-size) / -2);
    }
    .editing .item > * {
      pointer-events: none;
    }
  `;
}
const hassRenderChanged = (oldHass, newHass, entityId)=>{
    if (!oldHass || !newHass) return true;
    if (oldHass.connected !== newHass.connected || oldHass.themes !== newHass.themes || oldHass.locale !== newHass.locale || oldHass.localize !== newHass.localize || oldHass.formatEntityState !== newHass.formatEntityState || oldHass.formatEntityName !== newHass.formatEntityName || oldHass.config?.state !== newHass.config?.state) return true;
    if (!entityId) return false;
    if (oldHass.states?.[entityId] !== newHass.states?.[entityId]) return true;
    const entities = (h)=>h.entities?.[entityId];
    return entities(oldHass)?.display_precision !== entities(newHass)?.display_precision;
};
const STATE_COLORED_DOMAIN = new Set([
    "alarm_control_panel",
    "alert",
    "automation",
    "binary_sensor",
    "calendar",
    "camera",
    "climate",
    "cover",
    "device_tracker",
    "fan",
    "group",
    "humidifier",
    "input_boolean",
    "lawn_mower",
    "light",
    "lock",
    "media_player",
    "person",
    "plant",
    "remote",
    "schedule",
    "script",
    "siren",
    "sun",
    "switch",
    "timer",
    "update",
    "vacuum",
    "valve",
    "water_heater",
    "weather"
]);
const TIMESTAMP_STATE_DOMAINS = new Set([
    "ai_task",
    "button",
    "conversation",
    "datetime",
    "event",
    "image",
    "infrared",
    "input_button",
    "notify",
    "radio_frequency",
    "scene",
    "stt",
    "tag",
    "tts",
    "wake_word"
]);
const CLIMATE_HVAC_ACTION_TO_MODE = {
    cooling: "cool",
    defrosting: "heat",
    drying: "dry",
    fan: "fan_only",
    heating: "heat",
    idle: "off",
    off: "off",
    preheating: "heat"
};
const NAMED_COLORS = new Set([
    "primary",
    "accent",
    "disabled",
    "red",
    "pink",
    "purple",
    "deep-purple",
    "indigo",
    "blue",
    "light-blue",
    "cyan",
    "teal",
    "green",
    "light-green",
    "lime",
    "yellow",
    "amber",
    "orange",
    "deep-orange",
    "brown",
    "light-grey",
    "grey",
    "dark-grey",
    "blue-grey",
    "black",
    "white",
    "primary-text",
    "secondary-text"
]);
const UNAVAILABLE = "unavailable";
const UNKNOWN = "unknown";
const OFF = "off";
const domainOf = (entityId)=>entityId.substring(0, entityId.indexOf("."));
const slugifyState = (value)=>value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
const stateActive = (stateObj, state)=>{
    const domain = domainOf(stateObj.entity_id);
    const compareState = void 0 !== state ? state : stateObj?.state;
    if (TIMESTAMP_STATE_DOMAINS.has(domain)) return compareState !== UNAVAILABLE;
    if (compareState === UNAVAILABLE || compareState === UNKNOWN) return false;
    if (compareState === OFF && "alert" !== domain) return false;
    switch(domain){
        case "alarm_control_panel":
            return "disarmed" !== compareState;
        case "alert":
            return "idle" !== compareState;
        case "cover":
            return "closed" !== compareState;
        case "device_tracker":
        case "person":
            return "not_home" !== compareState;
        case "lawn_mower":
            return ![
                "docked",
                "paused"
            ].includes(compareState);
        case "lock":
            return "locked" !== compareState;
        case "media_player":
            return "standby" !== compareState;
        case "vacuum":
            return ![
                "idle",
                "docked",
                "paused"
            ].includes(compareState);
        case "valve":
            return "closed" !== compareState;
        case "plant":
            return "problem" === compareState;
        case "group":
            return [
                "on",
                "home",
                "open",
                "locked",
                "problem"
            ].includes(compareState);
        case "timer":
            return "active" === compareState;
        case "camera":
            return "streaming" === compareState;
    }
    return true;
};
const batteryStateColorProperty = (state)=>{
    const value = Number(state);
    if (Number.isNaN(value)) return;
    if (value >= 70) return "--state-sensor-battery-high-color";
    if (value >= 30) return "--state-sensor-battery-medium-color";
    return "--state-sensor-battery-low-color";
};
const groupDomain = (stateObj)=>{
    const entityIds = stateObj.attributes.entity_id ?? [];
    const domains = [
        ...new Set(entityIds.map(domainOf))
    ];
    return 1 === domains.length ? domains[0] : void 0;
};
const domainColorProperties = (domain, deviceClass, state, active)=>{
    const stateKey = slugifyState(state);
    const activeKey = active ? "active" : "inactive";
    const properties = [];
    if (deviceClass) properties.push(`--state-${domain}-${deviceClass}-${stateKey}-color`);
    properties.push(`--state-${domain}-${stateKey}-color`, `--state-${domain}-${activeKey}-color`, `--state-${activeKey}-color`);
    return properties;
};
const stateColorProperties = (stateObj, state)=>{
    const compareState = void 0 !== state ? state : stateObj?.state;
    const domain = domainOf(stateObj.entity_id);
    const deviceClass = stateObj.attributes.device_class;
    if ("sensor" === domain && "battery" === deviceClass) {
        const property = batteryStateColorProperty(compareState);
        if (property) return [
            property
        ];
    }
    if ("group" === domain) {
        const inner = groupDomain(stateObj);
        if (inner && STATE_COLORED_DOMAIN.has(inner)) return domainColorProperties(inner, deviceClass, compareState, stateActive(stateObj, state));
    }
    if (STATE_COLORED_DOMAIN.has(domain)) return domainColorProperties(domain, deviceClass, compareState, stateActive(stateObj, state));
};
const cssVariableChain = (properties)=>properties.reduceRight((rest, variable)=>`var(${variable}${rest ? `, ${rest}` : ""})`, void 0);
const stateColorCss = (stateObj, state)=>{
    const compareState = void 0 !== state ? state : stateObj?.state;
    if (compareState === UNAVAILABLE) return "var(--state-unavailable-color)";
    const properties = stateColorProperties(stateObj, state);
    return properties ? cssVariableChain(properties) : void 0;
};
const stateColorBrightness = (stateObj)=>{
    const brightness = stateObj.attributes.brightness;
    if ("number" == typeof brightness && "plant" !== domainOf(stateObj.entity_id)) return `brightness(${(brightness + 245) / 5}%)`;
    return "";
};
const itemColorCss = (stateObj, color)=>{
    if (!stateObj || !color || "none" === color) return;
    if ("state" !== color) {
        if (!stateActive(stateObj)) return;
        return NAMED_COLORS.has(color) ? `var(--${color}-color)` : color;
    }
    const hvacAction = stateObj.attributes.hvac_action;
    if (void 0 !== hvacAction) {
        const mode = CLIMATE_HVAC_ACTION_TO_MODE[hvacAction];
        return void 0 === mode ? void 0 : stateColorCss(stateObj, mode);
    }
    const rgb = stateObj.attributes.rgb_color;
    if (Array.isArray(rgb) && 3 === rgb.length) return `rgb(${rgb.join(",")})`;
    return stateColorCss(stateObj);
};
const hasAction = (action)=>void 0 !== action && "none" !== action.action;
const actionHandler = ()=>{
    const existing = document.body.querySelector("action-handler");
    if (existing) return existing;
    if (!customElements.get("action-handler")) return;
    return document.body.appendChild(document.createElement("action-handler"));
};
const FALLBACKS = new WeakMap();
const isClickable = (config)=>!config.tap_action || hasAction(config.tap_action) || hasAction(config.hold_action) || hasAction(config.double_tap_action);
const bindActions = (element, config)=>{
    const handler = actionHandler();
    if (handler?.bind) {
        const fallback = FALLBACKS.get(element);
        if (fallback) {
            element.removeEventListener("click", fallback);
            FALLBACKS.delete(element);
        }
        handler.bind(element, {
            hasHold: hasAction(config.hold_action),
            hasDoubleClick: hasAction(config.double_tap_action)
        });
        return;
    }
    if (FALLBACKS.has(element)) return;
    const fallback = ()=>{
        element.dispatchEvent(new CustomEvent("action", {
            detail: {
                action: "tap"
            }
        }));
    };
    FALLBACKS.set(element, fallback);
    element.addEventListener("click", fallback);
};
const relayActions = (element, currentConfig)=>{
    element.addEventListener("action", (ev)=>{
        const action = ev.detail?.action;
        const config = currentConfig();
        if (!action || !config) return;
        element.dispatchEvent(new CustomEvent("hass-action", {
            detail: {
                config,
                action
            },
            bubbles: true,
            composed: true
        }));
    });
};
const haloFilter = (sizeVar)=>{
    const base = sizeVar.replace(/-size$/, "");
    return `drop-shadow(var(${base}-outline, 0 0 1px rgba(255, 255, 255, 0.4))) drop-shadow(var(${base}-glow, 0 0 calc(var(${sizeVar}) * 0.06) rgba(0, 0, 0, 0.2)))`;
};
const chromeFillStyles = css_tag_i`
  :host([chrome]) .chrome::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--psc-chrome-fill);
    opacity: var(--psc-chrome-opacity, 1);
  }
`;
const interactionStyles = css_tag_i`
  :host([clickable]) {
    cursor: pointer;
  }
  /* The veil. Present whenever a chrome is, transparent until the mouse arrives,
     so only its opacity animates — nothing to re-rasterize. */
  :host([chrome]) .chrome::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--psc-item-color, var(--psc-inactive-color));
    opacity: 0;
    transition: opacity 120ms ease-out;
    pointer-events: none;
  }
  :host([chrome][clickable]:hover) .chrome::after {
    opacity: var(--psc-hover-opacity, 0.04);
  }
  :host([chrome][clickable]:active) .chrome::after {
    opacity: var(--psc-pressed-opacity, 0.12);
  }
  /* The grow, for the chromeless item only. Scale goes on the host — the card's
     wrapper carries translate(…) and must not be touched; 50% 50% is the default
     transform-origin, so the item scales from its own centre whatever its
     anchor. */
  :host([clickable]:not([chrome])) {
    transition: transform 120ms ease-out;
    will-change: transform;
  }
  :host([clickable]:not([chrome]):hover) {
    transform: scale(1.08);
  }
`;
const haloStyles = (sizeVar)=>css_tag_i`
  :host([halo]) .chrome {
    filter: ${css_tag_r(haloFilter(sizeVar))};
  }
`;
class PictureStudioStateIcon extends lit_element_i {
    static properties = {
        _config: {
            state: true
        },
        _hass: {
            state: true
        }
    };
    constructor(){
        super();
        relayActions(this, ()=>this._config);
    }
    setConfig(config) {
        this._config = config;
    }
    set hass(hass) {
        this._hass = hass;
    }
    get hass() {
        return this._hass;
    }
    shouldUpdate(changed) {
        if (changed.has("_config") || !changed.has("_hass")) return true;
        return hassRenderChanged(changed.get("_hass"), this._hass, this._config?.entity);
    }
    render() {
        const config = this._config;
        if (!config) return A;
        const stateObj = config.entity ? this._hass?.states?.[config.entity] : void 0;
        const hasPicture = !!(stateObj?.attributes?.entity_picture || stateObj?.attributes?.entity_picture_local);
        const suppressPicture = !config.show_entity_picture && hasPicture && !config.icon;
        const title = stateObj ? this._hass?.formatEntityName?.(stateObj, config.name) ?? A : A;
        return lit_html_b`
      <div class="chrome">
        <state-badge
          .hass=${this._hass}
          .stateObj=${stateObj}
          .overrideIcon=${config.icon}
          .color=${config.color ?? "state"}
          .overrideImage=${suppressPicture ? "" : void 0}
          title=${title}
        ></state-badge>
      </div>
    `;
    }
    updated(changed) {
        const config = this._config;
        if (!config) return;
        const stateObj = config.entity ? this._hass?.states?.[config.entity] : void 0;
        const itemColor = itemColorCss(stateObj, config.color ?? "state");
        if (itemColor) this.style.setProperty("--psc-item-color", itemColor);
        else this.style.removeProperty("--psc-item-color");
        if (!changed.has("_config")) return;
        this.style.setProperty("--psc-icon-size", elementSizeCss(config.size, DEFAULT_ICON_SIZE));
        const chrome = config.chrome;
        const on = !!chrome && "none" !== chrome.theme;
        this.toggleAttribute("chrome", on);
        if (on && chrome) {
            this.style.setProperty("--psc-chrome-fill", chromeFill(chrome.theme));
            this.style.setProperty("--psc-chrome-radius", `${chrome.radius}%`);
            this.style.setProperty("--psc-chrome-opacity", `${chrome.opacity}`);
            this.style.setProperty("--psc-content-ratio", `${chrome.content_ratio}`);
        } else for (const name of [
            "--psc-chrome-fill",
            "--psc-chrome-radius",
            "--psc-chrome-opacity",
            "--psc-content-ratio"
        ])this.style.removeProperty(name);
        this.toggleAttribute("halo", true === config.halo);
        this.toggleAttribute("clickable", isClickable(config));
        bindActions(this, config);
    }
    static styles = [
        chromeFillStyles,
        haloStyles("--psc-icon-size"),
        interactionStyles,
        css_tag_i`
    :host {
      display: block;
      line-height: 0;
      /* Captured from the page, where the theme defines it, so it can be handed
         back to state-badge below — and so the hover veil has a colour to fall
         back on when the item names none. */
      --psc-inactive-color: var(--state-inactive-color);
    }
    /* The chrome. Always present, styled only when the config asks for it, so
       the DOM shape never depends on the config. */
    .chrome {
      position: relative;
      /* Explicit: a shadow root inherits no reset, so the default is
         content-box. Border-box keeps the outer box at exactly --psc-icon-size
         whatever is ever drawn on its edge, which is what leaves the drag
         bounds, the anchoring and the stored percentages alone. */
      box-sizing: border-box;
      width: var(--psc-icon-size);
      height: var(--psc-icon-size);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    /* The shape and the clipping belong to the chrome: an unshaped, unclipped
       wrapper is exactly what "no chrome" means. */
    :host([chrome]) .chrome {
      border-radius: var(--psc-chrome-radius, 50%);
      /* At content_ratio 1 the picture fills the box and this is what clips it
         to the chrome's own silhouette — the chrome becomes the picture's
         frame rather than a disc behind it. */
      overflow: hidden;
    }
    /* state-badge paints an entity picture as a background-image on its own
       host and the glyph as a child sized by --mdc-icon-size, so scaling the
       badge scales both — one declaration, no special case for pictures. */
    :host([chrome]) state-badge {
      --state-badge-border-radius: var(--psc-chrome-radius);
      --state-badge-with-image-border-radius: var(--psc-chrome-radius);
      --state-badge-with-media-image-border-radius: var(--psc-chrome-radius);
    }
    /* state-badge ships :host { width: 40px }, so the size has to drive the box
       as well as the glyph. One value, one visual footprint: a glyph and an
       entity picture occupy the same square. */
    state-badge {
      /* state-badge sets --state-inactive-color: initial on its own host, which
         sends inactive entities to the host's own color — var(--state-icon-color),
         the #44739e blue of entity rows. Handing the theme's value back turns an
         off entity grey, which is what a Lovelace badge shows. An outer-tree rule
         beats a :host declaration, so this wins.
         Scope: only resolutions that pass through this token, i.e. inactive
         states. Active colours, a lit lamp's rgb_color and its brightness filter
         travel through other tokens and are untouched. */
      --state-inactive-color: var(--psc-inactive-color);
      width: calc(var(--psc-icon-size) * var(--psc-content-ratio, 1));
      height: calc(var(--psc-icon-size) * var(--psc-content-ratio, 1));
      --mdc-icon-size: calc(var(--psc-icon-size) * var(--psc-content-ratio, 1));
      display: flex;
      align-items: center;
      justify-content: center;
    }
  `
    ];
}
const STRINGS = {
    en: {
        items: "Items",
        stacking_hint: "The first items in the list are drawn on top.",
        anchor: "Position",
        anchor_anchored: "Anchored",
        ratio: "Ratio",
        size_and_position: "Size and position",
        size_mode: "Size",
        size_mode_adaptive: "Adaptive",
        size_mode_fixed: "Fixed",
        size_value: "Value",
        visibility: "Visibility",
        chrome_enabled: "Draw a chrome",
        chrome_radius: "Radius",
        chrome_opacity: "Opacity",
        chrome_content_ratio: "Content",
        halo_enabled: "Stand out",
        halo_enabled_helper: "Adds a shadow and a light rim so the element stays readable on any picture.",
        chrome_pill: "Pill",
        chrome_padding: "Padding",
        label_empty: "Empty",
        label_empty_hint: "This item shows nothing",
        visibility_visible: "Visible",
        visibility_hidden: "Hidden",
        visibility_invalid: "Invalid conditions",
        unknown_item: "Unreadable item",
        unknown_item_type: "Unknown item type",
        unknown_config_missing: "Missing config",
        unknown_element_type: "Unknown element type",
        unknown_badge_type: "Unknown badge type",
        unsupported_badge_type: "Unsupported badge type",
        badge_type_unavailable: "This badge type is not available on this Home Assistant.",
        visibility_unreadable: "Unreadable conditions",
        visibility_unreadable_body: "This item's conditions are not a list. They are ignored, and the item always shows.",
        visibility_reset: "Reset",
        section_background: "Background",
        section_filters: "Filters",
        section_entity: "Entity",
        picture_entity: "Image or camera entity",
        items_error: "Some items are unreadable",
        items_warning: "Some items need attention",
        aspect_ratio_hint: "16:9, 16x9, 1.78 or 56.25% — decimals use a point."
    },
    fr: {
        items: "Items",
        stacking_hint: "Les premiers items de la liste sont au-dessus.",
        anchor: "Position",
        anchor_anchored: "Ancré",
        ratio: "Ratio",
        size_and_position: "Taille et position",
        size_mode: "Taille",
        size_mode_adaptive: "Adaptative",
        size_mode_fixed: "Fixe",
        size_value: "Valeur",
        visibility: "Visibilité",
        chrome_enabled: "Dessiner un habillage",
        chrome_radius: "Rayon",
        chrome_opacity: "Opacité",
        chrome_content_ratio: "Contenu",
        halo_enabled: "Détacher",
        halo_enabled_helper: "Ajoute une ombre et un liseré clair pour rester lisible sur n'importe quelle image.",
        chrome_pill: "Pilule",
        chrome_padding: "Marge",
        label_empty: "Vide",
        label_empty_hint: "Cet item n'affiche rien",
        visibility_visible: "Visible",
        visibility_hidden: "Caché",
        visibility_invalid: "Conditions invalides",
        unknown_item: "Item illisible",
        unknown_item_type: "Type d'item inconnu",
        unknown_config_missing: "Config manquante",
        unknown_element_type: "Type d'élément inconnu",
        unknown_badge_type: "Type de badge inconnu",
        unsupported_badge_type: "Type de badge non pris en charge",
        badge_type_unavailable: "Ce type de badge n'est pas disponible sur ce Home Assistant.",
        visibility_unreadable: "Conditions illisibles",
        visibility_unreadable_body: "Les conditions de cet item ne forment pas une liste. Elles sont ignorées, et l'item reste toujours visible.",
        visibility_reset: "Réinitialiser",
        section_background: "Fond",
        section_filters: "Filtres",
        section_entity: "Entité",
        picture_entity: "Entité image ou caméra",
        items_error: "Des items sont illisibles",
        items_warning: "Des items demandent attention",
        aspect_ratio_hint: "16:9, 16x9, 1.78 ou 56.25% — les décimales s'écrivent avec un point."
    }
};
const languageOf = (hass)=>(hass?.locale?.language ?? hass?.language ?? "en").toLowerCase();
const localizeOwn = (hass, key)=>{
    const language = languageOf(hass);
    const table = STRINGS[language] ?? STRINGS[language.split("-")[0]] ?? STRINGS.en;
    return table[key] ?? STRINGS.en[key];
};
class PictureStudioStateLabel extends lit_element_i {
    static properties = {
        _config: {
            state: true
        },
        _hass: {
            state: true
        },
        editing: {
            type: Boolean
        }
    };
    constructor(){
        super();
        this.editing = false;
        relayActions(this, ()=>this._config);
    }
    setConfig(config) {
        this._config = config;
    }
    set hass(hass) {
        this._hass = hass;
    }
    get hass() {
        return this._hass;
    }
    shouldUpdate(changed) {
        if (changed.has("_config") || !changed.has("_hass")) return true;
        return hassRenderChanged(changed.get("_hass"), this._hass, this._config?.entity);
    }
    render() {
        const config = this._config;
        if (!config) return A;
        if (0 === config.show.length) {
            if (!this.editing) return A;
            return lit_html_b`<div class="placeholder">${localizeOwn(this._hass, "label_empty")}</div>`;
        }
        const stateObj = config.entity ? this._hass?.states?.[config.entity] : void 0;
        return lit_html_b`
      <div class="chrome">
        <div class="content">
          ${config.show.includes("name") && stateObj ? lit_html_b`<span class="name"
                  >${this._hass?.formatEntityName?.(stateObj, config.name) ?? ""}</span
                >` : A}
          ${config.show.includes("state") ? this._renderState(stateObj) : A}
        </div>
      </div>
    `;
    }
    _renderState(stateObj) {
        if (!stateObj) return A;
        if (customElements.get("state-display")) return lit_html_b`<state-display
        class="state"
        .hass=${this._hass}
        .stateObj=${stateObj}
        .content=${this._config?.state_content}
        .timeFormat=${this._config?.time_format}
        .name=${this._hass?.formatEntityName?.(stateObj, this._config?.name)}
      ></state-display>`;
        return lit_html_b`<span class="state">${this._hass?.formatEntityState?.(stateObj) ?? ""}</span>`;
    }
    updated(changed) {
        const config = this._config;
        if (!config) return;
        const stateObj = config.entity ? this._hass?.states?.[config.entity] : void 0;
        const color = itemColorCss(stateObj, config.color);
        if (color) {
            this.style.setProperty("--psc-label-color", color);
            this.style.setProperty("--psc-item-color", color);
        } else {
            this.style.removeProperty("--psc-label-color");
            this.style.removeProperty("--psc-item-color");
        }
        const brightness = stateObj && "state" === config.color ? stateColorBrightness(stateObj) : "";
        if (brightness) this.style.setProperty("--psc-label-brightness", brightness);
        else this.style.removeProperty("--psc-label-brightness");
        if (!changed.has("_config")) return;
        this.style.setProperty("--psc-label-size", elementSizeCss(config.size, DEFAULT_LABEL_SIZE));
        const chrome = config.chrome;
        const on = !!chrome && "none" !== chrome.theme;
        this.toggleAttribute("chrome", on);
        if (on && chrome) {
            this.style.setProperty("--psc-chrome-fill", chromeFill(chrome.theme));
            this.style.setProperty("--psc-chrome-radius", chrome.pill ? "999px" : `${chrome.radius}px`);
            this.style.setProperty("--psc-chrome-opacity", `${chrome.opacity}`);
            this.style.setProperty("--psc-chrome-padding", `${chrome.padding}px`);
        } else for (const name of [
            "--psc-chrome-fill",
            "--psc-chrome-radius",
            "--psc-chrome-opacity",
            "--psc-chrome-padding"
        ])this.style.removeProperty(name);
        this.toggleAttribute("halo", true === config.halo);
        this.toggleAttribute("clickable", isClickable(config));
        bindActions(this, config);
    }
    static styles = [
        chromeFillStyles,
        haloStyles("--psc-label-size"),
        interactionStyles,
        css_tag_i`
      :host {
        display: block;
        /* Captured from the page, where the theme defines it, so the hover veil
           has a colour to fall back on when the item names none. */
        --psc-inactive-color: var(--state-inactive-color);
      }
      /* The chrome. Always present, styled only when the config asks for it, so
         the DOM shape never depends on the config. Unlike the icon's, this box is
         not a square we chose: its width belongs to the text, so a chrome widens
         the item. Positioning and drag bounds read the rendered box, so they
         follow. */
      .chrome {
        position: relative;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      /* The shape, the clipping and the gutter belong to the chrome: an unshaped,
         unpadded wrapper is exactly what "no chrome" means. Keeping the halo out
         of this rule is deliberate — conflating the two is what once clipped every
         chromeless icon into a circle. */
      :host([chrome]) .chrome {
        border-radius: var(--psc-chrome-radius, 0);
        padding: var(--psc-chrome-padding, 0) calc(var(--psc-chrome-padding, 0) * 1.6);
        overflow: hidden;
      }
      .content {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        /* The size value is a body, not a box: everything below is a share of it,
           so one number moves the whole label. */
        font-size: var(--psc-label-size);
        line-height: 1.2;
        /* Decided in the design: a label never wraps, whatever it holds. */
        white-space: nowrap;
        color: var(--psc-label-color, var(--primary-text-color));
      }
      /* The hierarchy the eye expects from a name/value pair, and the same one
         Home Assistant gives its badges and tiles. Derived, never a setting. */
      .name {
        font-size: 0.75em;
        color: var(--secondary-text-color);
      }
      /* The weight Home Assistant gives a badge's own state — 500, not bold. Our
         text stands beside badges on the same picture, and at the default 400 it
         read lighter than them. The token rather than the number, so a theme that
         redefines its scale carries the label with it. */
      .state {
        font-weight: var(--ha-font-weight-medium, 500);
        /* The dimming a lit bulb applies to its own colour. On .state alone: it
           is the line that carries the state colour, so it is the exact
           counterpart of the glyph state-badge dims. A name is not a state and
           keeps its own. */
        filter: var(--psc-label-brightness, none);
      }
      /* One colour at three strengths, so it reads on any photograph: a
         saturated dashed border and text, over a fill that lets the picture
         through. color-mix rather than a frozen rgba, so a theme that redefines
         --warning-color carries the fill with it. */
      .placeholder {
        display: inline-block;
        box-sizing: border-box;
        font-size: var(--psc-label-size);
        line-height: 1.2;
        white-space: nowrap;
        font-weight: var(--ha-font-weight-bold, 700);
        /* Lower-cased in CSS, not in the catalogue: "Empty" and "Vide" stay
           ordinary words a translator can read, and every language gets the
           same treatment without a second string. */
        text-transform: lowercase;
        color: var(--warning-color);
        /* One colour at three strengths, so it reads on any photograph: a
           saturated dashed border and text over a fill that lets the picture
           through. Settled by eye against an opaque fill, which detached the
           word too hard from the image it sits on. color-mix rather than a
           frozen rgba, so a theme redefining --warning-color carries the fill
           with it. */
        background: color-mix(in srgb, var(--warning-color) 15%, transparent);
        border: 1px dashed var(--warning-color);
        border-radius: 5px;
        padding: 2px 4px;
      }
    `
    ];
}
class PictureStudioVisibilityProbe extends HTMLElement {
    setConfig(_config) {}
    getCardSize() {
        return 0;
    }
}
const CELLS = Object.keys(ANCHOR_OFFSETS);
class PictureStudioAnchorPicker extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        anchor: {
            attribute: false
        }
    };
    _emit(anchor) {
        this.dispatchEvent(new CustomEvent("anchor-changed", {
            detail: {
                anchor
            },
            bubbles: true,
            composed: true
        }));
    }
    render() {
        const anchor = this.anchor ?? "auto";
        const isAuto = "auto" === anchor;
        return lit_html_b`
      <div class="row">
        <div class="half">
          <ha-formfield .label=${this.hass?.localize("ui.common.auto") || "Automatic"}>
            <ha-switch
              .checked=${isAuto}
              @change=${(ev)=>this._emit(ev.target.checked ? "auto" : "center")}
            ></ha-switch>
          </ha-formfield>
        </div>
        <hr class="sep" />
        <div class="half">
          <!-- The grid goes inside an ha-formfield for the same reason the
               switch does: it is the only way its label is styled identically,
               by construction rather than by copying values out of HA's CSS. -->
          <ha-formfield .label=${localizeOwn(this.hass, "anchor_anchored")}>
            <!-- The grid is always clickable — clicking a cell is how the user
                 leaves the automatic mode. The .fixed class is a visual state,
                 not a disabled one; do not add a disabled attribute to match. -->
            <div class=${isAuto ? "grid" : "grid fixed"}>
              ${CELLS.map((cell)=>lit_html_b`
                  <button
                    type="button"
                    class=${cell === anchor ? "cell selected" : "cell"}
                    aria-label=${cell}
                    aria-pressed=${cell === anchor}
                    @click=${()=>this._emit(cell)}
                  ></button>
                `)}
            </div>
          </ha-formfield>
        </div>
      </div>
    `;
    }
    static styles = css_tag_i`
    :host {
      display: block;
    }
    .row {
      display: flex;
      align-items: center;
      gap: var(--ha-space-4, 16px);
    }
    .half {
      flex: 1;
      display: flex;
      align-items: center;
    }
    /* align-self overrides the row's center alignment, so the rule spans the
       taller of the two halves rather than being sized to its own content. */
    .sep {
      flex: 0 0 auto;
      align-self: stretch;
      width: 0;
      margin: 0;
      border: none;
      border-left: 1px solid var(--divider-color);
    }
    .grid {
      --cell-radius: 2px;
      /* Not an --ha-space-* token: HA's scale starts at 4px, and at this size
         the frame reads as a border rather than as spacing. */
      --grid-padding: 2px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      /* Same value as the padding, so the gutter between cells matches the one
         between a cell and the frame. */
      gap: var(--grid-padding);
      width: max-content;
      padding: var(--grid-padding);
      /* ha-formfield only spaces the controls it knows about — its rule is
         ::slotted(ha-switch) { margin-inline-end: 10px }. Ours is a plain div in
         that slot, so it has to claim the same gap itself, or the two halves
         sit unevenly against their labels. */
      margin-inline-end: 10px;
      /* The switch beside it draws its unchecked track with
         var(--ha-switch-border-color, var(--ha-color-border-neutral-normal)), so
         the frame borrows the same chain: a theme that restyles switch borders
         moves this one with it. --divider-color closes the chain because the
         neutral token is absent from the theme at our minimum Home Assistant
         version, where this then keeps exactly its previous appearance. */
      border: 1px solid
        var(--ha-switch-border-color, var(--ha-color-border-neutral-normal, var(--divider-color)));
      /* Concentric with the cells it frames: a corner offset by the padding
         keeps the same gap all the way round only if the outer radius grows
         by that padding too. */
      border-radius: calc(var(--cell-radius) + var(--grid-padding));
    }
    /* When a fixed anchor is chosen the frame mirrors the switch's checked
       state — the same token chain the switch uses for its checked track, so a
       theme that restyles the switch moves this one with it. --primary-color
       closes both chains because the --ha-color-* tokens are absent from the
       theme at our minimum Home Assistant version, where this then keeps exactly
       its previous appearance. */
    .grid.fixed {
      background-color: var(
        --ha-switch-checked-background-color,
        var(--ha-color-fill-primary-normal-resting, var(--primary-color))
      );
      border-color: var(
        --ha-switch-checked-border-color,
        var(--ha-color-border-primary-loud, var(--primary-color))
      );
    }
    .cell {
      width: 10px;
      height: 10px;
      padding: 0;
      border: none;
      border-radius: var(--cell-radius);
      background: var(--secondary-background-color);
      cursor: pointer;
    }
    .cell.selected {
      background: var(--primary-color);
    }
    /* On the checked frame the default cell grey muddies into the fill, so the
       unpicked cells take what the switch fills its thumb with when it is off —
       the same control's own light grey, and it moves with any theme that
       restyles switches. --secondary-background-color closes the chain: it is
       what these cells used before the --ha-color-* tokens existed, so below our
       minimum Home Assistant version nothing changes.
       :not(.selected) rather than a second rule for the selected cell: the picked
       one keeps --primary-color in both states, and scoping the change to its
       siblings is what says so. */
    .grid.fixed .cell:not(.selected) {
      background: var(
        --ha-switch-thumb-background-color,
        var(--ha-color-on-neutral-normal, var(--secondary-background-color))
      );
      /* At full strength the grey and the primary of the picked cell read as two
         shades of the same thing. Letting the fill show through pushes the eight
         unpicked cells back a plane, so the picked one is the only solid mark —
         and it stays a translucency of the switch's own grey rather than a
         hand-mixed colour that would drift from it. */
      opacity: 0.35;
    }
  `;
}
const CORE_BADGES = CORE_BADGE_TYPES.map((type)=>({
        type,
        isCustom: false
    }));
const badgeCatalog = (custom)=>[
        ...CORE_BADGES,
        ...(custom ?? []).map((entry)=>({
                type: entry.type.startsWith(CUSTOM_PREFIX) ? entry.type : `${CUSTOM_PREFIX}${entry.type}`,
                name: entry.name,
                description: entry.description,
                isCustom: true
            }))
    ];
const choiceLabel = (localize, choice)=>{
    if (choice.name) return choice.name;
    if (choice.isCustom) return choice.type;
    return localize(`ui.panel.lovelace.editor.badge.${choice.type}.name`) || choice.type;
};
const resolveBadgeClass = async (type)=>{
    if (type.startsWith(CUSTOM_PREFIX)) return customElements.get(type.slice(CUSTOM_PREFIX.length));
    const helpers = await window.loadCardHelpers();
    const probe = helpers.createBadgeElement({
        type
    });
    if ("hui-error-badge" === probe.tagName.toLowerCase()) return;
    const tag = `hui-${type}-badge`;
    await customElements.whenDefined(tag);
    return customElements.get(tag);
};
const stubBadgeConfig = async (type, hass)=>{
    const cls = await resolveBadgeClass(type);
    if (!cls?.getStubConfig) return {
        type
    };
    const entities = Object.keys(hass.states);
    return {
        ...await cls.getStubConfig(hass, entities, entities),
        type
    };
};
const VERDICTS = new Map();
const TIMERS = new Map();
const WAITERS = new Map();
const GRACE_MS = 2000;
const badgeVerdict = (type)=>VERDICTS.get(type) ?? "unknown";
const settle = (type, verdict)=>{
    VERDICTS.set(type, verdict);
    const waiters = WAITERS.get(type);
    WAITERS.delete(type);
    if (waiters) for (const w of waiters)w();
};
const probeBadgeType = (type, onSettled)=>{
    if (VERDICTS.has(type)) return;
    WAITERS.set(type, [
        ...WAITERS.get(type) ?? [],
        onSettled
    ]);
    if (TIMERS.has(type)) return;
    if (type.startsWith(CUSTOM_PREFIX)) {
        const tag = type.slice(CUSTOM_PREFIX.length);
        if (customElements.get(tag)) return void settle(type, "ok");
        if (!tag.includes("-")) return void settle(type, "missing");
        TIMERS.set(type, setTimeout(()=>{
            TIMERS.delete(type);
            settle(type, "missing");
        }, GRACE_MS));
        customElements.whenDefined(tag).then(()=>{
            const timer = TIMERS.get(type);
            if (void 0 !== timer) {
                clearTimeout(timer);
                TIMERS.delete(type);
            }
            settle(type, "ok");
        });
        return;
    }
    if ("function" != typeof window.loadCardHelpers) return;
    TIMERS.set(type, setTimeout(()=>void 0, 0));
    window.loadCardHelpers().then((helpers)=>{
        TIMERS.delete(type);
        const el = helpers.createBadgeElement({
            type
        });
        settle(type, "hui-error-badge" === el.tagName.toLowerCase() ? "missing" : "ok");
    });
};
const badgeIsBroken = (type)=>!isSupportedBadgeType(type) || "missing" === badgeVerdict(type);
const badgeTypeProblem = (type)=>{
    if (isSupportedBadgeType(type)) {
        if (type.startsWith(CUSTOM_PREFIX)) return "missing" === badgeVerdict(type) ? "unknown" : void 0;
        return;
    }
    const verdict = badgeVerdict(type);
    if ("ok" === verdict) return "unsupported";
    if ("missing" === verdict) return "unknown";
};
const PLACEMENT_ICON = "mdi:crop-free";
const BADGE_ICON = "mdi:label";
const CUSTOM_BADGE_ICON = "mdi:label-outline";
const BADGE_ICONS = {
    shortcut: "mdi:label-variant"
};
const ELEMENT_ICON = "mdi:shape-outline";
const ELEMENT_ICONS = {
    "state-icon": "mdi:brightness-7",
    "state-label": "mdi:card-text-outline"
};
const itemIcon = (family, type)=>"badge" === family ? BADGE_ICONS[type] ?? (type.startsWith(CUSTOM_PREFIX) ? CUSTOM_BADGE_ICON : BADGE_ICON) : ELEMENT_ICONS[type] ?? ELEMENT_ICON;
const headerAdornments = css_tag_i`
  .count {
    font-size: var(--ha-font-size-xs);
    font-weight: var(--ha-font-weight-bold);
    color: var(--primary-text-color);
    /* Fallback for browsers without color-mix support; the mix overrides it everywhere it
       is understood. 12% is an eye value — turn it first if the pill reads too faint or strong. */
    background: var(--ha-color-fill-neutral-normal-resting);
    background: color-mix(in srgb, var(--input-fill-color) 88%, var(--primary-text-color) 12%);
    border-radius: var(--ha-border-radius-pill, 9999px);
    padding: 0 var(--ha-space-2);
    line-height: var(--ha-space-5);
    margin-inline-start: var(--ha-space-3, 12px);
  }
`;
const HA_EDITOR = "hui-card-visibility-editor";
const HA_STATUS = "ha-visibility-status";
const VISIBILITY_ICON = "mdi:eye";
const VERDICT_ICONS = {
    visible: "mdi:eye",
    hidden: "mdi:eye-off",
    invalid: "mdi:alert-circle"
};
const VERDICT_COLORS = {
    visible: "var(--success-color)",
    hidden: "var(--warning-color)",
    invalid: "var(--error-color)"
};
const VERDICT_KEYS = {
    visible: "visibility_visible",
    hidden: "visibility_hidden",
    invalid: "visibility_invalid"
};
const conditionsOf = (value)=>Array.isArray(value) ? value : void 0;
class PictureStudioVisibilitySection extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        visibility: {
            attribute: false
        },
        _available: {
            state: true
        },
        _oracleState: {
            state: true
        }
    };
    _configCache;
    _oracle;
    constructor(){
        super();
        this._available = false;
        this._oracleState = void 0;
    }
    connectedCallback() {
        super.connectedCallback();
        this._available = !!customElements.get(HA_EDITOR);
        if (!this._available) customElements.whenDefined(HA_EDITOR).then(()=>{
            this._available = true;
        });
    }
    editorConfig() {
        if (!this._configCache || this._configCache.visibility !== this.visibility) this._configCache = {
            visibility: this.visibility,
            config: {
                visibility: conditionsOf(this.visibility) ?? []
            }
        };
        return this._configCache.config;
    }
    handleValueChanged = (ev)=>{
        ev.stopPropagation();
        const value = ev.detail?.value;
        const visibility = value?.visibility;
        this.dispatchEvent(new CustomEvent("visibility-changed", {
            detail: {
                visibility: visibility?.length ? visibility : void 0
            },
            bubbles: true,
            composed: true
        }));
    };
    updated() {
        if (!customElements.get(HA_STATUS)) return;
        const conditions = conditionsOf(this.visibility);
        const count = conditions?.length ?? 0;
        if (0 === count) {
            if (this._oracle) {
                this._oracle.conditions = [];
                if (void 0 !== this._oracleState) this._oracleState = void 0;
            }
            return;
        }
        if (!this.hass) return;
        if (!this._oracle) {
            const el = document.createElement(HA_STATUS);
            el.style.display = "none";
            this.renderRoot.append(el);
            this._oracle = el;
        }
        const oracle = this._oracle;
        oracle.hass = this.hass;
        oracle.conditions = conditions ?? [];
        oracle.updateComplete.then(()=>{
            const s = oracle.state;
            if (s !== this._oracleState) this._oracleState = s;
        });
    }
    render() {
        const hass = this.hass;
        if (!hass) return A;
        const conditions = conditionsOf(this.visibility);
        const malformed = void 0 !== this.visibility && void 0 === conditions;
        const count = conditions?.length ?? 0;
        const title = hass.localize("ui.panel.lovelace.editor.edit_card.tab_visibility") || localizeOwn(hass, "visibility");
        const statusAvailable = !!customElements.get(HA_STATUS);
        return lit_html_b`
      <ha-expansion-panel outlined>
        <ha-icon slot="leading-icon" .icon=${VISIBILITY_ICON}></ha-icon>
        <div slot="header" role="heading" aria-level="3">${title}</div>
        ${malformed ? lit_html_b`
                <ha-icon
                  slot="event"
                  class="warning-icon"
                  icon="mdi:alert-outline"
                  title=${localizeOwn(hass, "visibility_unreadable")}
                ></ha-icon>
                <!-- Rendered, not measured: no condition applies, so the item is
                     visible. The oracle would be the wrong instrument — updated()
                     treats an empty list as its release path, and setup() returns
                     early on one. This also renders where ha-visibility-status is
                     absent, which the oracle route cannot. -->
                <ha-icon
                  slot="event"
                  class="status-icon"
                  icon=${VERDICT_ICONS.visible}
                  style="color: ${VERDICT_COLORS.visible}"
                  title=${localizeOwn(hass, VERDICT_KEYS.visible)}
                ></ha-icon>
              ` : count > 0 ? lit_html_b`
                  ${statusAvailable && this._oracleState ? lit_html_b`<ha-icon
                          slot="event"
                          class="status-icon"
                          .icon=${VERDICT_ICONS[this._oracleState]}
                          style="color: ${VERDICT_COLORS[this._oracleState]}"
                          title=${localizeOwn(hass, VERDICT_KEYS[this._oracleState])}
                        ></ha-icon>` : A}
                  <span class="count" slot="event">${count}</span>
                ` : A}
        <div class="content">
          ${malformed ? this._renderMalformed(hass) : this._available ? lit_html_b`<hui-card-visibility-editor
                    .hass=${hass}
                    .config=${this.editorConfig()}
                    @value-changed=${this.handleValueChanged}
                  ></hui-card-visibility-editor>` : lit_html_b`<p class="fallback">
                    This Home Assistant version does not expose the visibility editor here.
                    Edit the item's conditions in the YAML tab.
                  </p>`}
        </div>
      </ha-expansion-panel>
    `;
    }
    _renderMalformed(hass) {
        const body = localizeOwn(hass, "visibility_unreadable_body");
        const reset = localizeOwn(hass, "visibility_reset");
        const onReset = ()=>{
            this.dispatchEvent(new CustomEvent("visibility-changed", {
                detail: {
                    visibility: void 0
                },
                bubbles: true,
                composed: true
            }));
        };
        if (!customElements.get("ha-alert")) return lit_html_b`<p class="warning">
        ${body}
        <button type="button" @click=${onReset}>${reset}</button>
      </p>`;
        return lit_html_b`<ha-alert alert-type="warning">
      ${body}
      <ha-button size="s" slot="action" variant="warning" appearance="filled" @click=${onReset}
        >${reset}</ha-button
      >
    </ha-alert>`;
    }
    static styles = [
        headerAdornments,
        css_tag_i`
      /* Mirrors the placement sections of both forms: the panel's own content
         padding is zeroed and the section supplies its own, so every section of
         an item form sits exactly like Home Assistant's own expandable ones. */
      ha-expansion-panel {
        display: block;
        --expansion-panel-content-padding: 0;
        border-radius: var(--ha-border-radius-md);
        --ha-card-border-radius: var(--ha-border-radius-md);
      }
      .content {
        padding: 12px;
      }
      ha-icon[slot="leading-icon"] {
        color: var(--secondary-text-color);
      }
      .fallback {
        color: var(--secondary-text-color);
        margin: 0;
      }
      /* Bare icon — no background, no border-radius, no padding — matching the
         .empty marker in the item list. 16px rather than the list's 14px: the
         pill gives the eye its body; a bare glyph has only its stroke. Color is
         set inline per verdict so the theme's own tokens carry through. The glyph
         leads the count pill in the event slot, sitting nearest the title. */
      .status-icon {
        display: flex;
        flex: none;
        --mdc-icon-size: 16px;
        margin-inline-start: var(--ha-space-2, 8px);
      }
      .warning-icon {
        color: var(--warning-color);
        --mdc-icon-size: 16px;
        margin-inline-start: var(--ha-space-2, 8px);
      }
      /* The ha-alert fallback, never seen on a frontend that has ha-alert. */
      p.warning {
        color: var(--warning-color);
        margin: 0;
      }
    `
    ];
}
class PictureStudioBadgeForm extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        badge: {
            attribute: false
        },
        anchor: {
            attribute: false
        },
        visibility: {
            attribute: false
        }
    };
    _editor;
    _editorType;
    _editorGen = 0;
    updated(changed) {
        this._syncEditor(changed.has("badge"));
    }
    async _syncEditor(badgeChanged) {
        const badge = this.badge;
        const host = this.renderRoot.querySelector(".form");
        if (!badge?.type || !host) return;
        let built = false;
        if (this._editorType !== badge.type) {
            host.replaceChildren();
            this._editor = void 0;
            this._editorType = badge.type;
            const gen = ++this._editorGen;
            const cls = await resolveBadgeClass(badge.type);
            if (this._editorGen !== gen) return;
            if (!cls?.getConfigElement) return void this.requestUpdate();
            const editor = await cls.getConfigElement();
            if (this._editorGen !== gen) return;
            editor.addEventListener("config-changed", this._onChange);
            this._editor = editor;
            host.append(editor);
            built = true;
        }
        if (!this._editor) return;
        if (this.hass) this._editor.hass = this.hass;
        if (built || badgeChanged) this._editor.setConfig(badge);
    }
    _onChange = (ev)=>{
        ev.stopPropagation();
        const config = ev.detail?.config;
        if (!config) return;
        this.dispatchEvent(new CustomEvent("badge-changed", {
            detail: {
                badge: config
            },
            bubbles: true,
            composed: true
        }));
    };
    render() {
        if (!this.badge || !this.hass) return A;
        const _type = this.badge.type ?? "";
        const _found = badgeCatalog(window.customBadges).find((c)=>c.type === _type);
        const _title = choiceLabel(this.hass.localize, _found ?? {
            type: _type,
            isCustom: _type.startsWith(CUSTOM_PREFIX)
        }) || "badge";
        return lit_html_b`
      <div class="header">
        <ha-icon-button
          .label=${"Back"}
          @click=${()=>this.dispatchEvent(new CustomEvent("go-back", {
                bubbles: true,
                composed: true
            }))}
          ><ha-icon icon="mdi:arrow-left"></ha-icon></ha-icon-button>
        <span class="title">${_title}</span>
      </div>
      <div class="form"></div>
      ${this._editorType && !this._editor ? "missing" === badgeVerdict(_type) ? lit_html_b`<p class="fallback">${localizeOwn(this.hass, "badge_type_unavailable")}</p>` : lit_html_b`<p class="fallback">
                This badge does not provide a visual editor. Edit it in the YAML tab.
              </p>` : A}
      <ha-expansion-panel outlined>
        <ha-icon slot="leading-icon" .icon=${PLACEMENT_ICON}></ha-icon>
        <div slot="header" role="heading" aria-level="3">
          ${localizeOwn(this.hass, "anchor")}
        </div>
        <div class="content">
          <picture-studio-anchor-picker
            .hass=${this.hass}
            .anchor=${this.anchor}
          ></picture-studio-anchor-picker>
        </div>
      </ha-expansion-panel>
      <picture-studio-visibility-section
        .hass=${this.hass}
        .visibility=${this.visibility}
      ></picture-studio-visibility-section>
    `;
    }
    static styles = css_tag_i`
    .header {
      display: flex;
      align-items: center;
      /* var(--ha-space-2), not -1: the scale's step 2 is the 8px this rule was
         written with, and the file's neighbours already say so with the same
         fallback. Same pixels as before, themeable now. */
      gap: var(--ha-space-2, 8px);
    }
    .title {
      font-weight: var(--ha-font-weight-medium, 500);
    }
    .fallback {
      color: var(--secondary-text-color);
    }
    /* Mirrors ha-form-expandable: the panel's own content padding is zeroed and
       the section supplies its own, so our sections sit exactly like Home
       Assistant's own expandable sections. */
    ha-expansion-panel {
      display: block;
      /* 24px, the spacing ha-form puts between its own root children. Every
         section of an item form — the badge's own fields, Position, Visibility —
         is separated by the same gap, so the column reads as one rhythm rather
         than as our sections tacked onto Home Assistant's. */
      margin-top: var(--ha-space-6, 24px);
      --expansion-panel-content-padding: 0;
      border-radius: var(--ha-border-radius-md);
      --ha-card-border-radius: var(--ha-border-radius-md);
    }
    .content {
      padding: 12px;
    }
    ha-icon[slot="leading-icon"] {
      color: var(--secondary-text-color);
    }
    picture-studio-visibility-section {
      display: block;
      margin-top: var(--ha-space-6, 24px);
    }
  `;
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const directive_t = {
    ATTRIBUTE: 1,
    CHILD: 2,
    PROPERTY: 3,
    BOOLEAN_ATTRIBUTE: 4,
    EVENT: 5,
    ELEMENT: 6
}, directive_e = (t)=>(...e)=>({
            _$litDirective$: t,
            values: e
        });
class directive_i {
    constructor(t){}
    get _$AU() {
        return this._$AM._$AU;
    }
    _$AT(t, e, i) {
        this._$Ct = t, this._$AM = e, this._$Ci = i;
    }
    _$AS(t, e) {
        return this.update(t, e);
    }
    update(t, e) {
        return this.render(...e);
    }
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const { I: directive_helpers_t } = lit_html_j, directive_helpers_i = (o)=>o, directive_helpers_l = (o, t)=>void 0 === t ? void 0 !== o?._$litType$ : o?._$litType$ === t, directive_helpers_d = (o)=>null != o?._$litType$?.h, directive_helpers_s = ()=>document.createComment(""), directive_helpers_v = (o, n, e)=>{
    const l = o._$AA.parentNode, d = void 0 === n ? o._$AB : n._$AA;
    if (void 0 === e) {
        const i = l.insertBefore(directive_helpers_s(), d), n = l.insertBefore(directive_helpers_s(), d);
        e = new directive_helpers_t(i, n, o, o.options);
    } else {
        const t = e._$AB.nextSibling, n = e._$AM, c = n !== o;
        if (c) {
            let t;
            e._$AQ?.(o), e._$AM = o, void 0 !== e._$AP && (t = o._$AU) !== n._$AU && e._$AP(t);
        }
        if (t !== d || c) {
            let o = e._$AA;
            for(; o !== t;){
                const t = directive_helpers_i(o).nextSibling;
                directive_helpers_i(l).insertBefore(o, d), o = t;
            }
        }
    }
    return e;
}, directive_helpers_u = (o, t, i = o)=>(o._$AI(t, i), o), directive_helpers_m = {}, directive_helpers_p = (o, t = directive_helpers_m)=>o._$AH = t, directive_helpers_M = (o)=>o._$AH, directive_helpers_h = (o)=>{
    o._$AR(), o._$AA.remove();
}, directive_helpers_j = (o)=>{
    o._$AR();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const repeat_u = (e, s, t)=>{
    const r = new Map;
    for(let l = s; l <= t; l++)r.set(e[l], l);
    return r;
}, repeat_c = directive_e(class extends directive_i {
    constructor(e){
        if (super(e), e.type !== directive_t.CHILD) throw Error("repeat() can only be used in text expressions");
    }
    dt(e, s, t) {
        let r;
        void 0 === t ? t = s : void 0 !== s && (r = s);
        const l = [], o = [];
        let i = 0;
        for (const s of e)l[i] = r ? r(s, i) : i, o[i] = t(s, i), i++;
        return {
            values: o,
            keys: l
        };
    }
    render(e, s, t) {
        return this.dt(e, s, t).values;
    }
    update(s, [t, r, c]) {
        const d = directive_helpers_M(s), { values: p, keys: a } = this.dt(t, r, c);
        if (!Array.isArray(d)) return this.ut = a, p;
        const h = this.ut ??= [], v = [];
        let m, y, x = 0, j = d.length - 1, k = 0, w = p.length - 1;
        for(; x <= j && k <= w;)if (null === d[x]) x++;
        else if (null === d[j]) j--;
        else if (h[x] === a[k]) v[k] = directive_helpers_u(d[x], p[k]), x++, k++;
        else if (h[j] === a[w]) v[w] = directive_helpers_u(d[j], p[w]), j--, w--;
        else if (h[x] === a[w]) v[w] = directive_helpers_u(d[x], p[w]), directive_helpers_v(s, v[w + 1], d[x]), x++, w--;
        else if (h[j] === a[k]) v[k] = directive_helpers_u(d[j], p[k]), directive_helpers_v(s, d[x], d[j]), j--, k++;
        else if (void 0 === m && (m = repeat_u(a, k, w), y = repeat_u(h, x, j)), m.has(h[x])) if (m.has(h[j])) {
            const e = y.get(a[k]), t = void 0 !== e ? d[e] : null;
            if (null === t) {
                const e = directive_helpers_v(s, d[x]);
                directive_helpers_u(e, p[k]), v[k] = e;
            } else v[k] = directive_helpers_u(t, p[k]), directive_helpers_v(s, d[x], t), d[e] = null;
            k++;
        } else directive_helpers_h(d[j]), j--;
        else directive_helpers_h(d[x]), x++;
        for(; k <= w;){
            const e = directive_helpers_v(s, v[w + 1]);
            directive_helpers_u(e, p[k]), v[k++] = e;
        }
        for(; x <= j;){
            const e = d[x++];
            null !== e && directive_helpers_h(e);
        }
        return this.ut = a, directive_helpers_p(s, v), E;
    }
});
const ELEMENT_KINDS = [
    "state-icon",
    "state-label"
];
const elementCatalog = ()=>ELEMENT_KINDS.map((type)=>({
            type
        }));
const elementLabel = (localize, type)=>localize(`ui.panel.lovelace.editor.card.picture-elements.element_types.${type}`) || type;
const stubElementConfig = (type)=>{
    if ("state-icon" === type) return {
        type: "state-icon",
        size: {
            ...DEFAULT_ICON_SIZE
        }
    };
    if ("state-label" === type) return {
        type: "state-label",
        show: [
            "state"
        ],
        size: {
            ...DEFAULT_LABEL_SIZE
        }
    };
    throw new Error(`picture-studio: unknown element type "${type}"`);
};
const addItem = (items, item)=>[
        ...items,
        {
            ...item,
            position: {
                ...DEFAULT_POSITION
            },
            anchor: "auto"
        }
    ];
const replaceConfig = (items, index, config)=>index < 0 || index >= items.length ? items : items.map((item, i)=>{
        if (i !== index) return item;
        if ("unknown" === item.type) return item;
        return {
            ...item,
            config
        };
    });
const setAnchor = (items, index, anchor, position)=>index < 0 || index >= items.length ? items : items.map((item, i)=>{
        if (i !== index) return item;
        if ("unknown" === item.type) return item;
        return {
            ...item,
            anchor,
            position: position ?? item.position
        };
    });
const setVisibility = (items, index, visibility)=>{
    if (index < 0 || index >= items.length) return items;
    return items.map((item, i)=>{
        if (i !== index) return item;
        if ("unknown" === item.type) return item;
        const { visibility: _dropped, ...rest } = item;
        return visibility?.length ? {
            ...rest,
            visibility
        } : rest;
    });
};
const moveItem = (items, from, to)=>{
    if (from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
    const out = [
        ...items
    ];
    const [moved] = out.splice(from, 1);
    if (moved) out.splice(to, 0, moved);
    return out;
};
const removeItem = (items, index)=>items.filter((_, i)=>i !== index);
const UNKNOWN_REASON_KEYS = {
    "item-type": "unknown_item_type",
    "config-missing": "unknown_config_missing",
    "element-type": "unknown_element_type"
};
const rowLabel = (item, hass, badgeName)=>{
    if ("unknown" === item.type) return {
        primary: item.token ?? localizeOwn(hass, "unknown_item"),
        secondary: localizeOwn(hass, UNKNOWN_REASON_KEYS[item.reason])
    };
    const entityId = "string" == typeof item.config.entity ? item.config.entity : void 0;
    const stateObj = entityId ? hass?.states?.[entityId] : void 0;
    const named = "badge" === item.type ? item.config.name ?? ("shortcut" === item.config.type ? item.config.text || void 0 : void 0) : void 0;
    if (entityId && stateObj && hass?.formatEntityName) {
        const format = hass.formatEntityName;
        const primary = named || format(stateObj, {
            type: "entity"
        }) || entityId;
        const secondary = [
            format(stateObj, {
                type: "area"
            }),
            format(stateObj, {
                type: "device"
            })
        ].filter((part)=>part && part !== primary).filter((part, i, parts)=>parts.indexOf(part) === i).join(" ▸ ");
        return secondary ? {
            primary,
            secondary
        } : {
            primary
        };
    }
    if ("element" === item.type) return {
        primary: entityId ?? item.config.type
    };
    const config = item.config;
    const primary = named ?? entityId ?? badgeName ?? config.type ?? "badge";
    if (config.type && config.type !== primary) return {
        primary,
        secondary: config.type
    };
    return {
        primary
    };
};
const elementShowsNothing = (config)=>"state-label" === config.type && Array.isArray(config.show) && 0 === config.show.length;
const showsNothing = (item)=>"element" === item.type && elementShowsNothing(item.config);
const hasUnreadableVisibility = (item)=>"unknown" !== item.type && void 0 !== item.visibility && !Array.isArray(item.visibility);
const itemsSeverity = (items)=>{
    let warning = false;
    for (const item of items){
        if ("unknown" === item.type) return "error";
        if ("badge" === item.type) {
            const type = String(item.config.type ?? "");
            if (type && badgeIsBroken(type)) return "error";
        }
        if (hasUnreadableVisibility(item) || showsNothing(item)) warning = true;
    }
    return warning ? "warning" : void 0;
};
const kindLabel = (item, localize, catalog)=>{
    if ("unknown" === item.type) return item.token ?? "";
    const type = String(item.config.type ?? "");
    if ("element" === item.type) return elementLabel(localize, type);
    const choice = catalog.find((c)=>c.type === type);
    return choice ? choiceLabel(localize, choice) : type;
};
const addChoices = (localize, custom)=>{
    const badges = localize("ui.panel.lovelace.editor.badges.name") || "Badges";
    const elements = localize("ui.panel.lovelace.editor.card.picture-elements.elements") || "Elements";
    return [
        ...elementCatalog().map((c)=>({
                value: `element:${c.type}`,
                label: `${elements}: ${elementLabel(localize, c.type)}`,
                icon: itemIcon("element", c.type)
            })),
        ...badgeCatalog(custom).map((c)=>({
                value: `badge:${c.type}`,
                label: `${badges}: ${choiceLabel(localize, c)}`,
                icon: itemIcon("badge", c.type)
            }))
    ];
};
const splitChoiceValue = (value)=>{
    const at = value.indexOf(":");
    if (at < 0) return;
    const family = value.slice(0, at);
    if ("badge" !== family && "element" !== family) return;
    return {
        family,
        type: value.slice(at + 1)
    };
};
class PictureStudioBadgeList extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        items: {
            attribute: false
        },
        selectedIndex: {
            attribute: false
        }
    };
    constructor(){
        super();
        this.items = [];
    }
    _flip(index) {
        return this.items.length - 1 - index;
    }
    _fire(type, detail) {
        this.dispatchEvent(new CustomEvent(type, {
            detail,
            bubbles: true,
            composed: true
        }));
    }
    _add(ev) {
        const value = ev.detail?.item?.value;
        const choice = value ? splitChoiceValue(value) : void 0;
        if (choice) this._fire("item-add", choice);
    }
    _addMenu(localize) {
        return lit_html_b`
      <ha-dropdown class="add" placement="bottom-end" @wa-select=${this._add}>
        <ha-button slot="trigger" appearance="filled" size="s">
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          ${localize("ui.common.add") || "Add"}
        </ha-button>
        ${addChoices(localize, window.customBadges).map((c)=>lit_html_b`<ha-dropdown-item .value=${c.value}
            ><ha-icon slot="icon" .icon=${c.icon}></ha-icon>${c.label}</ha-dropdown-item
          >`)}
      </ha-dropdown>
    `;
    }
    render() {
        const localize = this.hass?.localize ?? (()=>"");
        const catalog = badgeCatalog(window.customBadges);
        const rows = [
            ...this.items
        ].reverse();
        const labels = rows.map((item)=>{
            if ("badge" !== item.type) return rowLabel(item, this.hass);
            const type = String(item.config.type ?? "");
            const choice = catalog.find((c)=>c.type === type);
            return rowLabel(item, this.hass, choice ? choiceLabel(localize, choice) : void 0);
        });
        const kinds = rows.map((item)=>kindLabel(item, localize, catalog));
        const broken = rows.map((item)=>{
            if ("unknown" === item.type) return true;
            if ("badge" !== item.type) return false;
            const type = String(item.config.type ?? "");
            if (!type) return false;
            return badgeIsBroken(type);
        });
        const glyphs = rows.map((item, i)=>{
            if (!broken[i]) return;
            if ("unknown" !== item.type) return "mdi:alert-box";
            if ("config-missing" === item.reason && "badge" === item.token) return "mdi:alert-box";
            return "mdi:alert-circle";
        });
        const secondary = rows.map((item, i)=>{
            if ("unknown" === item.type || !broken[i]) return labels[i]?.secondary;
            const type = String(item.config.type ?? "");
            const problem = badgeTypeProblem(type);
            if (!problem) return type;
            const key = "unsupported" === problem ? "unsupported_badge_type" : "unknown_badge_type";
            return `${localizeOwn(this.hass, key)}: ${type}`;
        });
        const selectedDisplay = void 0 !== this.selectedIndex ? this._flip(this.selectedIndex) : -1;
        return lit_html_b`
      <div class="header">
        <p class="hint">${localizeOwn(this.hass, "stacking_hint")}</p>
      </div>
      <ha-sortable
          handle-selector=".handle"
          draggable-selector=".item"
          @item-moved=${(ev)=>{
            ev.stopPropagation();
            this._fire("item-moved", {
                oldIndex: this._flip(ev.detail.oldIndex),
                newIndex: this._flip(ev.detail.newIndex)
            });
        }}
        >
        <div class="rows">
          ${repeat_c(rows, (_item, index)=>this._flip(index), (item, index)=>lit_html_b`
              <div class="item ${index === selectedDisplay ? "selected" : ""}">
                <ha-icon class="handle" icon="mdi:drag-horizontal-variant"></ha-icon>
                <ha-icon
                  class="kind ${broken[index] ? "error" : ""}"
                  .icon=${broken[index] ? glyphs[index] : itemIcon(item.type, String(item.config?.type ?? ""))}
                  title=${kinds[index]}
                ></ha-icon>
                <div class="label">
                  <span class="primary">${labels[index]?.primary}</span>
                  ${secondary[index] ? lit_html_b`<span class="secondary ${broken[index] ? "error" : ""}">${secondary[index]}</span>` : A}
                </div>
                ${!broken[index] && showsNothing(item) ? lit_html_b`<ha-icon
                        class="empty"
                        icon="mdi:alert-outline"
                        title=${localizeOwn(this.hass, "label_empty_hint")}
                      ></ha-icon>` : A}
                ${!broken[index] && hasUnreadableVisibility(item) ? lit_html_b`<ha-icon
                        class="empty"
                        icon="mdi:alert-outline"
                        title=${localizeOwn(this.hass, "visibility_unreadable")}
                      ></ha-icon>` : A}
                ${!broken[index] && hasVisibility(item) ? lit_html_b`<span
                        class="conditional"
                        title=${localize("ui.panel.lovelace.editor.edit_card.tab_visibility") || localizeOwn(this.hass, "visibility")}
                      ><ha-icon icon="mdi:eye"></ha-icon></span>` : A}
                <ha-icon-button
                  .label=${localize("ui.common.edit") || "Edit"}
                  .disabled=${broken[index]}
                  @click=${()=>this._fire("item-edit", {
                    index: this._flip(index)
                })}
                  ><ha-icon icon="mdi:pencil"></ha-icon></ha-icon-button>
                <ha-icon-button
                  .label=${localize("ui.common.delete") || "Delete"}
                  @click=${()=>this._fire("item-removed", {
                    index: this._flip(index)
                })}
                  ><ha-icon icon="mdi:close"></ha-icon></ha-icon-button>
              </div>
            `)}
        </div>
      </ha-sortable>
      ${this._addMenu(localize)}
    `;
    }
    updated(_changedProperties) {
        this._probeRows();
    }
    _probeRows() {
        if (!this.isConnected) return;
        for (const item of this.items){
            if ("badge" !== item.type) continue;
            const type = String(item.config.type ?? "");
            if (type) probeBadgeType(type, ()=>this.requestUpdate());
        }
    }
    rowFor(index) {
        const itemRows = this.shadowRoot?.querySelectorAll(".item");
        return itemRows?.[this._flip(index)];
    }
    static styles = css_tag_i`
    /* The stacking hint, sitting off the first row by the same gap the rows keep
       between themselves. */
    .header {
      display: flex;
      gap: var(--ha-space-2, 8px);
      margin-bottom: var(--ha-space-2, 8px);
    }
    .hint {
      color: var(--secondary-text-color);
      font-size: var(--ha-font-size-s);
      /* No margin of its own: the header row below carries the whole gap, and a
         second one here would also push the button off the caption's baseline. */
      margin: 0;
    }
    /* The geometry of Home Assistant's own entity list — the one the Entities,
       Distribution and History Graph editors all draw through hui-entity-editor:
       bordered rows of 48px, 8px apart, 12px of leading space and 4px of
       trailing, and no gap at all between the two actions.
       Rebuilt here rather than mounted as ha-md-list / ha-md-list-item: those
       ship in chunks this dialog is not guaranteed to load, and an undefined
       custom element renders nothing at all, silently — the whole list would
       vanish rather than degrade. */
    .rows {
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-2, 8px);
    }
    .rows:has(> *) {
      margin-bottom: var(--ha-space-2, 8px);
    }
    .item {
      display: flex;
      align-items: center;
      min-height: 48px;
      box-sizing: border-box;
      border: 1px solid var(--divider-color);
      border-radius: var(--ha-border-radius-md, 8px);
      padding-inline-start: 12px;
      padding-inline-end: 4px;
    }
    .handle {
      cursor: move; /* fallback where grab is unsupported */
      cursor: grab;
      display: flex;
      flex: none;
      color: var(--secondary-text-color);
      margin-inline-end: 12px;
    }
    /* Says which family the row belongs to. Secondary colour and no target: it
       is a legend, not a control, and the tooltip carries the name. */
    .kind {
      display: flex;
      flex: none;
      color: var(--secondary-text-color);
      margin-inline-end: 12px;
    }
    /* The glyph replaces the kind rather than joining it: there is no kind to
       show. Home Assistant's own error vocabulary — the same "error" state that
       ha-alert and ha-visibility-status use — so the list and the form's
       Visibility header read as one language. No row tint: one bad item among
       twelve, and a full-width band buries the list. */
    .kind.error {
      color: var(--error-color);
    }
    .item .label .secondary.error {
      color: var(--error-color);
    }
    /* Selection ring for a broken item. --error-color, not --primary-color: this
       mark is only visible when the form was refused, so a primary ring would
       say something untrue. Drawn inside the border edge (outline-offset: -2px)
       so the left side is not clipped by the list's zero left padding.
       Twin lives in picture-studio-card.ts under .editing .item.selected
       (--primary-color, for items that can open a form). */
    .item.selected {
      outline: 2px solid var(--error-color);
      outline-offset: -2px;
    }
    .label {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .label > * {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .secondary {
      font-size: var(--ha-font-size-s);
      color: var(--secondary-text-color);
    }
    /* The same pill as the count in an item form's Visibility header:
       ha-label's dense geometry and its background formula. Drawn here rather
       than mounted, because ha-label pads its container to 12px a side — right
       beside a number, far too wide around a lone icon. */
    .conditional {
      display: inline-flex;
      align-items: center;
      flex: none;
      height: 20px;
      padding: 0 6px;
      border-radius: var(--ha-border-radius-md, 8px);
      background-color: rgba(var(--rgb-primary-text-color, 33, 33, 33), 0.15);
      color: var(--secondary-text-color);
      margin-inline-end: var(--ha-space-2, 8px);
    }
    .conditional ha-icon {
      display: flex;
      --mdc-icon-size: 14px;
    }
    /* 16px, not the eye's 14: the eye can afford 14 because its pill gives it
       body, and a bare glyph has only its stroke. mdi:alert-outline rather than
       an eye-off, because two eyes side by side — one "has conditions", one
       "shows nothing" — would contradict each other half a centimetre apart. */
    .empty {
      display: flex;
      flex: none;
      color: var(--warning-color);
      --mdc-icon-size: 16px;
      margin-inline-end: var(--ha-space-2, 8px);
    }
    /* ha-icon-button pads itself out to a 48px touch target, which leaves a
       wide band of nothing between the two actions and before them. 36px is
       still a comfortable pointer target in a dialog and gives the row back its
       horizontal space — the label is what the eye should land on. */
    /* --ha-icon-button-size is the token ha-icon-button actually reads; the
       36px is the value every Home Assistant row editor sets, which is what
       closes the empty band between the two actions. */
    ha-icon-button {
      --ha-icon-button-size: 36px;
      color: var(--secondary-text-color);
      flex: none;
    }
    /* The trigger sizes itself; only the spacing is ours. */
    .add {
      display: block;
      margin-top: var(--ha-space-2, 8px);
    }
  `;
}
const rounded = (value)=>"number" == typeof value ? Math.round(value) : value;
const element_size_form_sizeSchema = (mode, localize, hass, radioGroupAvailable = false)=>{
    const modeField = {
        name: "size_mode",
        selector: {
            select: {
                mode: "list",
                options: [
                    {
                        value: "auto",
                        label: localize("ui.common.auto") || "Automatic"
                    },
                    {
                        value: "adaptive",
                        label: localizeOwn(hass, "size_mode_adaptive")
                    },
                    {
                        value: "fixed",
                        label: localizeOwn(hass, "size_mode_fixed")
                    }
                ]
            }
        }
    };
    const preamble = radioGroupAvailable ? [] : [
        modeField
    ];
    if ("adaptive" === mode) return [
        ...preamble,
        {
            name: "size_ratio",
            selector: {
                number: {
                    min: 1,
                    max: 100,
                    step: 1,
                    unit_of_measurement: "%"
                }
            }
        },
        {
            name: "",
            type: "grid",
            schema: [
                {
                    name: "size_min",
                    selector: {
                        number: {
                            min: 8,
                            max: 400,
                            step: 1,
                            unit_of_measurement: "px",
                            mode: "box"
                        }
                    }
                },
                {
                    name: "size_max",
                    selector: {
                        number: {
                            min: 8,
                            max: 400,
                            step: 1,
                            unit_of_measurement: "px",
                            mode: "box"
                        }
                    }
                }
            ]
        }
    ];
    if ("fixed" === mode) return [
        ...preamble,
        {
            name: "size_value",
            selector: {
                number: {
                    min: 8,
                    max: 128,
                    step: 1,
                    unit_of_measurement: "px"
                }
            }
        }
    ];
    return preamble;
};
const sizeToFormFields = (size)=>({
        size_mode: size.mode,
        size_min: rounded(size.min),
        size_ratio: rounded(size.ratio),
        size_max: rounded(size.max),
        size_value: rounded(size.value)
    });
const sizeFromFormFields = (data, fallback)=>normalizeElementSize({
        mode: data.size_mode,
        min: rounded(data.size_min),
        ratio: rounded(data.size_ratio),
        max: rounded(data.size_max),
        value: rounded(data.size_value)
    }, fallback);
const THEME_KEY = "ui.panel.lovelace.editor.card.map";
const THEME_FALLBACK = {
    auto: "Auto",
    light: "Light",
    dark: "Dark"
};
const themeModeLabel = (localize, value)=>localize(`${THEME_KEY}.theme_modes.${value}`) || THEME_FALLBACK[value];
const themeModeTitle = (localize)=>localize(`${THEME_KEY}.theme_mode`) || "Theme mode";
const themeSelectRow = (localize)=>({
        name: "chrome_theme",
        selector: {
            select: {
                mode: "dropdown",
                options: [
                    "auto",
                    "light",
                    "dark"
                ].map((value)=>({
                        value,
                        label: themeModeLabel(localize, value)
                    }))
            }
        }
    });
const iconEntitySchema = ()=>[
        {
            name: "entity",
            selector: {
                entity: {}
            }
        }
    ];
const iconContentInnerSchema = ()=>[
        {
            name: "name",
            selector: {
                entity_name: {}
            },
            context: {
                entity: "entity"
            }
        },
        {
            name: "",
            type: "grid",
            schema: [
                {
                    name: "color",
                    selector: {
                        ui_color: {
                            default_color: "state",
                            include_state: true
                        }
                    }
                },
                {
                    name: "icon",
                    selector: {
                        icon: {}
                    },
                    context: {
                        icon_entity: "entity"
                    }
                },
                {
                    name: "show_entity_picture",
                    selector: {
                        boolean: {}
                    }
                }
            ]
        }
    ];
const iconInteractionsSchema = ()=>[
        {
            name: "interactions",
            type: "expandable",
            flatten: true,
            icon: "mdi:gesture-tap",
            schema: [
                {
                    name: "tap_action",
                    selector: {
                        ui_action: {
                            default_action: "more-info"
                        }
                    }
                },
                {
                    name: "",
                    type: "optional_actions",
                    flatten: true,
                    schema: [
                        "hold_action",
                        "double_tap_action"
                    ].map((name)=>({
                            name,
                            selector: {
                                ui_action: {
                                    default_action: "none"
                                }
                            }
                        }))
                }
            ]
        }
    ];
const iconSizeSchema = element_size_form_sizeSchema;
const iconChromeSchema = (_localize)=>[
        {
            name: "chrome_radius",
            selector: {
                number: {
                    min: 0,
                    max: 50,
                    step: 1,
                    unit_of_measurement: "%"
                }
            }
        },
        {
            name: "chrome_opacity",
            selector: {
                number: {
                    min: 0,
                    max: 100,
                    step: 1,
                    unit_of_measurement: "%"
                }
            }
        },
        {
            name: "chrome_content_ratio",
            selector: {
                number: {
                    min: 10,
                    max: 100,
                    step: 1,
                    unit_of_measurement: "%"
                }
            }
        }
    ];
const iconToFormData = (config)=>{
    const { size, chrome, halo, ...rest } = config;
    const c = chrome ?? DEFAULT_ICON_CHROME;
    return {
        ...rest,
        ...sizeToFormFields(size),
        halo_enabled: true === halo,
        chrome_enabled: "none" !== c.theme,
        chrome_theme: "none" === c.theme ? "auto" : c.theme,
        chrome_radius: Math.round(c.radius),
        chrome_opacity: Math.round(100 * c.opacity),
        chrome_content_ratio: Math.round(100 * c.content_ratio)
    };
};
const iconFromFormData = (config, data)=>{
    const { size_mode, size_min, size_ratio, size_max, size_value, halo_enabled, chrome_enabled, chrome_theme, chrome_radius, chrome_opacity, chrome_content_ratio, ...rest } = data;
    const chromeOut = chrome_enabled || void 0 !== config.chrome ? {
        chrome: normalizeIconChrome({
            theme: chrome_enabled ? chrome_theme ?? "auto" : "none",
            radius: "number" == typeof chrome_radius ? Math.round(chrome_radius) : chrome_radius,
            opacity: "number" == typeof chrome_opacity ? Math.round(chrome_opacity) / 100 : chrome_opacity,
            content_ratio: "number" == typeof chrome_content_ratio ? Math.round(chrome_content_ratio) / 100 : chrome_content_ratio
        })
    } : {};
    return {
        ...rest,
        type: config.type,
        halo: true === halo_enabled,
        size: sizeFromFormFields(data, DEFAULT_ICON_SIZE),
        ...chromeOut
    };
};
const labelEntitySchema = ()=>[
        {
            name: "entity",
            selector: {
                entity: {}
            }
        }
    ];
const labelContentInnerSchema = (showTimeFormat, localize)=>[
        {
            name: "name",
            selector: {
                entity_name: {}
            },
            context: {
                entity: "entity"
            }
        },
        {
            name: "color",
            selector: {
                ui_color: {
                    default_color: "none",
                    include_none: true,
                    include_state: true
                }
            }
        },
        {
            name: "displayed_elements",
            selector: {
                select: {
                    mode: "list",
                    multiple: true,
                    options: [
                        "name",
                        "state"
                    ].map((value)=>({
                            value,
                            label: localize(`ui.panel.lovelace.editor.badge.entity.displayed_elements_options.${value}`) || value
                        }))
                }
            }
        },
        {
            name: "state_content",
            selector: {
                ui_state_content: {
                    allow_name: true
                }
            },
            context: {
                filter_entity: "entity"
            }
        },
        ...showTimeFormat ? [
            {
                name: "time_format",
                selector: {
                    ui_time_format: {}
                }
            }
        ] : []
    ];
const labelInteractionsSchema = ()=>[
        {
            name: "interactions",
            type: "expandable",
            flatten: true,
            icon: "mdi:gesture-tap",
            schema: [
                {
                    name: "tap_action",
                    selector: {
                        ui_action: {
                            default_action: "more-info"
                        }
                    }
                },
                {
                    name: "",
                    type: "optional_actions",
                    flatten: true,
                    schema: [
                        "hold_action",
                        "double_tap_action"
                    ].map((name)=>({
                            name,
                            selector: {
                                ui_action: {
                                    default_action: "none"
                                }
                            }
                        }))
                }
            ]
        }
    ];
const labelSizeSchema = element_size_form_sizeSchema;
const labelPillSchema = ()=>[
        {
            name: "chrome_pill",
            selector: {
                boolean: {}
            }
        }
    ];
const labelRadiusSchema = ()=>[
        {
            name: "chrome_radius",
            selector: {
                number: {
                    min: 0,
                    max: 24,
                    step: 1,
                    unit_of_measurement: "px"
                }
            }
        }
    ];
const labelChromeSchema = (_localize)=>[
        {
            name: "chrome_opacity",
            selector: {
                number: {
                    min: 0,
                    max: 100,
                    step: 1,
                    unit_of_measurement: "%"
                }
            }
        },
        {
            name: "chrome_padding",
            selector: {
                number: {
                    min: 0,
                    max: 24,
                    step: 1,
                    unit_of_measurement: "px"
                }
            }
        }
    ];
const labelToFormData = (config)=>{
    const { size, chrome, halo, show, ...rest } = config;
    const c = chrome ?? DEFAULT_LABEL_CHROME;
    return {
        ...rest,
        displayed_elements: [
            ...show
        ],
        ...sizeToFormFields(size),
        halo_enabled: true === halo,
        chrome_enabled: "none" !== c.theme,
        chrome_theme: "none" === c.theme ? "auto" : c.theme,
        chrome_pill: c.pill,
        chrome_radius: Math.round(c.radius),
        chrome_padding: Math.round(c.padding),
        chrome_opacity: Math.round(100 * c.opacity)
    };
};
const labelFromFormData = (config, data)=>{
    const { displayed_elements, size_mode, size_min, size_ratio, size_max, size_value, halo_enabled, chrome_enabled, chrome_theme, chrome_pill, chrome_radius, chrome_opacity, chrome_padding, ...rest } = data;
    const shown = Array.isArray(displayed_elements) ? displayed_elements : [];
    const chromeOut = chrome_enabled || void 0 !== config.chrome ? {
        chrome: normalizeLabelChrome({
            theme: chrome_enabled ? chrome_theme ?? "auto" : "none",
            pill: true === chrome_pill,
            radius: "number" == typeof chrome_radius ? Math.round(chrome_radius) : chrome_radius,
            padding: "number" == typeof chrome_padding ? Math.round(chrome_padding) : chrome_padding,
            opacity: "number" == typeof chrome_opacity ? Math.round(chrome_opacity) / 100 : chrome_opacity
        })
    } : {};
    return {
        ...rest,
        type: config.type,
        show: normalizeLabelShow(shown),
        halo: true === halo_enabled,
        size: sizeFromFormFields(data, DEFAULT_LABEL_SIZE),
        ...chromeOut
    };
};
const TIME_BASED_CONTENT = [
    "last_updated",
    "last_changed",
    "last_triggered"
];
const TIME_DOMAINS = new Set([
    "ai_task",
    "button",
    "conversation",
    "datetime",
    "event",
    "image",
    "input_button",
    "notify",
    "scene",
    "stt",
    "tag",
    "tts",
    "wake_word"
]);
const TIME_DEVICE_CLASSES = [
    "timestamp",
    "uptime"
];
const DOMAIN_TIME_ATTRS = {
    calendar: [
        "start_time",
        "end_time"
    ],
    input_datetime: [
        "timestamp"
    ],
    sun: [
        "next_dawn",
        "next_dusk",
        "next_midnight",
        "next_noon",
        "next_rising",
        "next_setting"
    ]
};
const stateLabelIsTimeBased = (element, hass)=>{
    const entity = element?.entity;
    const stateContent = element?.state_content;
    const contentList = Array.isArray(stateContent) ? stateContent : stateContent ? [
        stateContent
    ] : [];
    if (stateContent && contentList.some((v)=>TIME_BASED_CONTENT.includes(v))) return true;
    if (!entity) return false;
    const domain = entity.split(".")[0] ?? "";
    if (!stateContent || contentList.includes("state")) {
        if (TIME_DOMAINS.has(domain)) return true;
        const stateObj = hass.states[entity];
        if (stateObj) {
            const dc = "sensor" === domain ? stateObj.attributes["device_class"] : void 0;
            if (dc && TIME_DEVICE_CLASSES.includes(dc)) return true;
        }
    }
    const domainAttrs = DOMAIN_TIME_ATTRS[domain];
    return !!(domainAttrs && stateContent && contentList.some((v)=>domainAttrs.includes(v)));
};
const appearanceToggleSchema = ()=>[
        {
            name: "halo_enabled",
            selector: {
                boolean: {}
            }
        },
        {
            name: "chrome_enabled",
            selector: {
                boolean: {}
            }
        }
    ];
const elementFormLabel = (localize, hass, name)=>{
    if ("size_mode" === name) return localizeOwn(hass, "size_mode");
    if ("size_min" === name) return localize("ui.panel.lovelace.editor.card.generic.minimum") || "Minimum";
    if ("size_max" === name) return localize("ui.panel.lovelace.editor.card.generic.maximum") || "Maximum";
    if ("size_ratio" === name) return localizeOwn(hass, "ratio");
    if ("size_value" === name) return localizeOwn(hass, "size_value");
    if ("color" === name || "show_entity_picture" === name) return localize(`ui.panel.lovelace.editor.badge.entity.${name}`) || name;
    if ("halo_enabled" === name) return localizeOwn(hass, "halo_enabled");
    if ("chrome_enabled" === name) return localizeOwn(hass, "chrome_enabled");
    if ("chrome_radius" === name) return localizeOwn(hass, "chrome_radius");
    if ("chrome_opacity" === name) return localizeOwn(hass, "chrome_opacity");
    if ("chrome_content_ratio" === name) return localizeOwn(hass, "chrome_content_ratio");
    if ("chrome_pill" === name) return localizeOwn(hass, "chrome_pill");
    if ("chrome_padding" === name) return localizeOwn(hass, "chrome_padding");
    if ("chrome_theme" === name) return themeModeTitle(localize);
    if ("displayed_elements" === name || "state_content" === name) return localize(`ui.panel.lovelace.editor.badge.entity.${name}`) || name;
    return localize(`ui.panel.lovelace.editor.card.generic.${name}`) || name;
};
const elementFormHelper = (localize, hass, name)=>{
    if ("color" === name) return localize("ui.panel.lovelace.editor.badge.entity.color_helper") || "Inactive state (for example, off or closed) will not be colored.";
    if ("halo_enabled" === name) return localizeOwn(hass, "halo_enabled_helper");
};
class PictureStudioElementForm extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        element: {
            attribute: false
        },
        anchor: {
            attribute: false
        },
        visibility: {
            attribute: false
        }
    };
    _valueChanged = (ev)=>{
        ev.stopPropagation();
        const element = this.element;
        if (!element) return;
        const data = {
            ...this._toData(element),
            ...ev.detail.value
        };
        this._dispatch(element, data);
    };
    _modeChanged = (ev)=>{
        const element = this.element;
        if (!element) return;
        const value = ev.currentTarget.value;
        if (!value) return;
        const data = {
            ...this._toData(element),
            size_mode: value
        };
        this._dispatch(element, data);
    };
    _chromeThemeChanged = (ev)=>{
        const element = this.element;
        if (!element) return;
        const value = ev.currentTarget.value;
        if (!value) return;
        const data = {
            ...this._toData(element),
            chrome_theme: value,
            chrome_enabled: true
        };
        this._dispatch(element, data);
    };
    _pillChanged = (ev)=>{
        const element = this.element;
        if (!element) return;
        const checked = ev.currentTarget.checked;
        if (void 0 === checked) return;
        const data = {
            ...this._toData(element),
            chrome_pill: checked
        };
        this._dispatch(element, data);
    };
    _toData = (element)=>{
        if ("state-label" === element.type) return labelToFormData(element);
        if ("state-icon" === element.type) return iconToFormData(element);
        return assertNever(element, "element kind");
    };
    _dispatch = (element, data)=>{
        if ("state-label" === element.type) this.dispatchEvent(new CustomEvent("element-changed", {
            detail: {
                element: labelFromFormData(element, data)
            },
            bubbles: true,
            composed: true
        }));
        else if ("state-icon" === element.type) this.dispatchEvent(new CustomEvent("element-changed", {
            detail: {
                element: iconFromFormData(element, data)
            },
            bubbles: true,
            composed: true
        }));
    };
    render() {
        const element = this.element;
        const hass = this.hass;
        if (!element || !hass) return A;
        const radioGroupAvailable = !!customElements.get("ha-radio-group");
        const switchAvailable = !!customElements.get("ha-switch");
        const isLabel = "state-label" === element.type;
        const data = this._toData(element);
        const showTimeFormat = isLabel && stateLabelIsTimeBased("state-label" === element.type ? element : void 0, hass);
        const sizeSchema = isLabel ? labelSizeSchema : iconSizeSchema;
        const label = (s)=>elementFormLabel(hass.localize, hass, s.name);
        const helper = (s)=>elementFormHelper(hass.localize, hass, s.name);
        const showEmptyWarning = elementShowsNothing(element);
        return lit_html_b`
      <div class="header">
        <ha-icon-button
          .label=${"Back"}
          @click=${()=>this.dispatchEvent(new CustomEvent("go-back", {
                bubbles: true,
                composed: true
            }))}><ha-icon icon="mdi:arrow-left"></ha-icon></ha-icon-button>
        <span class="title">${elementLabel(hass.localize, element.type)}</span>
      </div>
      <ha-form
        .hass=${hass}
        .data=${data}
        .schema=${isLabel ? labelEntitySchema() : iconEntitySchema()}
        .computeLabel=${label}
        .computeHelper=${helper}
        @value-changed=${this._valueChanged}
      ></ha-form>
      <ha-expansion-panel outlined>
        <ha-icon slot="leading-icon" icon="mdi:text-short"></ha-icon>
        <div slot="header" role="heading" aria-level="3">
          ${label({
            name: "content"
        })}
        </div>
        ${showEmptyWarning ? lit_html_b`<ha-icon
                slot="event"
                icon="mdi:alert-outline"
                title=${localizeOwn(hass, "label_empty_hint")}
              ></ha-icon>` : A}
        <div class="content">
          <ha-form
            .hass=${hass}
            .data=${data}
            .schema=${isLabel ? labelContentInnerSchema(showTimeFormat, hass.localize) : iconContentInnerSchema()}
            .computeLabel=${label}
            .computeHelper=${helper}
            @value-changed=${this._valueChanged}
          ></ha-form>
        </div>
      </ha-expansion-panel>
      <ha-form
        .hass=${hass}
        .data=${data}
        .schema=${isLabel ? labelInteractionsSchema() : iconInteractionsSchema()}
        .computeLabel=${label}
        .computeHelper=${helper}
        @value-changed=${this._valueChanged}
      ></ha-form>
      <ha-expansion-panel outlined>
        <ha-icon slot="leading-icon" .icon=${PLACEMENT_ICON}></ha-icon>
        <div slot="header" role="heading" aria-level="3">
          ${localizeOwn(hass, "size_and_position")}
        </div>
        <div class="content">
          ${radioGroupAvailable ? lit_html_b`
                  <span class="section-label">${localizeOwn(hass, "size_mode")}</span>
                  <ha-radio-group
                    orientation="horizontal"
                    .value=${element.size.mode}
                    @change=${this._modeChanged}
                  >
                    <ha-radio-option .value=${"auto"}
                      >${hass.localize("ui.common.auto") || "Automatic"}</ha-radio-option
                    >
                    <ha-radio-option .value=${"adaptive"}
                      >${localizeOwn(hass, "size_mode_adaptive")}</ha-radio-option
                    >
                    <ha-radio-option .value=${"fixed"}
                      >${localizeOwn(hass, "size_mode_fixed")}</ha-radio-option
                    >
                  </ha-radio-group>
                ` : A}
          <ha-form
            .hass=${hass}
            .data=${data}
            .schema=${sizeSchema(element.size.mode, hass.localize, hass, radioGroupAvailable)}
            .computeLabel=${label}
            @value-changed=${this._valueChanged}
          ></ha-form>
          <div class="separator"></div>
          <span class="section-label">${localizeOwn(hass, "anchor")}</span>
          <picture-studio-anchor-picker
            .hass=${hass}
            .anchor=${this.anchor}
          ></picture-studio-anchor-picker>
        </div>
      </ha-expansion-panel>
      <ha-expansion-panel outlined>
        <ha-icon slot="leading-icon" icon="mdi:shape"></ha-icon>
        <div slot="header" role="heading" aria-level="3">
          ${hass.localize("ui.panel.lovelace.editor.card.map.appearance") || "Appearance"}
        </div>
        <div class="content">
          <ha-form
            .hass=${hass}
            .data=${data}
            .schema=${appearanceToggleSchema()}
            .computeLabel=${label}
            .computeHelper=${helper}
            @value-changed=${this._valueChanged}
          ></ha-form>
          ${data.chrome_enabled ? lit_html_b`
                  ${radioGroupAvailable ? lit_html_b`
                          <span class="section-label">${themeModeTitle(hass.localize)}</span>
                          <ha-radio-group
                            orientation="horizontal"
                            .value=${data.chrome_theme ?? "auto"}
                            @change=${this._chromeThemeChanged}
                          >
                            ${[
            "auto",
            "light",
            "dark"
        ].map((value)=>lit_html_b`
                                <ha-radio-option .value=${value}
                                  >${themeModeLabel(hass.localize, value)}</ha-radio-option
                                >
                              `)}
                          </ha-radio-group>
                        ` : lit_html_b`
                          <ha-form
                            .hass=${hass}
                            .data=${data}
                            .schema=${[
            themeSelectRow(hass.localize)
        ]}
                            .computeLabel=${label}
                            @value-changed=${this._valueChanged}
                          ></ha-form>
                        `}
                  ${isLabel ? lit_html_b`
                          <div class="pill-row" ?data-pill=${true === data.chrome_pill}>
                            ${switchAvailable ? lit_html_b`
                                    <div class="pill-control">
                                      <span class="pill-label"
                                        >${localizeOwn(hass, "chrome_pill")}</span
                                      >
                                      <ha-switch
                                        .checked=${true === data.chrome_pill}
                                        @change=${this._pillChanged}
                                      ></ha-switch>
                                    </div>
                                  ` : lit_html_b`
                                    <ha-form
                                      .hass=${hass}
                                      .data=${data}
                                      .schema=${labelPillSchema()}
                                      .computeLabel=${label}
                                      @value-changed=${this._valueChanged}
                                    ></ha-form>
                                  `}
                            <div class="pill-separator"></div>
                            <ha-form
                              .hass=${hass}
                              .data=${data}
                              .schema=${labelRadiusSchema()}
                              .computeLabel=${label}
                              @value-changed=${this._valueChanged}
                            ></ha-form>
                          </div>
                        ` : A}
                  <ha-form
                    .hass=${hass}
                    .data=${data}
                    .schema=${isLabel ? labelChromeSchema(hass.localize) : iconChromeSchema(hass.localize)}
                    .computeLabel=${label}
                    @value-changed=${this._valueChanged}
                  ></ha-form>
                ` : A}
        </div>
      </ha-expansion-panel>
      <picture-studio-visibility-section
        .hass=${hass}
        .visibility=${this.visibility}
      ></picture-studio-visibility-section>
    `;
    }
    static styles = css_tag_i`
    .header {
      display: flex;
      align-items: center;
      gap: var(--ha-space-1);
      margin-bottom: var(--ha-space-2);
    }
    .title {
      font-weight: var(--ha-font-weight-medium);
    }
    ha-form {
      display: block;
      /* Every top-level section — ha-form or ha-expansion-panel — carries the
         same 24px bottom margin so the column keeps one rhythm regardless of
         the element type that follows. 24px matches ha-form's own root-child
         spacing, so it is the value the design already uses between fields. */
      margin-bottom: var(--ha-space-6, 24px);
    }
    /* Mirrors ha-form-expandable: the panel's own content padding is zeroed and
       the section supplies its own, so our sections sit exactly like Home
       Assistant's own expandable sections. */
    ha-expansion-panel {
      display: block;
      /* Same 24px bottom margin as ha-form above — uniform rule, every
         top-level block, so no pair needs its own adjacent-sibling selector. */
      margin-bottom: var(--ha-space-6, 24px);
      --expansion-panel-content-padding: 0;
      border-radius: var(--ha-border-radius-md);
      --ha-card-border-radius: var(--ha-border-radius-md);
    }
    .content {
      padding: 12px;
    }
    .content ha-form {
      margin-bottom: 0;
    }
    .separator {
      border-top: 1px solid var(--divider-color);
      margin: var(--ha-space-3, 12px) 0;
    }
    /* Both section headings (\"Taille\" above the mode control and \"Position\"
       above the anchor picker) share this class so they are identical by
       construction. The declarations resolve to the same values that Home
       Assistant's own wa-form-control labels use, so the pair follows HA's
       typography wherever it goes. */
    .section-label {
      color: var(--wa-form-control-label-color);
      font-weight: var(--wa-form-control-label-font-weight);
      line-height: var(--wa-form-control-label-line-height);
      margin-block-end: 0.5em;
      display: inline-flex;
    }
    ha-icon[slot="leading-icon"] {
      color: var(--secondary-text-color);
    }
    /* Same glyph, colour and size as the item list's row marker (.empty in
       badge-list.ts). The event slot sits immediately before the chevron —
       confirmed by visibility-section.ts which uses the same slot for its
       count pill and explains the slot order in a comment there. */
    ha-icon[slot="event"] {
      display: flex;
      color: var(--warning-color);
      --mdc-icon-size: 16px;
      margin-inline-start: var(--ha-space-2, 8px);
    }
    /* The switch takes its natural width, the separator takes its natural width,
       and the radius takes the rest — ha-form's own grid can only make equal
       columns, which is why this row is ours rather than a type:"grid" entry. */
    /* No gap: the separator carries the whole spacing, exactly as it does above
       the anchor picker, so the two places are spaced identically by
       construction rather than by two numbers someone has to keep equal. */
    .pill-row {
      display: grid;
      grid-template-columns: max-content max-content 1fr;
      align-items: center;
    }
    /* Label and switch sit inline; the gap is the space between them that
       ha-selector-boolean's shadow DOM does not expose as a token. */
    .pill-control {
      display: flex;
      align-items: center;
      gap: var(--ha-space-4, 16px);
    }
    /* .section-label carries margin-block-end: 0.5em for its stacked role
       (above a radio group or anchor picker). Used beside a switch in a flex
       row, that margin shifts the text off the centre line. This class keeps
       the same typography without the positional margin. */
    .pill-label {
      color: var(--wa-form-control-label-color);
      font-weight: var(--wa-form-control-label-font-weight);
      line-height: var(--wa-form-control-label-line-height);
    }
    /* Vertical counterpart of .separator: same colour and thickness, 12px on
       each side (the transposition of .separator's 12px top/bottom margin).
       align-self: stretch gives it height — an empty div with only a side
       border has no intrinsic height, and align-items: center on the grid would
       leave it zero-height and invisible. */
    .pill-separator {
      border-inline-start: 1px solid var(--divider-color);
      margin: 0 var(--ha-space-3, 12px);
      align-self: stretch;
    }
    /* Hidden, not removed: ticking the switch must not reflow the row, so both
       the separator and the radius keep their boxes. visibility also takes them
       out of the tab order and screen reader, which opacity would not. */
    .pill-row[data-pill] > :nth-child(n+2) {
      visibility: hidden;
    }
    picture-studio-visibility-section {
      display: block;
    }
  `;
}
const sectionData = (schema, source)=>{
    const data = {};
    for (const field of schema){
        const value = source[field.name];
        if (null != value) data[field.name] = value;
    }
    return data;
};
const isEmpty = (value)=>null == value || "" === value;
const sectionMerge = (schema, config, data)=>{
    const next = {
        ...config
    };
    for (const field of schema){
        const value = data[field.name];
        if (isEmpty(value)) delete next[field.name];
        else next[field.name] = value;
    }
    return next;
};
const NAMESPACES = [
    "ui.panel.lovelace.editor.card.generic",
    "ui.panel.lovelace.editor.card.picture-elements",
    "ui.panel.lovelace.editor.elements"
];
const formLabel = (localize, name)=>{
    for (const namespace of NAMESPACES){
        const label = localize(`${namespace}.${name}`);
        if (label) return label;
    }
    return name;
};
const imageSelector = (localize)=>({
        media: {
            accept: [
                "image/*"
            ],
            clearable: true,
            image_upload: true,
            hide_content_type: true,
            content_id_helper: localize("ui.panel.lovelace.editor.card.picture.content_id_helper")
        }
    });
const asMediaValue = (value)=>"string" == typeof value ? {
        media_content_id: value
    } : value;
const form_schemas_domainOf = (entityId)=>entityId?.split(".")[0] ?? "";
const PICTURE_ENTITY = "picture_entity";
const backgroundSchema = (localize, config)=>{
    const chosen = config.camera_image ?? config.image_entity;
    const isCamera = "camera" === form_schemas_domainOf(chosen);
    return [
        {
            name: "image",
            selector: imageSelector(localize)
        },
        {
            name: "dark_mode_image",
            selector: imageSelector(localize)
        },
        {
            name: PICTURE_ENTITY,
            selector: {
                entity: {
                    domain: [
                        "image",
                        "camera"
                    ]
                }
            }
        },
        ...isCamera ? [
            {
                name: "camera_view",
                selector: {
                    select: {
                        options: [
                            "auto",
                            "live"
                        ].map((value)=>({
                                value,
                                label: localize(`ui.panel.lovelace.editor.card.generic.camera_view_options.${value}`)
                            })),
                        mode: "dropdown"
                    }
                }
            }
        ] : [],
        {
            name: "aspect_ratio",
            selector: {
                text: {}
            }
        }
    ];
};
const headingSchema = (_localize)=>[
        {
            name: "title",
            selector: {
                text: {}
            }
        },
        {
            name: "icon",
            selector: {
                icon: {}
            }
        }
    ];
const filtersSchema = (_localize)=>[
        {
            name: "filter",
            selector: {
                object: {}
            }
        },
        {
            name: "dark_mode_filter",
            selector: {
                object: {}
            }
        }
    ];
const entitySchema = (_localize)=>[
        {
            name: "entity",
            selector: {
                entity: {}
            }
        },
        {
            name: "state_image",
            selector: {
                object: {}
            }
        },
        {
            name: "state_filter",
            selector: {
                object: {}
            }
        }
    ];
const backgroundData = (config)=>{
    const chosen = config.camera_image ?? config.image_entity;
    return {
        ...void 0 !== config.image ? {
            image: asMediaValue(config.image)
        } : {},
        ...void 0 !== config.dark_mode_image ? {
            dark_mode_image: asMediaValue(config.dark_mode_image)
        } : {},
        ...void 0 !== chosen ? {
            [PICTURE_ENTITY]: chosen
        } : {},
        ...void 0 !== config.camera_view ? {
            camera_view: config.camera_view
        } : {},
        ...void 0 !== config.aspect_ratio ? {
            aspect_ratio: config.aspect_ratio
        } : {}
    };
};
const mergeBackground = (config, data)=>{
    const schema = backgroundSchema(()=>"", config);
    const { [PICTURE_ENTITY]: picked, ...fields } = data;
    const chosen = "string" == typeof picked && picked ? picked : void 0;
    const next = sectionMerge(schema, config, fields);
    if (chosen) if ("camera" === form_schemas_domainOf(chosen)) {
        next.camera_image = chosen;
        delete next.image_entity;
    } else {
        next.image_entity = chosen;
        delete next.camera_image;
        delete next.camera_view;
    }
    else {
        delete next.camera_image;
        delete next.image_entity;
        delete next.camera_view;
    }
    return next;
};
const formHelper = (hass, name)=>"aspect_ratio" === name ? localizeOwn(hass, "aspect_ratio_hint") : void 0;
const HA_BADGES_EDITOR = "hui-heading-badges-editor";
const HA_HEADING_CARD = "hui-heading-card";
class PictureStudioHeadingSection extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        heading: {
            attribute: false
        },
        _ready: {
            state: true
        }
    };
    constructor(){
        super();
        this._ready = !!customElements.get(HA_BADGES_EDITOR);
    }
    connectedCallback() {
        super.connectedCallback();
        this._load();
    }
    async _load() {
        if (this._ready) return;
        const heading = customElements.get(HA_HEADING_CARD);
        try {
            await heading?.getConfigElement?.();
        } catch  {}
        this._ready = !!customElements.get(HA_BADGES_EDITOR);
    }
    _emit(heading) {
        this.dispatchEvent(new CustomEvent("heading-changed", {
            detail: {
                heading
            },
            bubbles: true,
            composed: true
        }));
    }
    _fieldsChanged = (ev)=>{
        ev.stopPropagation();
        const schema = headingSchema(this.hass?.localize ?? (()=>""));
        const merged = sectionMerge(schema, {
            ...this.heading ?? {}
        }, ev.detail.value);
        this._emit(merged);
    };
    _badgesChanged = (ev)=>{
        ev.stopPropagation();
        this._emit({
            ...this.heading ?? {},
            badges: ev.detail.badges
        });
    };
    _editBadge = (ev)=>{
        ev.stopPropagation();
        const index = ev.detail.index;
        const badges = this.heading?.badges ?? [];
        this.dispatchEvent(new CustomEvent("edit-sub-element", {
            detail: {
                config: badges[index],
                type: "heading-badge",
                saveConfig: (config)=>{
                    const next = [
                        ...this.heading?.badges ?? []
                    ];
                    next[index] = config;
                    this._emit({
                        ...this.heading ?? {},
                        badges: next
                    });
                }
            },
            bubbles: true,
            composed: true
        }));
    };
    render() {
        const hass = this.hass;
        if (!hass) return A;
        const schema = headingSchema(hass.localize);
        return lit_html_b`
      <ha-form
        .hass=${hass}
        .data=${sectionData(schema, this.heading ?? {})}
        .schema=${schema}
        .computeLabel=${(s)=>formLabel(hass.localize, s.name)}
        @value-changed=${this._fieldsChanged}
      ></ha-form>
      <hr />
      <div class="badges-header">
        <span class="badges-title"
          >${hass.localize("ui.panel.lovelace.editor.card.heading.badges")}</span
        >
      </div>
      ${this._ready ? lit_html_b`
              <hui-heading-badges-editor
                .hass=${hass}
                .badges=${this.heading?.badges ?? []}
                @heading-badges-changed=${this._badgesChanged}
                @edit-heading-badge=${this._editBadge}
              ></hui-heading-badges-editor>
            ` : A}
    `;
    }
    static styles = css_tag_i`
    :host {
      display: block;
    }
    hr {
      border: none;
      border-top: 1px solid var(--divider-color);
      margin: var(--ha-space-4) 0 var(--ha-space-3);
    }
    .badges-header {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2);
      margin-bottom: var(--ha-space-2);
    }
    .badges-title {
      font-size: var(--ha-font-size-m);
      font-weight: var(--ha-font-weight-medium);
    }
  `;
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */ const cache_d = (t)=>directive_helpers_d(t) ? t._$litType$.h : t.strings, cache_h = directive_e(class extends directive_i {
    constructor(t){
        super(t), this.et = new WeakMap;
    }
    render(t) {
        return [
            t
        ];
    }
    update(s, [e]) {
        const u = directive_helpers_l(this.it) ? cache_d(this.it) : null, h = directive_helpers_l(e) ? cache_d(e) : null;
        if (null !== u && (null === h || u !== h)) {
            const e = directive_helpers_M(s).pop();
            let o = this.et.get(u);
            if (void 0 === o) {
                const s = document.createDocumentFragment();
                o = D(A, s), o.setConnected(!1), this.et.set(u, o);
            }
            directive_helpers_p(o, [
                e
            ]), directive_helpers_v(o, void 0, e);
        }
        if (null !== h) {
            if (null === u || u !== h) {
                const t = this.et.get(h);
                if (void 0 !== t) {
                    const i = directive_helpers_M(t).pop();
                    directive_helpers_j(s), directive_helpers_v(s, void 0, i), directive_helpers_p(s, [
                        i
                    ]);
                }
            }
            this.it = e;
        } else this.it = void 0;
        return this.render(e);
    }
});
function* layoutAncestors(from) {
    let node = from;
    while(node){
        if (node instanceof HTMLElement) yield node;
        const slot = node instanceof Element ? node.assignedSlot : null;
        const parent = slot ?? node.parentNode;
        node = parent instanceof ShadowRoot ? parent.host : parent;
    }
}
const declaresScroll = (node)=>/auto|scroll/.test(getComputedStyle(node).overflowY);
const boxTop = (container)=>container === document.scrollingElement ? 0 : container.getBoundingClientRect().top;
function formScroller(from) {
    for (const node of layoutAncestors(from))if (node !== from) {
        if (node === document.body || node === document.documentElement) return;
        if (declaresScroll(node)) return node;
    }
}
function dialogScroller(from) {
    const form = formScroller(from);
    let above = void 0 === form;
    for (const node of layoutAncestors(from)){
        if (!above) {
            if (node === form) above = true;
            continue;
        }
        if (node !== from) {
            if (!(node.scrollHeight <= node.clientHeight)) {
                if (node === document.scrollingElement) return node;
                if (node !== document.body && declaresScroll(node)) return node;
            }
        }
    }
}
function scrollToStart(container, target) {
    const delta = target.getBoundingClientRect().top - boxTop(container);
    if (0 !== delta) container.scrollTop += delta;
}
function scrollIntoNearest(container, target) {
    const top = boxTop(container);
    const bottom = top + container.clientHeight;
    const rect = target.getBoundingClientRect();
    if (rect.top < top) container.scrollTop += rect.top - top;
    else if (rect.bottom > bottom) container.scrollTop += rect.bottom - bottom;
}
class PictureStudioSection extends lit_element_i {
    static properties = {
        label: {
            type: String
        },
        icon: {
            type: String
        },
        open: {
            type: Boolean
        }
    };
    constructor(){
        super();
        this.label = "";
        this.icon = "";
        this.open = false;
    }
    async expand() {
        const panel = this.shadowRoot?.querySelector("ha-expansion-panel");
        if (!panel || panel.hasAttribute("expanded") || panel.expanded) return false;
        panel.expanded = true;
        if (panel.updateComplete instanceof Promise) await panel.updateComplete;
        return true;
    }
    render() {
        return lit_html_b`
      <ha-expansion-panel outlined ?expanded=${this.open}>
        <ha-icon slot="leading-icon" .icon=${this.icon}></ha-icon>
        <div slot="header" role="heading" aria-level="3">${this.label}</div>
        <slot name="event" slot="event"></slot>
        <div class="content"><slot></slot></div>
      </ha-expansion-panel>
    `;
    }
    static styles = css_tag_i`
    :host {
      display: block;
    }
    /* ha-expansion-panel's default content padding is "var(--expansion-panel-content-padding, 0 8px)"
       — 8px horizontal, zero vertical. HA's own ha-form-expandable does the same two things we do
       here: it sets the variable to 0 and pads its own .content instead. Do not remove either. */
    ha-expansion-panel {
      --expansion-panel-content-padding: 0;
      border-radius: var(--ha-border-radius-md);
      /* Their .container transitions height, but a programmatic open goes from 0px
         to auto and auto cannot be interpolated — which is why their own click
         handler measures scrollHeight and sets an explicit pixel height instead.
         interpolate-size is an INHERITED property, so setting it on the panel
         reaches the container inside its shadow tree and makes their transition work
         for us too, without touching their internals. Where a browser does not know
         the property the declaration is dropped and the section snaps, exactly as it
         did before. */
      interpolate-size: allow-keywords;
    }
    /* ha-form spaces its own root children by 24px; a section's body carries the
       same rhythm so a panel of fields and a panel of components read alike. */
    .content {
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-6);
      padding: var(--ha-space-3);
    }
  `;
}
const EXPAND_MS = 300;
const HOLD_MAX_FRAMES = 60;
const STABLE_FRAMES = 5;
class PictureStudioEditor extends lit_element_i {
    static properties = {
        hass: {
            attribute: false
        },
        lovelace: {
            attribute: false
        },
        _config: {
            state: true
        },
        _editingIndex: {
            state: true
        }
    };
    static styles = [
        headerAdornments,
        css_tag_i`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-4);
      }
      .severity {
        --mdc-icon-size: 20px;
        margin-inline-start: var(--ha-space-2, 8px);
      }
      .severity.error {
        color: var(--error-color);
      }
      .severity.warning {
        color: var(--warning-color);
      }
    `
    ];
    _unregister;
    _applying = false;
    _selectOrigin = "list";
    _holdRelease;
    constructor(){
        super();
        this._editingIndex = void 0;
    }
    connectedCallback() {
        super.connectedCallback();
        this._unregister = registerEditor(this);
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        this._unregister?.();
        this._unregister = void 0;
    }
    setConfig(config) {
        this._config = normalizeConfig(config);
    }
    patchPosition(index, position) {
        const config = this._config;
        if (!config) return;
        const items = config.items.map((item, i)=>{
            if (i !== index) return item;
            if ("unknown" === item.type) return item;
            return {
                ...item,
                position
            };
        });
        this._commit({
            ...config,
            items
        });
    }
    patchAnchor(index, anchor) {
        const config = this._config;
        if (!config) return;
        const position = activeCard()?.reanchor(index, anchor);
        this._commit({
            ...config,
            items: setAnchor(config.items, index, anchor, position)
        });
    }
    _commit(next) {
        this._holdPreview(this._editingIndex, true);
        this._config = next;
        this._reemit(next);
    }
    _holdPreview(selection, rebuild) {
        const scroller = dialogScroller(this);
        if (!scroller) return;
        const reserved = this._reserveHeight();
        const release = ()=>{
            if (this._holdRelease === release) {
                this._holdRelease = void 0;
                reserved();
            }
        };
        this._holdRelease = release;
        const screenTop = ()=>{
            const t = activeCard()?.viewportTop();
            return void 0 === t ? void 0 : t - boxTop(scroller);
        };
        const desired = screenTop();
        let top = scroller.scrollTop;
        const before = activeCard();
        let frames = 0;
        let rebuilt = !rebuild;
        let measured = false;
        let stable = 0;
        let lastHeight = scroller.scrollHeight;
        const hold = ()=>{
            const deliberate = this._editingIndex !== selection && "list" === this._selectOrigin && void 0 !== this._formTarget();
            if (deliberate) return void release();
            const now = screenTop();
            if (void 0 === now || void 0 === desired) {
                if (scroller.scrollTop !== top) scroller.scrollTop = top;
            } else {
                measured = true;
                const want = scroller.scrollTop + (now - desired);
                if (scroller.scrollTop !== want) scroller.scrollTop = want;
                top = scroller.scrollTop;
            }
            const height = scroller.scrollHeight;
            if (height !== lastHeight) {
                lastHeight = height;
                stable = 0;
            } else stable += 1;
            if (!rebuilt) {
                const nowCard = activeCard();
                rebuilt = void 0 !== nowCard && nowCard !== before;
            }
            if (rebuilt && measured && stable >= STABLE_FRAMES) return void release();
            if (++frames < HOLD_MAX_FRAMES) requestAnimationFrame(hold);
            else release();
        };
        requestAnimationFrame(hold);
    }
    _reserveHeight() {
        const box = this.getBoundingClientRect().height;
        if (box <= 0) return ()=>{};
        const style = getComputedStyle(this);
        const margins = (Number.parseFloat(style.marginTop) || 0) + (Number.parseFloat(style.marginBottom) || 0);
        this.style.minHeight = `${Math.ceil(box + margins)}px`;
        let released = false;
        return ()=>{
            if (released) return;
            released = true;
            this.style.removeProperty("min-height");
        };
    }
    _reemit(config) {
        if (this._applying) return;
        this.dispatchEvent(new CustomEvent("config-changed", {
            detail: {
                config: {
                    ...storedConfig(config),
                    type: CARD_TYPE
                }
            },
            bubbles: true,
            composed: true
        }));
    }
    select(index, origin) {
        if (this._editingIndex === index) return;
        this._selectOrigin = origin;
        if ("picture" === origin && void 0 === this._holdRelease) this._holdPreview(index, false);
        this._editingIndex = index;
        notifyEditors();
    }
    _formTarget() {
        if (void 0 === this._editingIndex || !this._config) return;
        const raw = this._config.items[this._editingIndex];
        if (!raw || "unknown" === raw.type) return;
        if ("badge" === raw.type) {
            const type = String(raw.config.type ?? "");
            if (type && badgeIsBroken(type)) return;
        }
        return raw;
    }
    selectedIndex() {
        return this._editingIndex;
    }
    _backgroundChanged = (ev)=>{
        ev.stopPropagation();
        if (!this._config || this._applying) return;
        this._commit(mergeBackground(this._config, ev.detail.value));
    };
    _sectionChanged = (schema)=>(ev)=>{
            ev.stopPropagation();
            if (!this._config || this._applying) return;
            this._commit(sectionMerge(schema, this._config, ev.detail.value));
        };
    _headingChanged = (ev)=>{
        ev.stopPropagation();
        if (!this._config || this._applying) return;
        const heading = ev.detail.heading;
        const { heading: _drop, ...rest } = this._config;
        this._commit({
            ...rest,
            ...hasHeading(heading) ? {
                heading
            } : {}
        });
    };
    _onItemsExpandedChanged = (ev)=>{
        if (!ev.detail.expanded) this.select(void 0, "list");
    };
    _addItem = async (ev)=>{
        if (!this.hass) return;
        const item = "badge" === ev.detail.family ? {
            type: "badge",
            config: await stubBadgeConfig(ev.detail.type, this.hass)
        } : {
            type: "element",
            config: stubElementConfig(ev.detail.type)
        };
        const config = this._config;
        if (!config) return;
        this._commit({
            ...config,
            items: addItem(config.items, item)
        });
        this.select(config.items.length, "list");
    };
    _editBadge = (ev)=>{
        this.select(ev.detail.index, "list");
    };
    _badgeChanged = (ev)=>{
        ev.stopPropagation();
        const config = this._config;
        if (!config || void 0 === this._editingIndex) return;
        this._commit({
            ...config,
            items: replaceConfig(config.items, this._editingIndex, ev.detail.badge)
        });
    };
    _elementChanged = (ev)=>{
        ev.stopPropagation();
        const config = this._config;
        if (!config || void 0 === this._editingIndex) return;
        this._commit({
            ...config,
            items: replaceConfig(config.items, this._editingIndex, ev.detail.element)
        });
    };
    _anchorChanged = (ev)=>{
        ev.stopPropagation();
        if (void 0 === this._editingIndex) return;
        this.patchAnchor(this._editingIndex, ev.detail.anchor);
    };
    _visibilityChanged = (ev)=>{
        ev.stopPropagation();
        const config = this._config;
        if (!config || void 0 === this._editingIndex) return;
        this._commit({
            ...config,
            items: setVisibility(config.items, this._editingIndex, ev.detail.visibility)
        });
    };
    _moveBadge = (ev)=>{
        const config = this._config;
        if (!config) return;
        const { oldIndex: from, newIndex: to } = ev.detail;
        this._commit({
            ...config,
            items: moveItem(config.items, from, to)
        });
        const sel = this._editingIndex;
        if (void 0 === sel) return;
        if (sel === from) this.select(to, "list");
        else if (from < sel && sel <= to) this.select(sel - 1, "list");
        else if (to <= sel && sel < from) this.select(sel + 1, "list");
    };
    _removeBadge = (ev)=>{
        const config = this._config;
        if (!config) return;
        this._commit({
            ...config,
            items: removeItem(config.items, ev.detail.index)
        });
        this.select(void 0, "list");
    };
    updated(changed) {
        if (!changed.has("_editingIndex")) return;
        const prev = changed.get("_editingIndex");
        const curr = this._editingIndex;
        if (void 0 !== curr && this._formTarget()) {
            const form = formScroller(this);
            if (form) scrollToStart(form, this);
            if ("list" === this._selectOrigin) {
                const dialog = dialogScroller(this);
                if (dialog) scrollToStart(dialog, this);
            }
        } else if (void 0 !== curr) this._showListAt(curr);
        else if (void 0 !== prev) this._showListAt(prev);
    }
    async _showListAt(index) {
        const section = this.shadowRoot?.querySelector("#items-section");
        const opened = await section?.expand() ?? false;
        const supportsInterpolateSize = "u" > typeof CSS && "function" == typeof CSS.supports && CSS.supports("interpolate-size", "allow-keywords");
        if (opened && supportsInterpolateSize) await new Promise((resolve)=>setTimeout(resolve, EXPAND_MS));
        const list = this.shadowRoot?.querySelector("picture-studio-badge-list");
        const row = list?.rowFor(index);
        if (!row) return;
        const form = formScroller(this);
        if (form) scrollIntoNearest(form, row);
    }
    render() {
        const config = this._config;
        const hass = this.hass;
        if (!config || !hass) return A;
        const editing = this._formTarget();
        if (editing) return cache_h("badge" === editing.type ? lit_html_b`
              <picture-studio-badge-form
                .hass=${hass}
                .badge=${editing.config}
                .anchor=${editing.anchor}
                .visibility=${editing.visibility}
                @badge-changed=${this._badgeChanged}
                @anchor-changed=${this._anchorChanged}
                @visibility-changed=${this._visibilityChanged}
                @go-back=${()=>this.select(void 0, "list")}
              ></picture-studio-badge-form>
            ` : lit_html_b`
              <picture-studio-element-form
                .hass=${hass}
                .element=${editing.config}
                .anchor=${editing.anchor}
                .visibility=${editing.visibility}
                @element-changed=${this._elementChanged}
                @anchor-changed=${this._anchorChanged}
                @visibility-changed=${this._visibilityChanged}
                @go-back=${()=>this.select(void 0, "list")}
              ></picture-studio-element-form>
            `);
        const localize = hass.localize;
        const background = backgroundSchema(localize, config);
        const filters = filtersSchema(localize);
        const entity = entitySchema(localize);
        const label = (s)=>s.name === PICTURE_ENTITY ? localizeOwn(hass, "picture_entity") : formLabel(localize, s.name);
        const helper = (s)=>formHelper(hass, s.name);
        return cache_h(lit_html_b`
      <picture-studio-section open .label=${localizeOwn(hass, "section_background")} icon="mdi:image">
        <ha-form
          .hass=${hass}
          .data=${backgroundData(config)}
          .schema=${background}
          .computeLabel=${label}
          .computeHelper=${helper}
          @value-changed=${this._backgroundChanged}
        ></ha-form>
      </picture-studio-section>

      <picture-studio-section
        id="items-section"
        .label=${localizeOwn(hass, "items")}
        icon="mdi:format-list-bulleted"
        @expanded-changed=${this._onItemsExpandedChanged}
      >
        ${(()=>{
            const severity = itemsSeverity(config.items);
            if (!severity) return A;
            return lit_html_b`<ha-icon
              slot="event"
              class="severity ${severity}"
              icon=${"error" === severity ? "mdi:alert-circle" : "mdi:alert-outline"}
              title=${localizeOwn(hass, "error" === severity ? "items_error" : "items_warning")}
            ></ha-icon>`;
        })()}
        ${config.items.length ? lit_html_b`<span class="count" slot="event">${config.items.length}</span>` : A}
        <picture-studio-badge-list
          .hass=${hass}
          .items=${config.items}
          .selectedIndex=${this._editingIndex}
          @item-add=${this._addItem}
          @item-edit=${this._editBadge}
          @item-moved=${this._moveBadge}
          @item-removed=${this._removeBadge}
        ></picture-studio-badge-list>
      </picture-studio-section>

      <picture-studio-section
        .label=${hass.localize("ui.panel.lovelace.editor.card.heading.name")}
        icon="mdi:format-title"
      >
        <picture-studio-heading-section
          .hass=${hass}
          .heading=${config.heading}
          @heading-changed=${this._headingChanged}
        ></picture-studio-heading-section>
      </picture-studio-section>

      <picture-studio-section .label=${localizeOwn(hass, "section_filters")} icon="mdi:image-filter-black-white">
        <ha-form
          .hass=${hass}
          .data=${sectionData(filters, config)}
          .schema=${filters}
          .computeLabel=${label}
          @value-changed=${this._sectionChanged(filters)}
        ></ha-form>
      </picture-studio-section>

      <picture-studio-section .label=${localizeOwn(hass, "section_entity")} icon="mdi:image-auto-adjust">
        <ha-form
          .hass=${hass}
          .data=${sectionData(entity, config)}
          .schema=${entity}
          .computeLabel=${label}
          @value-changed=${this._sectionChanged(entity)}
        ></ha-form>
      </picture-studio-section>
    `);
    }
}
const entitySuggestion = (entityId)=>{
    const [domain, objectId] = entityId.split(".");
    if (!objectId) return null;
    if ("camera" === domain) return {
        config: {
            type: CARD_TYPE,
            camera_image: entityId,
            items: []
        }
    };
    if ("image" === domain) return {
        config: {
            type: CARD_TYPE,
            image_entity: entityId,
            items: []
        }
    };
    return null;
};
if (!customElements.get(CARD_TAG)) customElements.define(CARD_TAG, PictureStudioCard);
if (!customElements.get(HEADING_TAG)) customElements.define(HEADING_TAG, PictureStudioHeading);
if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, PictureStudioEditor);
if (!customElements.get(LIST_TAG)) customElements.define(LIST_TAG, PictureStudioBadgeList);
if (!customElements.get(FORM_TAG)) customElements.define(FORM_TAG, PictureStudioBadgeForm);
if (!customElements.get(PICKER_TAG)) customElements.define(PICKER_TAG, PictureStudioAnchorPicker);
if (!customElements.get(ICON_TAG)) customElements.define(ICON_TAG, PictureStudioStateIcon);
if (!customElements.get(LABEL_TAG)) customElements.define(LABEL_TAG, PictureStudioStateLabel);
if (!customElements.get(ELEMENT_FORM_TAG)) customElements.define(ELEMENT_FORM_TAG, PictureStudioElementForm);
if (!customElements.get(PROBE_TAG)) customElements.define(PROBE_TAG, PictureStudioVisibilityProbe);
if (!customElements.get(VISIBILITY_SECTION_TAG)) customElements.define(VISIBILITY_SECTION_TAG, PictureStudioVisibilitySection);
if (!customElements.get(SECTION_TAG)) customElements.define(SECTION_TAG, PictureStudioSection);
if (!customElements.get(HEADING_SECTION_TAG)) customElements.define(HEADING_SECTION_TAG, PictureStudioHeadingSection);
window.customCards = window.customCards ?? [];
window.customCards.push({
    type: CARD_TAG,
    name: "Picture Studio",
    description: "Place badges on an image and position them by dragging them on the live preview.",
    preview: true,
    getEntitySuggestion: (_hass, entityId)=>entitySuggestion(entityId)
});
