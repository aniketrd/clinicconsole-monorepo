import { View } from 'react-native';

import type { LucideIcon } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

// A section heading (DESIGN.md "Section heading", plan 26): a 16px `strong` icon that
// names the section, then the title in `section-eyebrow` (uppercase in Latin script;
// Hindi and Marathi keep their own form). Every screen moves to it in a follow-up plan.
function SectionHeading({ icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <View className="flex-row items-center gap-2" accessibilityRole="header">
      <Icon as={icon} size="sm" className="text-strong" />
      <Text variant="section-eyebrow" className="flex-shrink text-strong">
        {title}
      </Text>
    </View>
  );
}

export { SectionHeading };
