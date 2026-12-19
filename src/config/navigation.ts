import { P } from '@/src/session/permissions';

export interface NavItem {
  href: string;
  icon: string;
  label: string;
  /** Shown when the user holds ANY of these. Empty means always shown. */
  anyOf?: string[];
  /** Shown only when the user holds ALL of these. Combined with `anyOf` by AND. */
  allOf?: string[];
  /** Super admin only — a user with no parish binding. */
  systemOnly?: boolean;
  /** Active only on this exact path — for a section whose index page is a prefix of its siblings. */
  exact?: boolean;
}

export interface NavSection {
  title: string | null;
  items: NavItem[];
}

/**
 * Navigation is derived from permissions, not from role names.
 *
 * A parish priest can create a role that did not exist when this file was
 * written. Branching on `account_type === 'parish_staff'` would make every such
 * role see an identical menu; branching on permissions means a Faculty user
 * automatically sees exactly the pages their permissions cover.
 */
export const NAVIGATION: NavSection[] = [
  {
    title: null,
    items: [{ href: '/', icon: 'dashboard', label: 'Dashboard' }],
  },
  {
    title: 'Parish',
    items: [
      { href: '/structure', icon: 'account_tree', label: 'Structure', anyOf: [P.structure.mandalam, P.structure.anbiyam, P.family.read] },
      { href: '/families', icon: 'home', label: 'Families', anyOf: [P.family.read] },
      { href: '/members', icon: 'groups', label: 'Members', anyOf: [P.member.read] },
      { href: '/visits', icon: 'directions_walk', label: 'Visits', anyOf: [P.visit.read] },
      { href: '/gatherings', icon: 'event_available', label: 'Gatherings', anyOf: [P.gathering.read] },
      { href: '/parish-calendar', icon: 'event_note', label: 'பங்கு நாட்காட்டி / Parish calendar', anyOf: [P.calendar.read] },
      { href: '/festivals', icon: 'celebration', label: 'திருவிழாக்கள் / Festivals', anyOf: [P.festival.read] },
      { href: '/sunday-announcements', icon: 'campaign', label: 'ஞாயிறு ஆவணங்கள் / Sunday documents', allOf: [P.calendar.manage] },
      { href: '/sodalities', icon: 'diversity_3', label: 'Sodalities', anyOf: [P.sodality.read, P.sodality.manage] },
      { href: '/requests', icon: 'how_to_reg', label: 'Change Requests', anyOf: [P.request.read] },
    ],
  },
  {
    title: 'திருப்பலி கருத்துகள் / Mass intentions',
    items: [
      { href: '/mass-intentions', icon: 'calendar_month', label: 'திருப்பலி பதிவுகள் / Mass bookings', anyOf: [P.liturgy.manage], exact: true },
      { href: '/mass-intentions/report', icon: 'summarize', label: 'அறிக்கை / Report', anyOf: [P.liturgy.manage] },
      { href: '/mass-intentions/settings', icon: 'settings', label: 'அமைப்புகள் / Settings', allOf: [P.liturgy.manage, P.liturgy.configure] },
    ],
  },
  {
    title: 'அலுவலக சேவைகள் / Office services',
    items: [
      { href: '/office', icon: 'inbox', label: 'கோரிக்கைகள் / Queue', anyOf: [P.service.read], exact: true },
      { href: '/office/counter', icon: 'point_of_sale', label: 'கவுண்டர் / Counter', anyOf: [P.service.manage] },
      { href: '/office/fees', icon: 'payments', label: 'கட்டணங்கள் / Fees', anyOf: [P.service.manage] },
      { href: '/office/verify', icon: 'verified', label: 'சரிபார்ப்பு / Verify', anyOf: [P.service.read] },
      { href: '/office/registers', icon: 'menu_book', label: 'பதிவேடுகள் / Registers', anyOf: [P.register.read] },
    ],
  },
  {
    title: 'Family Self-Service',
    items: [
      { href: '/code-issue-management', icon: 'key', label: 'Code Issue Management', anyOf: [P.family.accessCodeManage] },
      { href: '/qr-code-management', icon: 'qr_code_2', label: 'QR Code & Link Management', anyOf: [P.family.accessCodeManage] },
      { href: '/submissions', icon: 'drafts', label: 'From families', anyOf: [P.request.verify] },
    ],
  },
  {
    title: 'Communication',
    items: [
      { href: '/announcements', icon: 'campaign', label: 'Announcements', anyOf: [P.comms.announcement] },
      { href: '/events', icon: 'event', label: 'Events', anyOf: [P.comms.event] },
      { href: '/reports', icon: 'assessment', label: 'Reports', anyOf: [P.comms.report] },
    ],
  },
  {
    title: 'Administration',
    items: [
      { href: '/staff', icon: 'badge', label: 'Staff', anyOf: [P.access.userManage, P.access.assignRole] },
      { href: '/roles', icon: 'shield_person', label: 'Roles', anyOf: [P.access.roleManage] },
      { href: '/master-data', icon: 'inventory_2', label: 'Master Data', anyOf: [P.masterData.manage] },
      { href: '/parish-settings', icon: 'tune', label: 'Parish Settings', anyOf: [P.parish.settingsManage] },
    ],
  },
  {
    title: 'System',
    items: [
      { href: '/global-dashboard', icon: 'public', label: 'All Parishes', systemOnly: true },
      { href: '/parishes', icon: 'church', label: 'Manage Parishes', systemOnly: true, anyOf: [P.parish.update] },
      { href: '/system/users', icon: 'manage_accounts', label: 'All Users', systemOnly: true, anyOf: [P.access.userManage] },
      { href: '/system/audit', icon: 'history', label: 'Audit Log', systemOnly: true, anyOf: [P.access.userManage] },
    ],
  },
  {
    title: null,
    items: [{ href: '/profile', icon: 'person', label: 'Profile' }],
  },
];

export function visibleSections(
  can: (p: string) => boolean,
  isSuperAdmin: boolean,
): NavSection[] {
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      if (item.systemOnly && !isSuperAdmin) return false;
      if (item.allOf && !item.allOf.every(can)) return false;
      if (!item.anyOf || item.anyOf.length === 0) return true;
      return item.anyOf.some(can);
    }),
  })).filter((section) => section.items.length > 0);
}
