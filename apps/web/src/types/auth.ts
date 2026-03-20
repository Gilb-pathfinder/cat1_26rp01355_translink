export type UserRole = "PASSENGER" | "AGENCY" | "STAFF" | "ADMIN";

export type AuthUser = {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  role: UserRole;
};
