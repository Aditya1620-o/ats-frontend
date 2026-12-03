import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";

const TONES = {
  error: { icon: AlertCircle, box: "border-red-200 bg-red-50 text-red-800" },
  warning: { icon: AlertTriangle, box: "border-amber-200 bg-amber-50 text-amber-900" },
  success: { icon: CheckCircle2, box: "border-emerald-200 bg-emerald-50 text-emerald-900" },
};

interface AlertProps {
  tone: keyof typeof TONES;
  children: React.ReactNode;
  className?: string;
}

export function Alert({ tone, children, className = "" }: AlertProps) {
  const { icon: Icon, box } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${box} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
