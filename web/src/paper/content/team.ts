export interface TeamMember {
  name: string;
  role?: string;
}

// Add only confirmed names and, when supplied, each person's contribution.
// Leave roles out rather than inferring responsibilities.
export const teamMembers: TeamMember[] = [
  { name: "Junghoon Kim" },
  { name: "Joshua Dirga" },
  { name: "Chimdi Ejiogu" },
  { name: "Enzo Hiu" },
];
