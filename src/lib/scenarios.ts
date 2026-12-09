export type IconId = 'chip' | 'server' | 'scale' | 'transfer' | 'coins' | 'disk' | 'layers' | 'monitor'

export interface Segment {
  id: number
  kind: 'opt' | 'inc' // cost optimization | cost increase
  icon: IconId
  label: [string, string]
  title: string
  badge: string
  stat: string
  statUnit: string
  body: string
  powerUp: string
}

/** Order matters: it is the clockwise order on the wheel, starting at the top-right of the pointer. */
export const SEGMENTS: Segment[] = [
  { id: 0, kind: 'opt', icon: 'chip', label: ['Right-size', 'compute'], title: 'Right-size compute', badge: 'Savings Hunter',
    stat: '-32%', statUnit: 'on compute spend',
    body: 'Most instances idle below 30% CPU. Matching size to real demand removes waste without touching performance.',
    powerUp: 'Quper reads utilisation across every account and recommends the exact size, with the saving attached.' },
  { id: 1, kind: 'inc', icon: 'server', label: ['Idle', 'instances'], title: 'Idle instances', badge: 'Bill Survivor',
    stat: '+24/7', statUnit: 'billing for nobody',
    body: 'Dev and test boxes left on overnight and over weekends keep billing like they are in production.',
    powerUp: 'Quper flags idle resources the moment they appear and schedules shutdowns for you.' },
  { id: 2, kind: 'opt', icon: 'scale', label: ['Auto', 'scaling'], title: 'Auto scaling', badge: 'Traffic Tamer',
    stat: '-27%', statUnit: 'on peak-hour cost',
    body: 'Capacity that follows traffic means you only pay for the spike while it lasts.',
    powerUp: 'Quper tunes scaling policies from your real traffic patterns, not guesses.' },
  { id: 3, kind: 'inc', icon: 'transfer', label: ['Egress', 'fees'], title: 'Egress fees', badge: 'Data Dodger',
    stat: '+18%', statUnit: 'surprise on the bill',
    body: 'Cross-region and internet data transfer is billed per GB, and almost never budgeted for.',
    powerUp: 'Quper traces transfer costs to the service and team behind them so architecture can change.' },
  { id: 4, kind: 'opt', icon: 'coins', label: ['Savings', 'plans'], title: 'Savings plans', badge: 'Commit Champion',
    stat: '-40%', statUnit: 'vs on-demand pricing',
    body: 'Committing to steady baseline usage unlocks deep discounts. The skill is committing the right amount.',
    powerUp: 'Quper models coverage and recommends commitments that stay safe even if usage dips.' },
  { id: 5, kind: 'inc', icon: 'disk', label: ['Orphaned', 'disks'], title: 'Orphaned disks', badge: 'Ghost Buster',
    stat: '+1 in 5', statUnit: 'volumes unattached',
    body: 'Volumes and snapshots outlive the servers they were made for and keep billing every single month.',
    powerUp: 'Quper finds unattached storage across accounts and queues it for safe clean-up.' },
  { id: 6, kind: 'opt', icon: 'layers', label: ['Storage', 'tiering'], title: 'Storage tiering', badge: 'Cold Storage Pro',
    stat: '-60%', statUnit: 'on cold data',
    body: 'Data untouched for 30 days rarely needs premium storage. Move it to colder tiers automatically.',
    powerUp: 'Quper maps access patterns and applies lifecycle rules only where they are safe.' },
  { id: 7, kind: 'inc', icon: 'monitor', label: ['Oversized', 'VMs'], title: 'Oversized VMs', badge: 'Reality Checker',
    stat: '2.4x', statUnit: 'what you need to pay',
    body: '"Just in case" sizing at launch becomes permanent. The bill grows while utilisation stays flat.',
    powerUp: 'Quper catches oversizing early and shows the cheaper fit before it hits the invoice.' },
]

export const TIPS = [
  'Up to 30% of cloud spend is wasted on idle or oversized resources.',
  'A forgotten dev server costs the same as a production one.',
  'Data leaving a region is billed per GB. Nobody budgets for it.',
  'Committing to the right baseline can cut compute cost by up to 40%.',
  'Most teams find unattached disks in their very first FinOps scan.',
]
