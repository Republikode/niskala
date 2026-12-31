import {
  Bell,
  FolderKanban,
  LayoutDashboard,
  LibraryBig,
  ListChecks,
  MessagesSquare,
  Settings,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  href: string
  label: string
  description: string
  icon: LucideIcon
  keywords: string[]
}

export type NavGroup = {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Ruang kerja',
    items: [
      {
        href: '/dashboard',
        label: 'Dashboard',
        description: 'Ringkasan pekerjaan dan aktivitas terbaru',
        icon: LayoutDashboard,
        keywords: ['ringkasan', 'beranda', 'home'],
      },
      {
        href: '/chat',
        label: 'Chat',
        description: 'Percakapan pribadi dan grup tim',
        icon: MessagesSquare,
        keywords: ['obrolan', 'pesan', 'percakapan'],
      },
      {
        href: '/library',
        label: 'Pustaka',
        description: 'Berkas dan dokumen bersama tim',
        icon: LibraryBig,
        keywords: ['berkas', 'dokumen', 'file', 'folder'],
      },
      {
        href: '/projects',
        label: 'Proyek',
        description: 'Daftar dan progres proyek tim',
        icon: FolderKanban,
        keywords: ['project', 'pekerjaan'],
      },
      {
        href: '/tasks',
        label: 'Tasks',
        description: 'Tugas pribadi dan papan Kanban',
        icon: ListChecks,
        keywords: ['tugas', 'todo', 'kanban'],
      },
      {
        href: '/notifications',
        label: 'Warta',
        description: 'Kabar dan notifikasi terbaru',
        icon: Bell,
        keywords: ['notifikasi', 'pemberitahuan', 'inbox'],
      },
    ],
  },
  {
    label: 'Organisasi',
    items: [
      {
        href: '/team',
        label: 'Team',
        description: 'Direktori anggota dan peran',
        icon: UsersRound,
        keywords: ['tim', 'anggota', 'orang'],
      },
      {
        href: '/settings',
        label: 'Settings',
        description: 'Pengaturan akun dan preferensi',
        icon: Settings,
        keywords: ['pengaturan', 'profil', 'akun'],
      },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

// /profile is reachable from the account menu rather than the sidebar, so it is
// protected without being a navigation item.
export const PROTECTED_PATHS: string[] = [...NAV_ITEMS.map((item) => item.href), '/profile']

export function getNavItem(href: string): NavItem {
  const item = NAV_ITEMS.find((candidate) => candidate.href === href)
  if (!item) throw new Error(`Unknown navigation target: ${href}`)
  return item
}

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}
