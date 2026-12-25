'use client'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Calendar } from '@house-of-wizard/shared/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@house-of-wizard/shared/components/ui/popover'
import { IconCalendar, IconX } from '@tabler/icons-react'
import { format } from 'date-fns'

interface DatePickerInputProps {
  id?: string
  date: Date | undefined
  onDateChange: (date: Date | undefined) => void
  placeholder?: string
  minDate?: Date
}

export default function DatePickerInput({
  id,
  date,
  onDateChange,
  placeholder,
  minDate,
}: DatePickerInputProps) {
  return (
    <Popover>
      <div className="relative w-62.5">
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            mode="input"
            placeholder={!date}
            className="w-full"
          >
            <IconCalendar />
            {date ? format(date, 'dd MMM yyyy') : <span>{placeholder || 'Pick a date'}</span>}
          </Button>
        </PopoverTrigger>
        {date && (
          <Button
            type="button"
            variant="dim"
            size="sm"
            className="absolute -end-0 top-1/2 -translate-y-1/2"
            aria-label="Clear date"
            onClick={() => onDateChange(undefined)}
          >
            <IconX />
          </Button>
        )}
      </div>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={onDateChange}
          autoFocus
          disabled={minDate && { before: minDate }}
        />
      </PopoverContent>
    </Popover>
  )
}
