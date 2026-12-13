import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/inter";
import "./globals.css";
export const metadata = {
  title: "ORSENNE — Still Motion",
  description:
    "Clothes shaped by the elements. Explore the autumn and winter collection, from sculpted down to soft jersey.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
