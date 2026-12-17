import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "May Şafak Grup Temizlik", short_name: "May Şafak Grup", start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#0a1f4d", lang: "tr", icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }] };
}
