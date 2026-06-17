declare module "lucide-react" {
  export interface LucideProps extends import("react").SVGProps<SVGSVGElement> {
    className?: string;
    onClick?: import("react").MouseEventHandler<SVGSVGElement>;
    size?: number | string;
    color?: string;
    strokeWidth?: number | string;
    absoluteStrokeWidth?: boolean;
  }

  export type LucideIcon = import("react").ComponentType<LucideProps>;

  export const ArrowLeft: LucideIcon;
  export const Briefcase: LucideIcon;
  export const Building2: LucideIcon;
  export const Calendar: LucideIcon;
  export const CalendarCheck: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const ChevronDown: LucideIcon;
  export const ChevronUp: LucideIcon;
  export const Clock: LucideIcon;
  export const CreditCard: LucideIcon;
  export const Banknote: LucideIcon;
  export const ChevronRight: LucideIcon;
  export const Loader2: LucideIcon;
  export const MoreVertical: LucideIcon;
  export const ExternalLink: LucideIcon;
  export const FileText: LucideIcon;
  export const Download: LucideIcon;
  export const Edit: LucideIcon;
  export const Edit2: LucideIcon;
  export const Eye: LucideIcon;
  export const FileSpreadsheet: LucideIcon;
  export const ListFilter: LucideIcon;
  export const Info: LucideIcon;
  export const AlertTriangle: LucideIcon;
  export const Filter: LucideIcon;
  export const IdCardLanyard: LucideIcon;
  export const MapPin: LucideIcon;
  export const Menu: LucideIcon;
  export const Phone: LucideIcon;
  export const Plus: LucideIcon;
  export const Save: LucideIcon;
  export const Search: LucideIcon;
  export const Shield: LucideIcon;
  export const Trash2: LucideIcon;
  export const User: LucideIcon;
  export const X: LucideIcon;

  const icons: Record<string, LucideIcon>;
  export default icons;
}
