import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@house-of-wizard/shared/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@house-of-wizard/shared/components/ui/sidebar'
import { type NavMainItem } from '@house-of-wizard/shared/types/menu'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'

type NavMainProps = {
  title: string
  items: NavMainItem[]
}

export default function NavMain({ title, items }: NavMainProps) {
  const pathname = useLocation().pathname

  const renderSidebarMenu = (item: NavMainItem) => {
    if (item.items.length === 0) {
      return (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton tooltip={item.title} asChild isActive={pathname.startsWith(item.url)}>
            <Link to={item.url}>
              <item.icon />
              <span>{item.title}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )
    }

    return (
      <Collapsible
        key={item.title}
        asChild
        defaultOpen={pathname.startsWith(item.url)}
        className="group/collapsible"
      >
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton tooltip={item.title} isActive={pathname.startsWith(item.url)}>
              <item.icon />
              <span>{item.title}</span>
              <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {item.items.map((subItem) => (
                <SidebarMenuSubItem key={subItem.title}>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith(subItem.url)}>
                    <Link to={subItem.url}>
                      <span>{subItem.title}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    )
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-muted-foreground text-xs">{title}</SidebarGroupLabel>
      <SidebarMenu>{items.map((item) => renderSidebarMenu(item))}</SidebarMenu>
    </SidebarGroup>
  )
}
