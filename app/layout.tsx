import type { Metadata } from "next";
import "./global.css";

export const metadata: Metadata = {
    applicationName: "Lineup",
    title: {
        default: "Lineup — Event review",
        template: "%s · Lineup",
    },
    description: "Review event applicants, shape a thoughtful room, and turn human-approved decisions into clear follow-up.",
    icons: {
        icon: { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
        apple: { url: "/lineup-icon.png", type: "image/png", sizes: "512x512" },
    },
    openGraph: {
        title: "Lineup — Event review",
        description: "Thoughtful rooms start with thoughtful decisions. Review applicants and plan the next conversation with Lineup.",
        siteName: "Lineup",
        type: "website",
    },
    twitter: {
        card: "summary",
        title: "Lineup — Event review",
        description: "Review event applicants, shape a thoughtful room, and keep every decision human-approved.",
    },
};

export default function Layout({ children }: {
    children: React.ReactNode;
}) {
    return <html lang="en"><body>{children}</body></html>;
}
