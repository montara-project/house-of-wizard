'use client'

import type { Option } from '@house-of-wizard/shared/types/select'

import { Badge, BadgeButton } from '@house-of-wizard/shared/components/ui/badge'
import { Button, ButtonArrow } from '@house-of-wizard/shared/components/ui/button'
import {
  Command,
  CommandCheck,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@house-of-wizard/shared/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@house-of-wizard/shared/components/ui/popover'
import { ScrollArea } from '@house-of-wizard/shared/components/ui/scroll-area'
import { IconX } from '@tabler/icons-react'
import { useState } from 'react'

interface ComboboxInputProps<TData> {
  id?: string
  options: Option<TData>[]
  label: string
  values: string[]
  onSelect: (values: string[]) => void
  onBlur?: () => void
}

export default function ComboboxInput<TData>({
  id,
  options,
  values,
  label,
  onSelect,
  onBlur,
}: ComboboxInputProps<TData>) {
  const [open, setOpen] = useState(false)
  const selectedOptions = options.filter((option) => values.includes(option.value))

  const toggleSelection = (value: string) => {
    if (values.includes(value)) {
      onSelect(values.filter((item) => item !== value))
      return
    }
    onSelect([...values, value])
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          autoHeight={true}
          mode="input"
          placeholder={values.length === 0}
          className="relative w-full p-1"
        >
          <div className="flex flex-wrap items-center gap-1 pe-2.5">
            {selectedOptions.length === 0 && <span className="px-2.5">{label}</span>}
            {selectedOptions.map((option) => (
              <Badge
                key={option.value}
                variant="outline"
                className="text-primary bg-background font-medium"
              >
                {option.label}
                <BadgeButton
                  className="text-primary"
                  aria-label={`Remove ${option.label}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleSelection(option.value)
                  }}
                >
                  <IconX />
                </BadgeButton>
              </Badge>
            ))}
          </div>
          <ButtonArrow className="absolute inset-e-3 top-2" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popper-anchor-width) p-0">
        <Command>
          <CommandInput placeholder={`Search ${label.toLowerCase()}...`} />
          <CommandList>
            <ScrollArea viewportClassName="max-h-[300px] [&>div]:block!">
              <CommandEmpty>No {label.toLowerCase()} found.</CommandEmpty>
              <CommandGroup>
                {options.map((item) => (
                  <CommandItem
                    key={item.value}
                    value={item.value}
                    onSelect={() => toggleSelection(item.value)}
                    onBlur={onBlur}
                  >
                    <span className="truncate">{item.label}</span>
                    {values.includes(item.value) && <CommandCheck />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
