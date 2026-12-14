import {
  ShieldCheck,
  ChartNoAxesCombined,
  MapPin,
  Stethoscope,
} from "lucide-react";
export const roles = {
  ADMIN: [
    "Administrator",
    ShieldCheck,
    "Manage members, billing, territories and reporting in your own workspace.",
  ],
  MANAGER: [
    "Manager",
    ChartNoAxesCombined,
    "Review sales, align territories and plan visits. Team access and billing stay with the administrator.",
  ],
  REP: [
    "Field rep",
    MapPin,
    "See accounts in your assigned territory and manage your visit requests.",
  ],
  DOCTOR: [
    "Doctor",
    Stethoscope,
    "View your linked practice account and accept or decline visit requests.",
  ],
};
