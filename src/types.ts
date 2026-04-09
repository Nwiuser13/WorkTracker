export interface WorkEntry {
  _id?: string;
  date: string;
  project: string;
  workToDo: string;
  givenTime?: string;
  completeTime?: string;
  incomplete?: string;
  complete: "Done" | "Not Complete" | "In Progress";
  websiteLink?: string;
  createdAt?: string;
  updatedAt?: string;
}
