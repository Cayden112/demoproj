import "./globals.css";

export const metadata = {
  title: "AI for Jobs",
  description: "AI assistant for sales & marketing workflows",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-50 antialiased">{children}</body>
    </html>
  );
}

