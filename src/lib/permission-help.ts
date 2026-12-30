/**
 * What each permission actually lets someone do, in plain words.
 *
 * This is shown beside the checkbox on the role form, because the key alone
 * ("request.verify") tells a parish priest nothing about what he is handing
 * over. Every line here was written against the routes that actually enforce
 * the permission, not against its name.
 *
 * `title` is the permission in words. `description` is one sentence, no jargon,
 * written for the priest doing the delegating rather than for a developer.
 *
 * `note` is the uncomfortable part, and it is deliberate: eleven of these
 * permissions are enforced by nothing at all today. A card that described them
 * as though they worked would be worse than no card, because somebody would
 * tick one believing they had restricted something. The two cases are not the
 * same and do not share a wording:
 *
 *   - the feature has no screens yet (certificates, finance, and register editing and correction) —
 *     ticking it changes nothing because there is nothing to do;
 *   - the screens exist and simply are not checked (announcements, events,
 *     reports) — everyone who can sign in can already do it, with or without
 *     this box ticked.
 *
 * Delete a note the day its permission starts being enforced.
 */
export interface PermissionHelp {
  title: string;
  description: string;
  note?: string;
}

const NOT_BUILT = "These screens are not built yet, so ticking this changes nothing today.";
const NOT_CHECKED =
  "Not checked yet — anyone who can sign in to the panel can already do this, ticked or not.";

