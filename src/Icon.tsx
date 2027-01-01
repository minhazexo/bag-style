import { type ReactNode } from "react";

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, ReactNode> = {
    heart: <path d="M20.8 5.9c-2.3-2.5-6.3-2.3-8.8.5C9.5 3.6 5.5 3.4 3.2 5.9.9 8.4 1.5 12 4 14.5L12 22l8-7.5c2.5-2.5 3.1-6.1.8-8.6Z" />,
    bag: <><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    arrow: <><path d="M4 12h15" /><path d="m13 5 7 7-7 7" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    trash: <><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    truck: <><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z" /><circle cx="7.5" cy="19" r="1.5" /><circle cx="17.5" cy="19" r="1.5" /></>,
    shield: <><path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z" /><path d="m8.5 12 2.2 2.2 4.8-5" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    whatsapp: <><path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.5L3.5 20.5l1.4-4.2A8.5 8.5 0 1 1 20.5 11.6Z" /><path d="M8.7 8.4c.3-.6.6-.6 1-.6h.6c.2 0 .5 0 .6.5l.7 1.6c.1.2 0 .4-.2.6l-.4.5c-.1.2-.2.3 0 .6.4.7 1.2 1.5 2 1.9.3.1.4.1.6-.1l.5-.5c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.2.4.5 0 .7-.4 1.4-1 1.7-.5.3-1.2.4-2 .2-1.4-.4-2.8-1.1-3.9-2.3-1-1-1.7-2-2-3.1-.2-.8 0-1.5.3-2.2Z" /></>,
    star: <path d="m12 4 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4 .9-5L4.8 9.3l5-.7L12 4Z" />,
    material: <><path d="M12 2L2 7l10 5 10-5-10-5Z" /><path d="M2 17l10 5 10-5" /></>,
    ruler: <><path d="M4 5h16M4 13h16" /><path d="M12 3v18M5 9h2M9 9h2M13 9h2M17 9h2" /></>,
    weight: <><path d="M12 9v6M5 5h14v14H5z" /></>,
    leaf: <><path d="M14 3c1.5 0 3 1 3 4s-1 4-3 4M3 3c-1.5 0-3 1-3 4s1 4 3 4M12 16c2.5 0 5-1 5-4s-1-4-3-4" /></>,
  };
  return <svg {...common} aria-hidden="true">{paths[name] || paths.bag}</svg>;
}
