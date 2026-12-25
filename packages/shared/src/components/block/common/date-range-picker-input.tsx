'use client'

import type { DateRange } from 'react-day-picker'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Calendar } from '@house-of-wizard/shared/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@house-of-wizard/shared/components/ui/popover'
import { IconCalendar } from '@tabler/icons-react'
import { format } from 'date-fns'
import { useState } from 'react'

interface DateRangePickerInputProps {
  id?: string
  date: DateRange | undefined
  onDateChange: (date: DateRange | undefined) => void
  placeholder?: string
  disabledPast?: boolean
}

function formatRange(date: DateRange | undefined): string | undefined {
  if (!date?.from) return undefined
  if (!date.to) return format(date.from, 'LLL dd, y')
  return `${format(date.from, 'LLL dd, y')} - ${format(date.to, 'LLL dd, y')}`
}

export default function DateRangePickerInput({
  id,
  date,
  onDateChange,
  placeholder = 'Pick a date range',
  disabledPast = false,
}: DateRangePickerInputProps) {
  const [isOpen, setIsOpen] = useState(false)
  const label = formatRange(date)

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          mode="input"
          placeholder={!label}
          className="w-62.5"
        >
          <IconCalendar />
          <span>{label ?? placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          autoFocus
          mode="range"
          defaultMonth={date?.from}
          showOutsideDays={false}
          selected={date}
          onSelect={onDateChange}
          numberOfMonths={2}
          disabled={disabledPast ? { before: new Date() } : undefined}
        />
        <div className="border-border flex items-center justify-end gap-1.5 border-t p-3">
          <Button type="button" variant="outline" onClick={() => onDateChange(undefined)}>
            Reset
          </Button>
          <Button type="button" onClick={() => setIsOpen(false)}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
