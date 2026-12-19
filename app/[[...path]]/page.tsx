"use client";
import { useEffect, useRef } from "react";
import { mount } from "../../components/workspace.ts";
import Papa from "papaparse";
export default function Page() {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const abort = new AbortController();
        const api = async (body?: unknown) => {
            const response = await fetch("/api", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
            if (!response.ok)
                throw Error("Local request failed. Please retry.");
            return response.json();
        };
        api().then(data => { if (!abort.signal.aborted)
            mount(ref.current!, data, api, abort.signal, Papa); }).catch(e => { if (ref.current)
            ref.current.textContent = e.message; });
        return () => abort.abort();
    }, []);
    return <div ref={ref}>Loading Lineup…</div>;
}
