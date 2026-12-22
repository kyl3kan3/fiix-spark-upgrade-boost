/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Button, Heading, Link, Section, Text } from 'npm:@react-email/components@0.0.22'
import { BRAND, EmailLayout, styles } from '../email-templates/layout.tsx'
import type { TemplateEntry } from './registry.ts'

interface Item {
  title: string
  detail?: string
  path?: string
}

interface Props {
  subject?: string
  firstName?: string
  overdue?: Item[]
  dueToday?: Item[]
  updates?: Item[]
}

const SHOWN = 10

const Group = ({ title, color, items }: { title: string; color: string; items: Item[] }) => {
  if (items.length === 0) return null
  return (
    <Section style={{ margin: '0 0 24px' }}>
      <Text style={{ ...heading, color }}>{title} ({items.length})</Text>
      {items.slice(0, SHOWN).map((item, index) => (
        <Text key={index} style={row}>
          {item.path
            ? <Link href={`${BRAND.url}${item.path}`} style={itemLink}>{item.title}</Link>
            : item.title}
          {item.detail && <span style={{ color: BRAND.muted }}>{' '}{item.detail}</span>}
        </Text>
      ))}
      {items.length > SHOWN && <Text style={{ ...row, color: BRAND.muted }}>and {items.length - SHOWN} more</Text>}
    </Section>
  )
}

const DailySummaryEmail = ({ subject = '', firstName, overdue = [], dueToday = [], updates = [] }: Props) => (
  <EmailLayout preview={subject}>
    <Heading style={{ ...styles.h1, fontSize: '22px' }}>
      {firstName ? `Good morning, ${firstName}` : 'Good morning'}
    </Heading>
    <Group title="Due today" color={BRAND.primary} items={dueToday} />
    <Group title="Overdue" color="hsl(0, 72%, 46%)" items={overdue} />
    <Group title="New since your last summary" color={BRAND.ink} items={updates} />
    <Section style={styles.buttonWrap}>
      <Button href={`${BRAND.url}/work-orders`} style={styles.button}>Open work orders</Button>
    </Section>
    <Text style={styles.hint}>
      You get this at most once a day, and only when something needs you.{' '}
      <Link href={`${BRAND.url}/settings/notifications`} style={styles.link}>Change your email settings</Link>
    </Text>
  </EmailLayout>
)

export const template = {
  component: DailySummaryEmail,
  subject: (data: Props) => data.subject || 'Your work orders',
  displayName: 'Daily summary',
  previewData: {
    subject: 'Your work orders: 2 overdue, 1 due today, 1 update',
    firstName: 'Alex',
    overdue: [
      { title: 'Replace rooftop unit filter', detail: 'Due Dec 12', path: '/work-orders/1' },
      { title: 'Inspect dock leveler', detail: 'Due Dec 18', path: '/work-orders/2' },
    ],
    dueToday: [{ title: 'Test emergency lighting', path: '/work-orders/3' }],
    updates: [{ title: 'New request: Leak under sink in suite 200', path: '/requests' }],
  },
} satisfies TemplateEntry<Props>

const heading = { fontSize: '14px', fontWeight: 700, margin: '0 0 8px' }
const row = { fontSize: '15px', color: BRAND.body, lineHeight: '1.5', margin: '0 0 8px' }
const itemLink = { color: BRAND.ink, fontWeight: 600, textDecoration: 'underline' }
