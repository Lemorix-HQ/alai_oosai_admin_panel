import BrandMark from "@/components/ui/BrandMark";

export default function AuthCard({
  title,
  subtitle,
  showBrand = true,
  children,
}: {
  title: string;
  subtitle?: string;
  /** The Alai Osai mark. Off on the family form, where the parish's own logo leads. */
  showBrand?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-login-gradient min-h-screen flex items-center justify-center p-4 sm:p-6">
      {/* 24px of gutter plus 40px of card padding left 232px of usable width on
          a 360px phone. Both only grow once there is room for them. */}
      <main className="w-full max-w-[420px] bg-surface-container-lowest rounded-lg shadow-2xl p-6 sm:p-10">
        <header className="flex flex-col items-center mb-8">
          {showBrand && <BrandMark size={64} className="mb-4" />}
          <h1 className="text-xl font-bold tracking-tight text-center" style={{ color: "var(--primary)" }}>
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm font-medium mt-1 text-center" style={{ color: "var(--on-surface-variant)" }}>
              {subtitle}
            </p>
          )}
        </header>
        {children}
      </main>
    </div>
  );
}
