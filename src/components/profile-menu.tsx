import { Menu } from '@base-ui/react/menu';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ProfileMenu({ name, onLogout }: { name: string; onLogout: () => void }) {
  return <div className="profile-control">
    <Menu.Root modal={false}>
      <Menu.Trigger render={<Button variant="outline" className="profile-trigger"/>} aria-label={`Профиль: ${name}`} title={name}>
        <UserRound aria-hidden="true"/>
        <span className="profile-name"><bdi dir="auto">{name}</bdi></span>
        <ChevronDown aria-hidden="true" className="profile-chevron"/>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="profile-positioner">
          <Menu.Popup className="profile-popup" aria-label="Профиль пользователя">
            <Menu.Item className="profile-menu-item" onClick={onLogout}><LogOut aria-hidden="true"/>Выйти</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>;
}
