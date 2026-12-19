"use client";
import { useEffect, useRef } from "react";
import { calendar } from "../../components/calendar.ts";
import Papa from "papaparse";
export default function Page() {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const abort = new AbortController();
        const api = async (body?: any) => {
            const path=body?.webhook?"/api/webhooks/luma":body?.poll?"/api?arrivals=1&event="+encodeURIComponent(body.eventId):body?.open?"/api?event="+encodeURIComponent(body.open):"/api"
            const response = await fetch(path, body&&!body.open&&!body.poll&&!body.list ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body.webhook??body) } : { cache: "no-store" });
            if (!response.ok)
                throw Error("Local request failed. Please retry.");
            return response.json();
        };
        api().then(data => { if (!abort.signal.aborted)
            calendar(ref.current!, data, api, abort.signal, Papa); }).catch(e => { if (ref.current)
            ref.current.textContent = e.message; });
        return () => abort.abort();
    }, []);
    return <div ref={ref}>
        <div className="loading-state" style={{ minHeight: "100vh", background: "#F8F8F5", color: "#272923" }}>
            <div className="loading-shell" style={{ maxWidth: 1120, margin: "0 auto", padding: "32px 24px" }}>
                <div className="loading-topbar" style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 24, borderBottom: "1px solid #E5E5DE" }}>
                    <svg width="40" height="40" viewBox="0 0 128 128" fill="none" aria-hidden="true">
                        <defs>
                            <linearGradient id="loading-star-gold" x1="38" y1="19" x2="88" y2="109" gradientUnits="userSpaceOnUse">
                                <stop stopColor="#FFF3A1" />
                                <stop offset=".3" stopColor="#FFDC49" />
                                <stop offset=".69" stopColor="#FBC62F" />
                                <stop offset="1" stopColor="#EAA31A" />
                            </linearGradient>
                        </defs>
                        <path d="M62.66 16 Q64 13 65.34 16 L77.26 42.69 Q78.11 44.58 80.17 44.8 L109.24 47.89 Q112.5 48.24 110.06 50.44 L88.37 70.03 Q86.83 71.42 87.25 73.45 L93.3 102.04 Q93.98 105.26 91.13 103.62 L65.8 89.04 Q64 88 62.2 89.04 L36.87 103.62 Q34.02 105.26 34.7 102.04 L40.75 73.45 Q41.17 71.42 39.63 70.03 L17.94 50.44 Q15.5 48.24 18.76 47.89 L47.83 44.8 Q49.89 44.58 50.74 42.69 Z" fill="url(#loading-star-gold)" stroke="#DF9C18" strokeWidth="1.6" />
                        <path d="M21 49 50 46 63 20M65 19 76 45 107 49" stroke="#FFF8CE" strokeWidth="2.3" strokeLinecap="round" opacity=".7" />
                    </svg>
                    <b style={{ fontSize: 25, fontWeight: 650, letterSpacing: "-1px" }}>Lineup</b>
                </div>
                <div className="loading-copy" role="status" aria-live="polite" style={{ padding: "40px 0 28px" }}>
                    <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-1px" }}>Getting your events ready</h1>
                    <p style={{ margin: 0, color: "#777A70", fontSize: 14 }}>Loading Lineup…</p>
                </div>
                <div className="loading-cards" aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: 20 }}>
                    {[0, 1, 2].map(index => <div className="loading-card" key={index} style={{ overflow: "hidden", border: "1px solid #E6E6DF", borderRadius: 18, background: "#FFFEFB" }}>
                        <div className="skeleton skeleton-cover" style={{ aspectRatio: "3 / 2", background: ["#F0E9B8", "#E8DDDA", "#DAE5DC"][index] }} />
                        <div style={{ padding: 20 }}>
                            <div className="skeleton skeleton-line" style={{ width: "42%", height: 9, background: "#E9E8E1", borderRadius: 5, marginBottom: 16 }} />
                            <div className="skeleton skeleton-line" style={{ width: "78%", height: 16, background: "#E5E4DC", borderRadius: 5, marginBottom: 12 }} />
                            <div className="skeleton skeleton-line" style={{ width: "60%", height: 9, background: "#EEEEE7", borderRadius: 5 }} />
                        </div>
                    </div>)}
                </div>
            </div>
        </div>
    </div>;
}
