import "./globals.css";

export const metadata = {
  title: "SwapCheck — Know before you swap",
  description: "A plain-language Solana token check before you swap. Read-only, no transaction signing.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
