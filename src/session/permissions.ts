/**
 * Mirrors src/modules/access/constants/permissions.ts in the backend.
 *
 * Kept as a const object so a typo is a compile error rather than a permission
 * that silently never matches. If you add one here, add it there too — the
 * backend is the authority; this is for autocomplete and typo safety.
 */
export const P = {
  parish: {
    read: 'parish.read',
    update: 'parish.update',
    settingsManage: 'parish.settings.manage',
  },
  structure: {
    mandalam: 'mandalam.manage',
    anbiyam: 'anbiyam.manage',
    substation: 'substation.manage',
  },
  family: {
    read: 'family.read',
    readOwn: 'family.read.own',
    create: 'family.create',
    update: 'family.update',
    transfer: 'family.transfer',
    close: 'family.close',
    accessCodeManage: 'family.access_code.manage',
  },
  member: {
    read: 'member.read',
    create: 'member.create',
    update: 'member.update',
    delete: 'member.delete',
    move: 'member.move',
    markDeceased: 'member.mark_deceased',
  },
  visit: { read: 'visit.read', record: 'visit.record', roundManage: 'visit.round.manage' },
  request: {
    read: 'request.read',
    raise: 'request.raise',
    verify: 'request.verify',
    approve: 'request.approve',
  },
  register: {
    read: 'register.read',
    create: 'register.create',
    update: 'register.update',
    correct: 'register.correct',
    correctReview: 'register.correct.review',
    correctApprove: 'register.correct.approve',
  },
  certificate: { issue: 'certificate.issue', read: 'certificate.read' },
  finance: {
    fundManage: 'fund.manage',
    offeringRecord: 'offering.record',
    offeringRead: 'offering.read',
    offeringReadOwn: 'offering.read.own',
    report: 'finance.report',
  },
  liturgy: {
    manage: 'mass_intention.manage',
    read: 'mass_intention.read',
    configure: 'mass_intention.configure',
    bookOwn: 'mass_intention.book.own',
  },
  service: {
    read: 'service_request.read',
    manage: 'service_request.manage',
    approve: 'service_request.approve',
    raiseOwn: 'service_request.raise.own',
    raiseBehalf: 'service_request.raise.behalf',
  },
  letter: { canonicalIssue: 'letter.canonical.issue' },
  calendar: { read: 'calendar.read', manage: 'calendar.manage', readOwn: 'calendar.read.own' },
  festival: { read: 'festival.read', manage: 'festival.manage' },
  comms: {
    announcement: 'announcement.manage',
    event: 'event.manage',
    report: 'report.manage',
  },
  access: { roleManage: 'role.manage', userManage: 'user.manage', assignRole: 'user.assign_role' },
  sodality: {
    read: 'sodality.read',
    readOwn: 'sodality.read.own',
    manage: 'sodality.manage',
    memberManage: 'sodality.member.manage',
  },
  gathering: {
    read: 'gathering.read',
    record: 'gathering.record',
    schedule: 'gathering.schedule',
    verify: 'gathering.verify',
  },
  masterData: { manage: 'master_data.manage' },
} as const;
