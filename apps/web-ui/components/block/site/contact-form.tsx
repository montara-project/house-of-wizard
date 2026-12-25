'use client'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { parseDto } from '@house-of-wizard/shared/dtos/parse'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { IconClock, IconSend } from '@tabler/icons-react'

import { type ContactDto, ContactSchema } from '@/lib/api/dtos/contact'

const CONTACT_EMAIL = 'info@house-of-wizard.xyz'

function mailtoLink({ name, email, role, message }: ContactDto): string {
  const sender = role ? `${name} (${role})` : name
  const subject = encodeURIComponent(`Message from ${sender}`)
  const body = encodeURIComponent(`${message}\n\n${sender}\n${email}`)
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`
}

/**
 * ponytail: opens the visitor's mail app with the message filled in, since the
 * API has no endpoint for it. Post it there if messages must arrive without one.
 */
export default function ContactForm() {
  const form = useAppForm({
    defaultValues: { name: '', email: '', role: '', message: '' },
    validators: { onSubmit: ContactSchema },
    onSubmit: ({ value }) => {
      window.location.href = mailtoLink(parseDto(ContactSchema, value))
    },
  })

  return (
    <form
      className="mt-6 grid gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <form.AppField
          name="name"
          children={(field) => (
            <field.TextField label="Full name" placeholder="Your name" autoComplete="name" />
          )}
        />
        <form.AppField
          name="email"
          children={(field) => (
            <field.TextField
              label="Email address"
              type="email"
              placeholder="you@domain.com"
              autoComplete="email"
            />
          )}
        />
      </div>
      <form.AppField
        name="role"
        children={(field) => (
          <field.TextField label="Role or team" placeholder="Data analyst, founder, DAO" />
        )}
      />
      <form.AppField
        name="message"
        children={(field) => (
          <field.TextareaField label="Message" placeholder="Tell us how we can help..." rows={5} />
        )}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" className="h-11 gap-2 rounded-full px-6 font-semibold">
          <IconSend aria-hidden="true" className="h-4 w-4" />
          Send message
        </Button>
        <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <IconClock aria-hidden="true" className="h-4 w-4 text-gold-foreground" />
          We respond within one business day.
        </p>
      </div>
    </form>
  )
}
