"use client";
import { useEffect, useRef } from "react";
import { calendar } from "../../components/calendar.ts";
import Papa from "papaparse";
export default function Page() {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const abort = new AbortController();
        const api = async (body?: any) => {
            const response = await fetch(body?.open?"/api?event="+encodeURIComponent(body.open):"/api", body&&!body.open ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
            if (!response.ok)
                throw Error("Local request failed. Please retry.");
            return response.json();
        };
        api().then(data => { if (!abort.signal.aborted)
            calendar(ref.current!, data, api, abort.signal, Papa); }).catch(e => { if (ref.current)
            ref.current.textContent = e.message; });
        return () => abort.abort();
    }, []);
    return <div ref={ref}>Loading Lineup…</div>;
}
