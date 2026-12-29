import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/config.js";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    background: "#10261c",
                    color: "#f3efe6",
                    padding: 72,
                }}
            >
                <div style={{ fontSize: 28, color: "#d7b56d" }}>Observatório</div>
                <div style={{ fontSize: 84, lineHeight: 1 }}>{SITE_NAME}</div>
                <div style={{ marginTop: 24, fontSize: 32 }}>Para onde vai o dinheiro público</div>
            </div>
        ),
        size,
    );
}
