import type { SVGProps } from "react";
import { CircleAlert, Info, Minus, Plus, RotateCcw } from "lucide-react";

type IconName = "CircleAlertIcon" | "PlusIcon" | "MinusIcon" | "RotateCcwIcon" | "InfoIcon";

type IconPlaceholderProps = SVGProps<SVGSVGElement> & {
  lucide?: IconName | string;
  tabler?: string;
  hugeicons?: string;
  phosphor?: string;
  remixicon?: string;
};

const icons = {
  CircleAlertIcon: CircleAlert,
  PlusIcon: Plus,
  MinusIcon: Minus,
  RotateCcwIcon: RotateCcw,
  InfoIcon: Info,
} as const;

/** Minimal local implementation for OrganUI's icon slot (Lucide names are preferred). */
export function IconPlaceholder({ lucide, tabler: _tabler, hugeicons: _hugeicons, phosphor: _phosphor, remixicon: _remixicon, ...props }: IconPlaceholderProps) {
  const Icon = (lucide && lucide in icons ? icons[lucide as IconName] : Info);
  return <Icon {...props} />;
}
