import { readLocal, saveLocal } from "../local.ts";
import { readFileSync } from "node:fs";
import type { RawRow } from "../applicants.ts";
type Guest = {
    id?: string;
    email: string;
};
type Status = "approved" | "waitlist" | "declined" | "pending_approval";
export interface EventPlatform {
    name: string;
    capabilities: {
        canImport: boolean;
        canSetStatus: boolean;
    };
    listApplicants(eventId: string): Promise<RawRow[]>;
    setStatus(eventId: string, guest: Guest, status: Status, opts?: {
        sendEmail?: boolean;
    }): Promise<void>;
}
export class MockLumaPlatform implements EventPlatform {
    name = "Mock Luma";
    capabilities = { canImport: true, canSetStatus: true };
    async listApplicants(eventId: string) {
        const { default: Papa } = await import("papaparse");
        return Papa.parse<RawRow>(readFileSync("data/mock_luma_applicants.csv", "utf8"), { header: true, skipEmptyLines: true }).data;
    }
    async setStatus(eventId: string, guest: Guest, status: Status) {
        const log = readLocal("sync-log", []);
        log.push({ eventId, guest, status, sendEmail: false, time: new Date().toISOString() });
        saveLocal("sync-log", log);
    }
}
