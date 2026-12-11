export const metadata = {
  title: 'Kia AI Companion',
  description: 'Persistent chat, voice, Live2D expressions, and long-term memory with Kia.',
};

export default function DashboardCompanionPage() {
  // Rendered persistently by HiyoriCompanion inside DashboardLayout to avoid WebGL teardown/reload lag on route switch.
  return <div className="sr-only">Kia AI Companion</div>;
}
