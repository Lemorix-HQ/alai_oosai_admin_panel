import { getParishNameAction } from "@/src/actions/parishes.actions";
import { getSession } from "@/src/session/session";
import ProfileForm from "@/components/profile/ProfileForm";
import Avatar from "@/components/ui/Avatar";
import StatusPill from "@/components/ui/StatusPill";
import { displayRole } from "@/src/lib/labels";
import { userStatusTone } from "@/src/lib/domain-labels";

export default async function ProfilePage() {
  // Reads the session rather than decoding the JWT, so permissions and roles
  // reflect assignments made after the token was issued.
  const profile = await getSession();
  const parishName = profile?.parish_id
    ? await getParishNameAction(profile.parish_id)
    : null;

  return (
    <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: "var(--on-surface)" }}>
            My Profile
          </h1>
        </div>

        {/* Profile Card */}
        <section className="bg-surface-container-lowest rounded-lg shadow-sm p-8 flex flex-col md:flex-row gap-12">
          {/* Left Side: Avatar & Identity */}
          <div
            className="w-full md:w-1/3 flex flex-col items-center text-center space-y-4 border-r pr-0 md:pr-12"
            style={{ borderColor: "var(--outline-variant)" }}
          >
            <Avatar name={profile?.name ?? "Admin"} photo={profile?.photo} size={96} />
            <div>
              <h3 className="text-xl font-bold" style={{ color: "var(--on-surface)" }}>
                {profile?.name ?? "Admin"}
              </h3>
              <p className="font-medium" style={{ color: "var(--on-surface-variant)" }}>
                @{profile?.phone ?? ""}
              </p>
              {profile?.email && (
                <p className="text-sm break-all" style={{ color: "var(--on-surface-variant)" }}>
                  {profile.email}
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              <span
                className="px-3 py-1 rounded-full text-xs font-bold"
                style={{ backgroundColor: "var(--primary-container)", color: "var(--on-primary-container)" }}
              >
                {displayRole(profile)}
              </span>
              {parishName && (
                <span
                  className="px-3 py-1 rounded-full text-xs font-bold"
                  style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}
                >
                  {parishName}
                </span>
              )}
            </div>
          </div>

          {/* Right Side: Form Area */}
          <div className="flex-1">
            <ProfileForm
              userId={profile?.id ?? ""}
              initialName={profile?.name ?? ""}
              phone={profile?.phone ?? ""}
              email={profile?.email ?? null}
              roleLabel={displayRole(profile)}
              parishName={parishName}
              initialPhoto={profile?.photo ?? null}
            />
          </div>
        </section>

        {/* Account Info */}
        <section className="bg-surface-container-lowest rounded-lg shadow-sm p-8">
          <h3 className="text-lg font-bold mb-6" style={{ color: "var(--on-surface)" }}>
            Account Info
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex flex-col">
              <span className="text-[10px] font-extrabold uppercase tracking-widest mb-1" style={{ color: "var(--on-surface-variant)" }}>
                Phone
              </span>
              <span className="font-semibold text-sm" style={{ color: "var(--on-surface)" }}>
                {profile?.phone ?? "—"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-extrabold uppercase tracking-widest mb-1" style={{ color: "var(--on-surface-variant)" }}>
                Email
              </span>
              <span className="font-semibold text-sm break-all" style={{ color: "var(--on-surface)" }}>
                {profile?.email ?? "—"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-extrabold uppercase tracking-widest mb-1" style={{ color: "var(--on-surface-variant)" }}>
                Role
              </span>
              <span className="font-semibold text-sm" style={{ color: "var(--on-surface)" }}>
                {displayRole(profile)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-extrabold uppercase tracking-widest mb-1" style={{ color: "var(--on-surface-variant)" }}>
                Status
              </span>
              <div className="mt-1">
                {profile?.status ? (
                  <StatusPill
                    label={profile.status.replace(/_/g, " ")}
                    tone={userStatusTone(profile.status)}
                  />
                ) : (
                  <span className="font-semibold text-sm" style={{ color: "var(--on-surface)" }}>
                    —
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
