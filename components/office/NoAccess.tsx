import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";

export default function NoAccess({ title }: { title: string }) {
  return (
    <PageShell title={title}>
      <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
        <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
      </div>
    </PageShell>
  );
}