export const PERMISSION_HELP: Record<string, PermissionHelp> = {
  // ------------------------------------------------------------------ parish
  "parish.read": {
    title: "See parish details",
    description:
      "View the parish's own record and its summary counts. Without this, most pages have nothing to show.",
  },
  "parish.update": {
    title: "Edit parish details",
    description: "Change the parish's name and details, and add or remove a parish altogether.",
  },
  "parish.settings.manage": {
    title: "Change parish settings",
    description: "Change how the parish is set up, separately from its name and address.",
  },

  // --------------------------------------------------------------- structure
  "mandalam.manage": {
    title: "Manage Mandalams",
    description: "Add a zone, rename one, or remove one.",
  },
  "anbiyam.manage": {
    title: "Manage Anbiyams",
    description: "Add an Anbiyam, rename one, or remove one.",
  },
  "substation.manage": {
    title: "Manage substations",
    description: "Add, rename or remove a filial chapel.",
  },

  // ------------------------------------------------------------------ family
  "family.read": {
    title: "See families",
    description:
      "Open the family list and any family's card, including its history. This is the one most other family work depends on.",
  },
  "family.read.own": {
    title: "See their own family only",
    description:
      "For parishioners using the mobile app. Shows the household they belong to and nobody else's.",
  },
  "family.create": {
    title: "Add a family",
    description: "Register a new household and give it a family code.",
  },
  "family.update": {
    title: "Edit a family",
    description: "Correct a household's details — address, phone, and the people in it.",
  },
  "family.transfer": {
    title: "Move a family",
    description:
      "Move a household to another Anbiyam. It is given a new code, and the old one still finds it.",
  },
  "family.close": {
    title: "Close a family",
    description:
      "Mark a household as gone. Its record stays readable, and its number is freed for the next family.",
  },
  "family.access_code.manage": {
    title: "Hand out family access codes",
    description:
      "Issue, check or cancel the code a household types in to fill its own details. The code is shown once, so a lost slip means issuing a new one.",
  },

  // ------------------------------------------------------------------ member
  "member.read": { title: "See members", description: "View the people inside a household." },
  "member.create": { title: "Add a member", description: "Add a person to a household." },
  "member.update": { title: "Edit a member", description: "Correct a person's details." },
  "member.delete": {
    title: "Remove a member",
    description: "Take a person off a household's list.",
  },

  // ------------------------------------------------------------------- visit
  "visit.read": {
    title: "See door-step visits",
    description: "View which households have been visited and what was found.",
  },
  "visit.record": {
    title: "Record a visit",
    description: "Write down what was confirmed at a household's door.",
  },
  "visit.round.manage": {
    title: "Plan visit rounds",
    description: "Set up a round of visits, change it, and close it when it is finished.",
  },

  // ----------------------------------------------------------------- request
  "request.read": {
    title: "Follow change requests",
    description:
      "See requests and how far along they are. Everyone involved needs this, including the person who raised it.",
  },
  "request.raise": {
    title: "Raise a change request",
    description:
      "Ask for a correction — for example, that somebody is missing from a household. Deliberately kept apart from verifying.",
  },
  "request.verify": {
    title: "Verify a change request",
    description:
      "Confirm at the door that a request is true, or turn it down. Cannot approve — that is somebody else's job on purpose.",
  },
  "request.approve": {
    title: "Approve a change request",
    description:
      "Make a verified change final. Nobody may approve a request they raised themselves.",
  },

  // ---------------------------------------------------------------- register
  "register.read": {
    title: "See sacramental registers",
    description: "View baptism, communion, confirmation, marriage and death entries.",
  },
  "register.create": {
    title: "Add a register entry",
    description: "Record a baptism, marriage, death or other sacrament.",
  },
  "register.update": {
    title: "Edit a register entry",
    description: "Change details on an entry that has been recorded.",
    note: NOT_BUILT,
  },
  "register.correct": {
    title: "Propose a correction to a register entry",
    description:
      "Suggest a fix to an entry that has been recorded. Nothing changes until it is reviewed and approved; the original is never erased.",
  },
  "register.correct.review": {
    title: "Review a proposed register correction",
    description:
      "Check a proposed correction against the paper record and pass it on for approval, or send it back.",
  },
  "register.correct.approve": {
    title: "Approve a register correction",
    description:
      "Make a reviewed correction final. It is added alongside the original, which is never erased.",
  },

  // ------------------------------------------------------------- certificate
  "certificate.read": {
    title: "See certificates",
    description: "View the certificates that have been issued.",
    note: NOT_BUILT,
  },
  "certificate.issue": {
    title: "Issue a certificate",
    description: "Produce a baptism or marriage certificate from the register.",
    note: NOT_BUILT,
  },

  // ----------------------------------------------------------------- finance
  "fund.manage": {
    title: "Manage offering funds",
    description:
      "Open a collection for the year, change it, and work out what each family owes.",
  },
  "offering.read": {
    title: "See offerings",
    description: "View what families owe and what they have paid.",
  },
  "offering.read.own": {
    title: "See their own offerings only",
    description:
      "For parishioners using the mobile app. Shows their own household's dues and receipts, and lets them pay.",
  },
  "offering.record": {
    title: "Record an offering",
    description: "Write down money received by hand and give a receipt.",
    note: NOT_BUILT,
  },
  "finance.report": {
    title: "See financial reports",
    description: "View the totals of what has been collected.",
    note: NOT_BUILT,
  },

  // ----------------------------------------------------------------- liturgy
  "mass_intention.read": {
    title: "See Mass intentions",
    description: "View the Masses that have been asked for.",
  },
  "mass_intention.manage": {
    title: "Manage Mass intentions",
    description: "Book a Mass a family has asked for, and change one.",
  },
  "mass_intention.configure": {
    title: "கருத்து அமைப்புகள் / Configure intentions",
    description: "Set the Mass timetable, timetable changes, reasons and intention templates.",
  },
  "mass_intention.book.own": {
    title: "கருத்து பதிவு (சொந்தம்) / Book own intentions",
    description: "A parishioner books a Mass intention for their own family.",
  },

  "calendar.read": {
    title: "பங்கு நாட்காட்டி பார்வை / See the parish calendar",
    description: "View the parish calendar: entries, banns and funerals. The Sunday announcement sheet needs calendar.manage.",
  },
  "calendar.manage": {
    title: "பங்கு நாட்காட்டி நிர்வாகம் / Manage the parish calendar",
    description: "Add, change and remove calendar entries and banns.",
  },
  "calendar.read.own": {
    title: "நாட்காட்டி (பங்கு பார்வை) / See the parish calendar in the app",
    description: "A parishioner sees the entries the parish has chosen to show in the app.",
  },

  "festival.read": {
    title: "திருவிழாக்கள் பார்வை / See festivals",
    description: "View each church's festivals, their days and ceremonies, and the history of past years.",
  },
  "festival.manage": {
    title: "திருவிழா நிர்வாகம் / Manage festivals",
    description: "Create, edit, confirm and cancel festivals, and record what happened on each day. Confirming puts the days on the parish calendar and may replace overlapping feast entries.",
  },

  // ---------------------------------------------------------- office services
  "service_request.read": {
    title: "அலுவலக கோரிக்கைகள் பார்வை / See office requests",
    description: "View certificate, letter and meeting requests. Staff who can only read see the family's view, without internal notes.",
  },
  "service_request.manage": {
    title: "அலுவலக கோரிக்கைகள் நிர்வாகம் / Manage office requests",
    description: "Take a request at the counter, record cash, change a request's status, link register entries, print documents and set the fees.",
  },
  "service_request.approve": {
    title: "கோரிக்கை அங்கீகாரம், சான்றிதழ் / கடிதம் வழங்கு / Approve requests, issue and revoke documents",
    description: "Approve a certificate or letter request, issue the certificate or ordinary letter, and revoke an issued one. Nobody may approve a request they raised themselves. Revoking a canonical letter also needs letter.canonical.issue.",
  },
  "service_request.raise.own": {
    title: "சொந்தக் கோரிக்கை / Raise own requests",
    description: "A parishioner asks the office for a certificate, letter or meeting for their own family.",
  },
  "service_request.raise.behalf": {
    title: "குடும்பத்திற்காகக் கோரிக்கை / Raise a request for a family",
    description: "An Anbiyam head raises a request on behalf of a family in their Anbiyam.",
  },
  "letter.canonical.issue": {
    title: "திருச்சபை கடிதம் வழங்கு / Issue canonical letters",
    description: "Complete a meeting with the priest and issue a free-status or no-objection letter, and revoke one.",
  },

  // ------------------------------------------------------------------- comms
  "announcement.manage": {
    title: "Manage announcements",
    description: "Write and send announcements to the parish.",
    note: NOT_CHECKED,
  },
  "event.manage": {
    title: "Manage events",
    description: "Create and edit parish events.",
    note: NOT_CHECKED,
  },
  "report.manage": {
    title: "Manage reports",
    description: "Upload and edit the reports shared with the parish.",
    note: NOT_CHECKED,
  },

  // ------------------------------------------------------------------ access
  "role.manage": {
    title: "Manage roles",
    description:
      "Create roles and change what is in them. Nobody can put a permission into a role that they do not hold themselves.",
  },
  "user.manage": {
    title: "Manage staff accounts",
    description: "Add staff accounts, see them, and send invitations.",
  },
  "user.assign_role": {
    title: "Give and take away roles",
    description:
      "Grant a role to someone, or revoke it. Never to themselves, and never outside their own parish.",
  },

  // ---------------------------------------------------------------- sodality
  "sodality.read": {
    title: "See sodalities",
    description: "View the parish's sodalities and who belongs to each one.",
  },
  "sodality.read.own": {
    title: "See your own sodalities",
    description: "A parishioner sees which sodalities they themselves belong to.",
  },
  "sodality.manage": {
    title: "Manage sodalities",
    description: "Add a sodality, rename one, or retire one.",
  },
  "sodality.member.manage": {
    title: "Enrol and remove sodality members",
    description:
      "Add a member to a sodality or end their membership, through a narrow search — not the full census.",
  },
};

/** Falls back rather than showing an empty card for a permission added later. */
export function permissionHelp(key: string): PermissionHelp {
  return (
    PERMISSION_HELP[key] ?? {
      title: key,
      description: "No description has been written for this permission yet.",
    }
  );
}
