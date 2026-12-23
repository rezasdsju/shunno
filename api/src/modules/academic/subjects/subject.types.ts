import { ObjectId } from "mongodb";

export interface ISubject {
  _id?: ObjectId;
  name: string;
  code: string;

  classId: ObjectId;
  className: string;
  classCode: string;

  status: "active" | "inactive";
}